"""Agent Threads: one local, searchable index of every coding-agent conversation on this machine.

Reads each harness's own history read-only (never writes to it) and keeps a private SQLite FTS5
index at <herdr home>/data/agent-threads/threads.sqlite (owner-only). No network.

  python3 search.py sync   [--budget 4]         index what changed (in batches; "pending" if more)
  python3 search.py search --query q [--harness claude,kiro] [--project DIR] [--days N]
  python3 search.py detail --id <harness:id> [--query q]
  python3 search.py harnesses                    which harnesses have history here

Harnesses: Claude Code, Codex, Antigravity, Kiro (CLI 1.x/2.x/3.0), Cursor (CLI chats and IDE
transcripts), Hermes, OpenCode, Pi / oh-my-pi / omo, Gemini CLI, Copilot CLI, Ollama (prompts only).
Each adapter yields threads; a thread's messages are (role, timestamp, text), user and assistant only.
"""
import argparse
import fcntl
import glob
import hashlib
import json
import os
import re
import shutil
import sqlite3
import sys
import tempfile
import time
from pathlib import Path

HOME = Path.home()
MAX_TEXT = 20000      # characters kept per message
MAX_MESSAGES = 4000   # messages kept per thread
PARSER = "5" + os.environ.get("AGENT_THREADS_PARSER_SALT", "")  # bump when a reader changes: every thread is read again
SKIP_PREFIXES = ("# AGENTS.md", "<environment_context>", "<permissions", "<skill>", "<external_codex_apps_open_page>",
                 "<command-name>", "<command-message>", "<local-command", "Caveat: The messages below", "<system-reminder>",
                 "<user_instructions>", "<INSTRUCTIONS>")


def env_path(name, default):
    v = os.environ.get(name)
    return Path(os.path.expanduser(v)) if v else default


# ── helpers ───────────────────────────────────────────────────────────────────────────────────
def clean(text):
    if not isinstance(text, str):
        return ""
    text = text.strip()
    if not text or text.startswith(SKIP_PREFIXES):
        return ""
    return text[:MAX_TEXT]


def parts_text(content, kinds=("text", "input_text", "output_text")):
    """Text of a message's content: a string, or a list of parts with a text field."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        out = []
        for p in content:
            if isinstance(p, str):
                out.append(p)
            elif isinstance(p, dict) and p.get("type", "text") in kinds and isinstance(p.get("text"), str):
                out.append(p["text"])
        return "\n".join(out)
    if isinstance(content, dict) and isinstance(content.get("text"), str):
        return content["text"]
    return ""


def jsonl(path):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    yield json.loads(line)
                except json.JSONDecodeError:
                    continue
    except OSError:
        return


def stamp_of(*paths):
    parts = []
    for p in paths:
        try:
            st = os.stat(p)
            parts.append(f"{st.st_ino}:{st.st_size}:{st.st_mtime_ns}")
        except OSError:
            parts.append("-")
    return "|".join(parts) if any(x != "-" for x in parts) else None


def mtime(p):
    try:
        return int(os.stat(p).st_mtime)
    except OSError:
        return 0


def iso_epoch(v):
    """An ISO time, epoch seconds or epoch milliseconds -> epoch seconds."""
    if v is None or v == "":
        return 0
    if isinstance(v, (int, float)):
        return int(v / 1000) if v > 1e12 else int(v)
    s = str(v)
    if s.isdigit():
        return iso_epoch(int(s))
    try:
        from datetime import datetime
        return int(datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp())
    except ValueError:
        return 0


TITLE_NOISE = re.compile(r"^(files mentioned by the user|context from my ide setup|my request for codex|active file|open tabs)\b.*:?$", re.I)


def first_line(text, n=90):
    """A title from text: its first real line, past IDE context headers and file lists."""
    lines = [l.strip().lstrip("#").strip() for l in (text or "").splitlines()]
    lines = [l for l in lines if l]
    good = [l for l in lines if not TITLE_NOISE.match(l) and not l.startswith(("- /", "* /", "## ", "<"))]
    return (good or lines or [""])[0][:n]


def ro_sqlite(path):
    """Open someone else's SQLite read-only. If that fails (WAL without write access to make the
    -shm file), read a private copy of the database and its WAL instead. Returns (db, cleanup)."""
    try:
        db = sqlite3.connect(Path(path).as_uri() + "?mode=ro", uri=True, timeout=2)
        db.execute("SELECT count(*) FROM sqlite_master").fetchone()
        return db, lambda: db.close()
    except sqlite3.Error:
        pass
    d = tempfile.mkdtemp(prefix="agent-threads-")
    os.chmod(d, 0o700)
    for suf in ("", "-wal"):
        if os.path.exists(str(path) + suf):
            shutil.copy2(str(path) + suf, os.path.join(d, "x.db" + suf))
    db = sqlite3.connect(os.path.join(d, "x.db"), timeout=2)

    def done():
        db.close()
        shutil.rmtree(d, ignore_errors=True)
    return db, done


def git_root(path):
    p = Path(path)
    for q in [p, *p.parents]:
        if (q / ".git").exists():
            return str(q)
        if q == HOME or str(q) == "/":
            break
    return str(p)


def which_any(*names):
    for n in names:
        if shutil.which(n):
            return n
    return names[0]


def T(harness, native, title, cwd, updated, path, stamp, resume, load, created=0):
    return {"id": f"{harness}:{native}", "harness": harness, "native": native, "title": title or "Untitled conversation",
            "cwd": cwd or "", "updated": int(updated or 0), "created": int(created or 0), "path": str(path or ""),
            "stamp": stamp, "resume": resume, "load": load}


def term(argv, cwd):
    return {"kind": "terminal", "argv": argv, "cwd": cwd}


# ── Claude Code ───────────────────────────────────────────────────────────────────────────────
def claude_threads():
    root = env_path("CLAUDE_CONFIG_DIR", HOME / ".claude") / "projects"
    for f in glob.glob(str(root / "*" / "*.jsonl")):
        sid = Path(f).stem
        title, cwd, first = None, None, None
        # Titles and the folder: one cheap pass over the file's head and tail.
        for e in _head_tail(f):
            t = e.get("type")
            if t == "ai-title" and e.get("aiTitle"):
                title = e["aiTitle"]
            elif t == "custom-title" and e.get("customTitle"):
                title = e["customTitle"]
            elif t == "summary" and e.get("summary") and not title:
                title = e["summary"]
            if not cwd and e.get("cwd"):
                cwd = e["cwd"]
            if not first and t == "user" and not e.get("isMeta"):
                first = clean(parts_text((e.get("message") or {}).get("content")))
        yield T("claude", sid, title or first_line(first), cwd, mtime(f), f, stamp_of(f),
                term(["claude", "--resume", sid], cwd), lambda f=f: claude_messages(f))


def _head_tail(f, lines=400):
    head = []
    try:
        with open(f, "rb") as fh:
            for i, line in enumerate(fh):
                if i >= lines:
                    break
                head.append(line)
            fh.seek(0, 2)
            size = fh.tell()
            fh.seek(max(0, size - 400_000))
            tail = fh.read().splitlines()[1:] if size > 400_000 else []
    except OSError:
        return
    for raw in head + tail:
        try:
            yield json.loads(raw)
        except (json.JSONDecodeError, UnicodeDecodeError):
            continue


def claude_messages(f):
    for e in jsonl(f):
        t = e.get("type")
        if t not in ("user", "assistant") or e.get("isMeta") or e.get("isSidechain"):
            continue
        content = (e.get("message") or {}).get("content")
        if t == "user" and isinstance(content, list) and all(isinstance(p, dict) and p.get("type") == "tool_result" for p in content):
            continue
        text = clean(parts_text(content, ("text",)))
        if text:
            yield ("user" if t == "user" else "assistant", e.get("timestamp", ""), text)


# ── Codex ─────────────────────────────────────────────────────────────────────────────────────
def codex_threads():
    home = env_path("CODEX_HOME", HOME / ".codex")
    dbs = sorted(home.glob("state_*.sqlite"), key=lambda p: int(re.sub(r"\D", "", p.stem) or 0), reverse=True)
    rows = []
    if dbs:
        db, done = ro_sqlite(dbs[0])
        try:
            db.row_factory = sqlite3.Row
            cols = {c[1] for c in db.execute("PRAGMA table_info(threads)")}
            name = "coalesce(nullif(name,''), title)" if "name" in cols else "title"
            rows = [dict(r) for r in db.execute(f"SELECT id, {name} AS title, cwd, updated_at, rollout_path FROM threads WHERE source IN ('cli','vscode','exec')")]
        except sqlite3.Error:
            rows = []
        finally:
            done()
    seen = set()
    for r in rows:
        p = r["rollout_path"]
        seen.add(os.path.realpath(p) if p else "")
        title = (r["title"] or "").strip()
        if title.startswith("Automation:"):
            continue
        yield T("codex", r["id"], first_line(title, 120), r["cwd"], r["updated_at"], p, stamp_of(p),
                term(["codex", "resume", r["id"], "--no-daemon", "--cd", r["cwd"]], r["cwd"]), lambda p=p: codex_messages(p))
    # Rollouts the database doesn't list (older Codex versions).
    for p in glob.glob(str(home / "sessions" / "**" / "rollout-*.jsonl"), recursive=True):
        if os.path.realpath(p) in seen:
            continue
        m = re.search(r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})", p)
        sid = m.group(1) if m else Path(p).stem
        cwd, first = None, None
        for e in _head_tail(p, 60):
            pl = e.get("payload") or {}
            if e.get("type") == "session_meta" and pl.get("cwd"):
                cwd = pl["cwd"]
            if not first and e.get("type") == "event_msg" and pl.get("type") == "user_message":
                first = clean(pl.get("message"))
        yield T("codex", sid, first_line(first), cwd, mtime(p), p, stamp_of(p),
                term(["codex", "resume", sid, "--no-daemon"] + (["--cd", cwd] if cwd else []), cwd), lambda p=p: codex_messages(p))


def codex_messages(p):
    seen = set()
    for e in jsonl(p):
        pl = e.get("payload") or {}
        role, text = None, ""
        if e.get("type") == "response_item" and pl.get("type") == "message":
            role = pl.get("role")
            if role not in ("user", "assistant") or (role == "assistant" and pl.get("phase") not in (None, "final_answer")):
                continue
            text = parts_text(pl.get("content"))
        elif e.get("type") == "event_msg" and pl.get("type") in ("user_message", "agent_message"):
            role = "user" if pl["type"] == "user_message" else "assistant"
            text = pl.get("message", "")
        text = clean(text)
        if role and text and (role, text) not in seen:
            seen.add((role, text))
            yield (role, e.get("timestamp", ""), text)


# ── Antigravity ───────────────────────────────────────────────────────────────────────────────
AG_TAGS = re.compile(r"</?USER_REQUEST>|<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>|<USER_SETTINGS_CHANGE>.*?</USER_SETTINGS_CHANGE>", re.S)


def antigravity_threads():
    roots = [env_path("ANTIGRAVITY_HOME", HOME / ".gemini")]
    app = "/Applications/Antigravity.app"
    for root in roots:
        for brain in glob.glob(str(root / "antigravity*" / "brain" / "*")):
            logs = Path(brain) / ".system_generated" / "logs"
            f = logs / "transcript_full.jsonl"
            if not f.exists():
                f = logs / "transcript.jsonl"
            if not f.exists():
                continue
            cid = Path(brain).name
            first, cwd = None, None
            for e in _head_tail(str(f), 40):
                if e.get("type") == "USER_INPUT":
                    c = e.get("content") or ""
                    if not cwd:
                        m = re.search(r"Active Document: (/[^\n(]+?)(?: \(|\n)", c) or re.search(r"(?m)^- (/[^\n(]+?)(?: \(|$)", c)
                        if m:
                            cwd = git_root(os.path.dirname(m.group(1).strip()))
                    if not first:
                        first = clean(AG_TAGS.sub("", c))
            task = Path(brain) / "task.md"
            title = first_line(task.read_text(errors="replace")) if task.exists() else ""
            title = title if title and title.lower() not in ("task", "tasks") else first_line(first)
            resume = {"kind": "open", "app": "Antigravity", "path": cwd or "", "cwd": cwd} if os.path.isdir(app) else term(["agy", cwd or "."], cwd)
            yield T("antigravity", cid, title, cwd, mtime(f), f, stamp_of(f), resume, lambda f=f: antigravity_messages(f))


def antigravity_messages(f):
    for e in jsonl(f):
        t = e.get("type")
        if t == "USER_INPUT":
            text = clean(AG_TAGS.sub("", e.get("content") or ""))
            role = "user"
        elif t == "PLANNER_RESPONSE":
            text = clean(e.get("content") or "")
            role = "assistant"
        else:
            continue
        if text:
            yield (role, e.get("created_at", ""), text)


# ── Kiro CLI (3.0 sessions, 2.x classic JSONL, 2.x TUI and 1.x SQLite) ───────────────────────
def kiro_db():
    if sys.platform == "darwin":
        return HOME / "Library" / "Application Support" / "kiro-cli" / "data.sqlite3"
    return Path(os.environ.get("XDG_DATA_HOME", HOME / ".local" / "share")) / "kiro-cli" / "data.sqlite3"


def kiro_threads():
    root = env_path("KIRO_HOME", HOME / ".kiro") / "sessions"
    done_ids = set()
    # CLI 3.0: sessions/<workspace-hash>/sess_*/session.json + messages.jsonl
    for sj in glob.glob(str(root / "*" / "sess_*" / "session.json")):
        try:
            meta = json.load(open(sj))
        except (OSError, json.JSONDecodeError):
            continue
        sid = meta.get("id") or Path(sj).parent.name
        msgs = str(Path(sj).with_name("messages.jsonl"))
        cwd = (meta.get("workspacePaths") or [None])[0]
        done_ids.add(sid)
        yield T("kiro", sid, meta.get("title"), cwd, iso_epoch(meta.get("lastModifiedAt")) or mtime(msgs), msgs, stamp_of(sj, msgs),
                term(["kiro-cli", "chat", "--resume-id", sid], cwd), lambda m=msgs: kiro_v3_messages(m), iso_epoch(meta.get("createdAt")))
    # CLI 2.x classic: sessions/cli/<id>.json + <id>.jsonl
    for js in glob.glob(str(root / "cli" / "*.json")):
        try:
            meta = json.load(open(js))
        except (OSError, json.JSONDecodeError):
            continue
        sid = meta.get("session_id") or Path(js).stem
        if sid in done_ids:
            continue
        done_ids.add(sid)
        jl = str(Path(js).with_suffix(".jsonl"))
        yield T("kiro", sid, meta.get("title"), meta.get("cwd"), iso_epoch(meta.get("updated_at")) or mtime(jl), jl, stamp_of(js, jl),
                term(["kiro-cli", "chat", "--resume-id", sid], meta.get("cwd")), lambda m=jl: kiro_v2_messages(m), iso_epoch(meta.get("created_at")))
    # SQLite: conversations_v2 (2.x TUI) and conversations (1.x, one per folder, no id to resume by)
    dbp = kiro_db()
    if not dbp.exists():
        return
    db, done = ro_sqlite(dbp)
    try:
        try:
            for key, cid, value, created, updated in db.execute("SELECT key, conversation_id, value, created_at, updated_at FROM conversations_v2"):
                if cid in done_ids:
                    continue
                done_ids.add(cid)
                h = hashlib.sha1((value or "").encode()).hexdigest()
                msgs = list(kiro_history(value))
                yield T("kiro", cid, first_line(next((t for r, _, t in msgs if r == "user"), "")), key, iso_epoch(updated), dbp, f"v2:{h}",
                        term(["kiro-cli", "chat", "--resume-id", cid], key), lambda m=msgs: iter(m), iso_epoch(created))
        except sqlite3.Error:
            pass
        try:
            for key, value in db.execute("SELECT key, value FROM conversations"):
                try:
                    cid = json.loads(value).get("conversation_id") or hashlib.sha1(key.encode()).hexdigest()[:16]
                except (json.JSONDecodeError, AttributeError):
                    continue
                if cid in done_ids:
                    continue
                msgs = list(kiro_history(value))
                yield T("kiro", cid, first_line(next((t for r, _, t in msgs if r == "user"), "")), key, mtime(dbp), dbp,
                        "v1:" + hashlib.sha1((value or "").encode()).hexdigest(), term(["kiro-cli", "chat", "--resume"], key), lambda m=msgs: iter(m))
        except sqlite3.Error:
            pass
    finally:
        done()


def kiro_history(value):
    try:
        hist = json.loads(value).get("history") or []
    except (json.JSONDecodeError, AttributeError):
        return
    for entry in hist:
        if not isinstance(entry, dict):
            continue
        content = (entry.get("user") or {}).get("content") or {}
        if isinstance(content, dict) and "Prompt" in content:
            t = clean((content["Prompt"] or {}).get("prompt"))
            if t:
                yield ("user", "", t)
        a = entry.get("assistant") or {}
        text = ""
        if isinstance(a, dict):
            if isinstance(a.get("content"), dict) and "Text" in a["content"]:
                text = a["content"]["Text"]
            elif isinstance(a.get("Response"), dict):
                text = a["Response"].get("content") or ""
            elif isinstance(a.get("ToolUse"), dict):
                text = a["ToolUse"].get("content") or ""
        t = clean(text)
        if t:
            yield ("assistant", "", t)


def kiro_v2_messages(path):
    for d in jsonl(path):
        kind = d.get("kind")
        if kind not in ("Prompt", "AssistantMessage"):
            continue
        content = (d.get("data") or {}).get("content") or []
        text = "\n".join(b.get("data", "") for b in content if isinstance(b, dict) and b.get("kind") == "text" and isinstance(b.get("data"), str))
        text = clean(text)
        if text:
            yield ("user" if kind == "Prompt" else "assistant", d.get("timestamp", ""), text)


def kiro_v3_messages(path):
    for d in jsonl(path):
        pl = d.get("payload") or {}
        if pl.get("type") not in ("user", "assistant"):
            continue
        text = clean(pl.get("content") if isinstance(pl.get("content"), str) else parts_text(pl.get("content")))
        if text:
            yield (pl["type"], d.get("timestamp", ""), text)


# ── Cursor (CLI chats in store.db, IDE agent transcripts) ────────────────────────────────────
def cursor_threads():
    root = env_path("CURSOR_HOME", HOME / ".cursor")
    agent = which_any("agent", "cursor-agent")
    for store in glob.glob(str(root / "chats" / "*" / "*" / "store.db")):
        cid = Path(store).parent.name
        db, done = ro_sqlite(store)
        try:
            meta = {}
            try:
                raw = db.execute("SELECT value FROM meta WHERE key = '0'").fetchone()
                if raw:
                    v = raw[0]
                    v = bytes.fromhex(v).decode("utf-8", "replace") if isinstance(v, str) and re.fullmatch(r"[0-9a-fA-F]+", v or "") else (v.decode("utf-8", "replace") if isinstance(v, bytes) else v)
                    meta = json.loads(v)
            except (sqlite3.Error, ValueError, json.JSONDecodeError):
                meta = {}
            msgs, cwd = cursor_store_messages(db)
        finally:
            done()
        title = meta.get("name") or first_line(next((t for r, _, t in msgs if r == "user"), ""))
        yield T("cursor", cid, title, cwd, iso_epoch(meta.get("createdAt")) or mtime(store), store, stamp_of(store, store + "-wal"),
                term([agent, "--resume", cid], cwd), lambda m=msgs: iter(m))
    # IDE agent transcripts: projects/<slug>/agent-transcripts/<id>(.jsonl|.txt|/…)
    # Composer 2: agent-transcripts/<id>/<id>.jsonl (subagents/ under it are delegated runs, not
    # conversations of their own). Legacy: agent-transcripts/<id>.txt.
    for f in glob.glob(str(root / "projects" / "*" / "agent-transcripts" / "**" / "*"), recursive=True):
        if not f.endswith((".jsonl", ".txt", ".md")) or not os.path.isfile(f) or "/subagents/" in f:
            continue
        rel_parts = Path(f).parts[Path(f).parts.index("agent-transcripts") + 1:]
        if len(rel_parts) > 1 and Path(f).stem != rel_parts[0]:
            continue  # other files inside a conversation folder
        slug = Path(f).parts[Path(f).parts.index("projects") + 1]
        rel = Path(f).relative_to(root / "projects" / slug / "agent-transcripts")
        tid = rel.parts[0].rsplit(".", 1)[0]
        cwd = cursor_slug_dir(slug)
        msgs = list(cursor_transcript(f))
        title = first_line(next((t for r, _, t in msgs if r == "user"), ""))
        app = "/Applications/Cursor.app"
        resume = {"kind": "open", "app": "Cursor", "path": cwd or "", "cwd": cwd} if os.path.isdir(app) else None
        yield T("cursor", f"ide-{tid}", title, cwd, mtime(f), f, stamp_of(f), resume, lambda m=msgs: iter(m))


def cursor_slug_dir(slug):
    """Cursor names project folders after the path with / as -; find the real folder it was."""
    parts = [p for p in slug.split("-") if p]
    if not parts:
        return None

    def walk(base, rest):
        if not rest:
            return str(base)
        for i in range(len(rest), 0, -1):
            for sep in ("-", "_", ".", " "):
                cand = base / sep.join(rest[:i])
                if cand.is_dir():
                    r = walk(cand, rest[i:])
                    if r:
                        return r
        return None
    return walk(Path("/"), parts)


def cursor_store_messages(db):
    out, cwd = [], None
    try:
        rows = db.execute("SELECT id, data FROM blobs").fetchall()
    except sqlite3.Error:
        return out, cwd
    seen = set()
    for _id, data in rows:
        if isinstance(data, str):
            data = data.encode()
        if not data or data[:1] not in (b"{", b"["):
            if not cwd and data:
                m = re.search(rb'"cwd"\s*:\s*"([^"]+)"', data) or re.search(rb"file://(/[^\x00-\x1f\"' ]+)", data)
                if m:
                    cwd = m.group(1).decode("utf-8", "replace")
            continue
        try:
            v = json.loads(data.decode("utf-8", "replace"))
        except json.JSONDecodeError:
            continue
        if not isinstance(v, dict):
            continue
        if not cwd and isinstance(v.get("cwd"), str):
            cwd = v["cwd"]
        role = v.get("role")
        if role not in ("user", "assistant") or (((v.get("providerOptions") or {}).get("cursor") or {}).get("isSummary")):
            continue
        text = clean(re.sub(r"<user_info>.*?</user_info>|<project_layout>.*?</project_layout>", "", parts_text(v.get("content")), flags=re.S))
        if text and (role, text) not in seen:
            seen.add((role, text))
            out.append((role, "", text))
    return out[:MAX_MESSAGES], cwd


def cursor_transcript(f):
    if f.endswith(".jsonl"):
        for d in jsonl(f):
            role = d.get("role") or (d.get("message") or {}).get("role") or d.get("type")
            role = "user" if role in ("user", "human") else "assistant" if role in ("assistant", "ai", "model") else None
            if not role:
                continue
            text = parts_text(d.get("content") if "content" in d else (d.get("message") or {}).get("content"))
            text = clean(re.sub(r"</?user_query>|<user_info>.*?</user_info>|<attached_files>.*?</attached_files>", "", text, flags=re.S))
            if text:
                yield (role, d.get("timestamp", ""), text)
        return
    try:
        text = open(f, encoding="utf-8", errors="replace").read()
    except OSError:
        return
    # Plain transcripts: "user:" / "assistant:" blocks.
    blocks = re.split(r"(?m)^(user|assistant|User|Assistant|A|H):\s*$", text)
    if len(blocks) > 2:
        for i in range(1, len(blocks) - 1, 2):
            t = clean(blocks[i + 1])
            if t:
                yield ("user" if blocks[i].lower() in ("user", "h") else "assistant", "", t)
    elif clean(text):
        yield ("assistant", "", clean(text))


# ── Hermes ────────────────────────────────────────────────────────────────────────────────────
def hermes_threads():
    p = env_path("HERMES_HOME", HOME / ".hermes") / "state.db"
    if not p.exists():
        return
    db, done = ro_sqlite(p)
    try:
        sessions = db.execute("SELECT id, title, cwd, started_at, ended_at, parent_session_id FROM sessions WHERE coalesce(archived,0)=0").fetchall()
        for sid, title, cwd, started, ended, parent in sessions:
            msgs = [("user" if r == "user" else "assistant", str(ts or ""), clean(c if isinstance(c, str) else ""))
                    for r, c, ts in db.execute("SELECT role, content, timestamp FROM messages WHERE session_id=? AND role IN ('user','assistant') ORDER BY id", (sid,))]
            msgs = [m for m in msgs if m[2]]
            last = max([iso_epoch(m[1]) for m in msgs] + [iso_epoch(ended), iso_epoch(started)])
            h = hashlib.sha1(json.dumps([title, len(msgs), last]).encode()).hexdigest()
            yield T("hermes", sid, title or first_line(next((t for r, _, t in msgs if r == "user"), "")), cwd, last, p, h,
                    term(["hermes", "--resume", sid], cwd), lambda m=msgs: iter(m), iso_epoch(started))
    except sqlite3.Error:
        return
    finally:
        done()


# ── OpenCode ──────────────────────────────────────────────────────────────────────────────────
def opencode_threads():
    base = env_path("OPENCODE_DATA", HOME / ".local" / "share" / "opencode")
    p = base / "opencode.db"
    seen = set()
    if p.exists():
        db, done = ro_sqlite(p)
        try:
            rows = db.execute("SELECT id, directory, title, time_created, time_updated FROM session_v2 WHERE parent_id IS NULL AND time_archived IS NULL").fetchall()
            for sid, directory, title, created, updated in rows:
                msgs = []
                for typ, data in db.execute("SELECT type, data FROM session_message WHERE session_id=? ORDER BY seq", (sid,)):
                    if typ not in ("user", "assistant"):
                        continue
                    try:
                        d = json.loads(data)
                    except json.JSONDecodeError:
                        continue
                    text = d.get("text") if typ == "user" else parts_text(d.get("content"), ("text",))
                    if isinstance(text, str) and text.strip().startswith('"'):
                        try:
                            text = json.loads(text.strip())  # some versions store the prompt JSON-encoded
                        except json.JSONDecodeError:
                            text = text.strip().strip('"')
                    text = clean(text if isinstance(text, str) else "")
                    if text:
                        msgs.append((typ, str((d.get("time") or {}).get("created", "")), text))
                seen.add(sid)
                yield T("opencode", sid, title or first_line(next((t for r, _, t in msgs if r == "user"), "")), directory, iso_epoch(updated), p,
                        f"{updated}:{len(msgs)}", term(["opencode", directory or ".", "--session", sid], directory), lambda m=msgs: iter(m), iso_epoch(created))
        except sqlite3.Error:
            pass
        finally:
            done()
    # Older OpenCode: storage/session/<project>/<id>.json, storage/message/<sid>/*.json, storage/part/<mid>/*.json
    st = base / "storage"
    for sj in glob.glob(str(st / "session" / "*" / "*.json")):
        try:
            s = json.load(open(sj))
        except (OSError, json.JSONDecodeError):
            continue
        sid = s.get("id") or Path(sj).stem
        if sid in seen or s.get("parentID"):
            continue
        mdir = st / "message" / sid
        yield T("opencode", sid, s.get("title"), s.get("directory"), iso_epoch((s.get("time") or {}).get("updated")) or mtime(sj), sj,
                stamp_of(sj, str(mdir)), term(["opencode", s.get("directory") or ".", "--session", sid], s.get("directory")),
                lambda mdir=mdir: opencode_legacy_messages(st, mdir))


def opencode_legacy_messages(st, mdir):
    msgs = []
    for mf in glob.glob(str(mdir / "*.json")):
        try:
            m = json.load(open(mf))
        except (OSError, json.JSONDecodeError):
            continue
        if m.get("role") not in ("user", "assistant"):
            continue
        parts = []
        for pf in sorted(glob.glob(str(st / "part" / m.get("id", "") / "*.json"))):
            try:
                pp = json.load(open(pf))
            except (OSError, json.JSONDecodeError):
                continue
            if pp.get("type") == "text" and not pp.get("synthetic"):
                parts.append(pp.get("text", ""))
        text = clean("\n".join(parts))
        if text:
            msgs.append((iso_epoch((m.get("time") or {}).get("created")), m["role"], text))
    for t, r, text in sorted(msgs):
        yield (r, str(t), text)


# ── Pi, oh-my-pi, omo (one format) ────────────────────────────────────────────────────────────
def pi_threads():
    # pi and omo take --session <file>; oh-my-pi takes --resume <file>.
    for harness, root, cmd, flag in (("pi", env_path("PI_CODING_AGENT_DIR", HOME / ".pi" / "agent"), "pi", "--session"),
                                     ("omp", HOME / ".omp" / "agent", "omp", "--resume"), ("omo", HOME / ".omo" / "agent", "omo", "--session")):
        for f in glob.glob(str(root / "sessions" / "*" / "*.jsonl")):
            cwd, title, first = None, None, None
            for e in _head_tail(f, 50):
                if e.get("type") == "session":
                    cwd = cwd or e.get("cwd")
                if e.get("type") in ("session_info", "title", "title_change") and (e.get("name") or e.get("title")):
                    title = e.get("name") or e.get("title")
                if not first and e.get("type") == "message" and (e.get("message") or {}).get("role") == "user":
                    first = clean(parts_text(e["message"].get("content")))
            sid = Path(f).stem
            yield T(harness, sid, title or first_line(first), cwd, mtime(f), f, stamp_of(f), term([cmd, flag, f], cwd), lambda f=f: pi_messages(f))


def pi_messages(f):
    for e in jsonl(f):
        m = e.get("message") or {}
        if e.get("type") == "message" and m.get("role") in ("user", "assistant"):
            text = clean(parts_text(m.get("content"), ("text",)))
            if text:
                yield (m["role"], e.get("timestamp", ""), text)


# ── Gemini CLI, Copilot CLI, Ollama ───────────────────────────────────────────────────────────
_dir_hashes = None


def project_for_hash(h):
    """Gemini CLI files sessions under sha256(project folder). Find the folder by hashing candidates:
    the folders under home (4 levels, no hidden or build folders)."""
    global _dir_hashes
    if _dir_hashes is None:
        _dir_hashes = {}
        skip = {"node_modules", "Library", "Applications", "Pictures", "Music", "Movies", "venv", ".venv", "target", "dist", "build"}
        stack = [(str(HOME), 0)]
        while stack and len(_dir_hashes) < 40000:
            d, depth = stack.pop()
            _dir_hashes[hashlib.sha256(d.encode()).hexdigest()] = d
            if depth >= 4:
                continue
            try:
                for e in os.scandir(d):
                    if e.is_dir(follow_symlinks=False) and not e.name.startswith(".") and e.name not in skip:
                        stack.append((e.path, depth + 1))
            except OSError:
                pass
    return _dir_hashes.get(h)


def gemini_threads():
    for f in glob.glob(str(HOME / ".gemini" / "tmp" / "*" / "chats" / "session-*.json")):
        try:
            d = json.load(open(f))
        except (OSError, json.JSONDecodeError):
            continue
        msgs = []
        for m in d.get("messages") or []:
            role = "user" if m.get("type") == "user" else "assistant" if m.get("type") in ("gemini", "model", "assistant") else None
            text = clean(parts_text(m.get("content")))
            if role and text:
                msgs.append((role, m.get("timestamp", ""), text))
        sid = d.get("sessionId") or Path(f).stem
        # Sessions belong to a project: resume must run in its folder, so no folder, no resume.
        cwd = project_for_hash(d.get("projectHash") or Path(f).parent.parent.name)
        yield T("gemini", sid, first_line(next((t for r, _, t in msgs if r == "user"), "")), cwd, iso_epoch(d.get("lastUpdated")) or mtime(f), f,
                stamp_of(f), term(["gemini", "--resume", sid], cwd) if cwd else None, lambda m=msgs: iter(m), iso_epoch(d.get("startTime")))


def copilot_threads():
    for f in glob.glob(str(HOME / ".copilot" / "session-state" / "*.jsonl")) + glob.glob(str(HOME / ".copilot" / "session-state" / "*" / "events.jsonl")):
        sid = Path(f).parent.name if Path(f).name == "events.jsonl" else Path(f).stem
        msgs, cwd = [], None
        for e in jsonl(f):
            d = e.get("data") or {}
            cwd = cwd or d.get("cwd") or (d.get("context") or {}).get("cwd")
            t = e.get("type")
            if t in ("user.message", "assistant.message"):
                text = clean(d.get("content") if isinstance(d.get("content"), str) else parts_text(d.get("content")))
                if text:
                    msgs.append(("user" if t == "user.message" else "assistant", e.get("timestamp", ""), text))
        yield T("copilot", sid, first_line(next((t for r, _, t in msgs if r == "user"), "")), cwd, mtime(f), f, stamp_of(f),
                term(["copilot", "--resume", sid], cwd), lambda m=msgs: iter(m))


def ollama_threads():
    f = HOME / ".ollama" / "history"
    if not f.exists():
        return
    lines = [l.strip() for l in open(f, errors="replace") if l.strip() and not l.startswith("/")]
    if lines:
        yield T("ollama", "history", "Prompts typed in ollama run", None, mtime(f), f, stamp_of(f), None,
                lambda: (("user", "", clean(l)) for l in lines[-MAX_MESSAGES:] if clean(l)))


ADAPTERS = {
    "claude": claude_threads, "codex": codex_threads, "antigravity": antigravity_threads, "kiro": kiro_threads,
    "cursor": cursor_threads, "hermes": hermes_threads, "opencode": opencode_threads, "pi": pi_threads,
    "gemini": gemini_threads, "copilot": copilot_threads, "ollama": ollama_threads,
}


# ── the index ─────────────────────────────────────────────────────────────────────────────────
def connect(data):
    data.mkdir(parents=True, exist_ok=True, mode=0o700)
    path = data / "threads.sqlite"
    db = sqlite3.connect(path, timeout=10)
    os.chmod(path, 0o600)
    db.row_factory = sqlite3.Row
    # The dialog may start a search and a sync at once on a new index: whoever loses the race to
    # set it up waits and tries again instead of failing with "database is locked".
    for attempt in range(40):
        try:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE IF NOT EXISTS threads (id TEXT PRIMARY KEY, harness TEXT, native TEXT, title TEXT, cwd TEXT, updated_at INTEGER, created_at INTEGER, path TEXT, resume TEXT, available INTEGER, stamp TEXT, indexed TEXT)")
            db.execute("CREATE VIRTUAL TABLE IF NOT EXISTS messages USING fts5(thread_id UNINDEXED, role UNINDEXED, timestamp UNINDEXED, text, tokenize='unicode61 remove_diacritics 2')")
            db.commit()
            return db
        except sqlite3.OperationalError as e:
            if "locked" not in str(e) and "busy" not in str(e):
                raise
            time.sleep(0.25)
    raise sqlite3.OperationalError("The thread index is busy. Try Refresh.")


def counts(db):
    r = db.execute("SELECT count(*) AS total, coalesce(sum(indexed IS NOT NULL AND indexed = stamp), 0) AS indexed FROM threads").fetchone()
    per = {h: n for h, n in db.execute("SELECT harness, count(*) FROM threads GROUP BY harness")}
    return {"total": r["total"], "indexed": r["indexed"], "harnesses": per}


def sync(db, data, budget, only=None):
    with (data / "sync.lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return {**counts(db), "pending": True}
        found, errors, changed = {}, {}, []
        for h, adapter in ADAPTERS.items():
            if only and h not in only:
                continue
            try:
                for t in adapter():
                    found[t["id"]] = t
            except Exception as e:  # one harness's odd file must not stop the others
                errors[h] = f"{type(e).__name__}: {e}"
        # Forget threads whose source is gone (only for harnesses that listed fine).
        for row in db.execute("SELECT id, harness FROM threads").fetchall():
            if row["id"] not in found and row["harness"] not in errors and (not only or row["harness"] in only):
                db.execute("DELETE FROM messages WHERE thread_id=?", (row["id"],))
                db.execute("DELETE FROM threads WHERE id=?", (row["id"],))
        for tid, t in found.items():
            old = db.execute("SELECT indexed FROM threads WHERE id=?", (tid,)).fetchone()
            db.execute("INSERT INTO threads (id, harness, native, title, cwd, updated_at, created_at, path, resume, available, stamp, indexed) VALUES (?,?,?,?,?,?,?,?,?,?,?,NULL) "
                       "ON CONFLICT(id) DO UPDATE SET title=excluded.title, cwd=excluded.cwd, updated_at=excluded.updated_at, created_at=excluded.created_at, path=excluded.path, resume=excluded.resume, available=excluded.available, stamp=excluded.stamp",
                       (tid, t["harness"], t["native"], first_line(t["title"], 200).strip('"“”\' ') or "Untitled conversation", t["cwd"], t["updated"], t["created"], t["path"],
                        json.dumps(t["resume"]) if t["resume"] else None, int(t["stamp"] is not None), t["stamp"]))
            if t["stamp"] is not None:
                t["stamp"] = f"p{PARSER}|{t['stamp']}"
                db.execute("UPDATE threads SET stamp=? WHERE id=?", (t["stamp"], tid))
            if t["stamp"] is not None and (old is None or old["indexed"] != t["stamp"]):
                changed.append(t)
        db.commit()
        changed.sort(key=lambda t: -t["updated"])  # newest first: they're the ones people look for
        start, done = time.monotonic(), 0
        for t in changed:
            if done and time.monotonic() - start > budget:
                break
            try:
                msgs = []
                for m in t["load"]():
                    msgs.append((t["id"], *m))
                    if len(msgs) >= MAX_MESSAGES:
                        break
            except Exception as e:
                errors[t["harness"]] = f"{type(e).__name__}: {e}"
                msgs = []
            with db:
                db.execute("DELETE FROM messages WHERE thread_id=?", (t["id"],))
                db.executemany("INSERT INTO messages VALUES (?,?,?,?)", msgs)
                db.execute("UPDATE threads SET indexed=? WHERE id=?", (t["stamp"], t["id"]))
            done += 1
        return {**counts(db), "pending": done < len(changed), "reread": done, "errors": errors}


def match_query(q):
    tokens = re.findall(r"\w+", q, flags=re.UNICODE)
    return " AND ".join('"' + t + '"*' for t in tokens[:16])


def phrase_query(tokens):
    return '"' + " ".join(tokens[:16]) + '"'


def summarize(text, q, length=220):
    text = " ".join((text or "").split())
    tokens = re.findall(r"\w+", q or "")
    m = re.search("|".join(re.escape(t) for t in tokens), text, re.I) if tokens else None
    s = max(0, m.start() - 60) if m else 0
    return ("…" if s else "") + text[s:s + length] + ("…" if len(text) > s + length else "")


def search(db, a):
    where, params = [], []
    if a.harness:
        hs = [h for h in a.harness.split(",") if h]
        where.append("harness IN (%s)" % ",".join("?" * len(hs)))
        params += hs
    if a.project:
        where.append("(cwd=? OR cwd LIKE ?)")
        params += [a.project, a.project.rstrip("/") + "/%"]
    if a.days:
        where.append("updated_at>=?")
        params.append(int(time.time()) - a.days * 86400)
    rows = db.execute("SELECT * FROM threads" + (" WHERE " + " AND ".join(where) if where else ""), params).fetchall()
    q = (a.query or "").strip().lower()
    tokens = re.findall(r"\w+", q)
    hits, exact = {}, {}
    fts = match_query(q)
    if fts:
        for r in db.execute("SELECT thread_id, text, role, bm25(messages) AS rank FROM messages WHERE messages MATCH ? ORDER BY rank LIMIT 3000", (fts,)):
            hits.setdefault(r["thread_id"], r)
        if len(tokens) > 1:  # the words in this order, side by side
            for r in db.execute("SELECT thread_id, text, role, bm25(messages) AS rank FROM messages WHERE messages MATCH ? ORDER BY rank LIMIT 3000", (phrase_query(tokens),)):
                exact.setdefault(r["thread_id"], r)
    words = lambda s: re.findall(r"\w+", (s or "").lower())
    has_all = lambda ws: bool(tokens) and all(any(w.startswith(t) for w in ws) for t in tokens)
    out = []
    for r in rows:
        title_hit = has_all(words(r["title"]))
        place_hit = has_all(words(f"{r['cwd']} {r['native']} {r['harness']}"))
        body = exact.get(r["id"]) or hits.get(r["id"])
        if q and not title_hit and not place_hit and body is None:
            continue
        score = ((200 if r["id"] in exact else 0) + (100 if title_hit else 0) + (25 if place_hit else 0)
                 + (60 if q and q in (r["title"] or "").lower() else 0) + (min(30, -body["rank"]) if body else 0))
        out.append({"id": r["id"], "harness": r["harness"], "title": r["title"], "cwd": r["cwd"], "updated_at": r["updated_at"],
                    "available": bool(r["available"]), "indexed": r["indexed"] == r["stamp"], "resumable": bool(r["resume"]),
                    "snippet": summarize(body["text"] if body else r["title"], q), "match_role": body["role"] if body else None, "score": score})
    out.sort(key=lambda x: (-x["score"], -x["updated_at"]))
    return {"results": out[:80], "matched": len(out), **counts(db)}


def pid_alive(pid):
    try:
        os.kill(int(pid), 0)
        return True
    except (OSError, ValueError):
        return False


def live_pids(harness, native, path):
    """Processes that have this thread open right now, so it's focused instead of started twice."""
    pids = set()
    if harness == "claude":
        # Claude Code writes sessions/<pid>.json for each running session.
        for f in glob.glob(str(env_path("CLAUDE_CONFIG_DIR", HOME / ".claude") / "sessions" / "*.json")):
            try:
                d = json.load(open(f))
            except (OSError, json.JSONDecodeError):
                continue
            if d.get("sessionId") == native and pid_alive(d.get("pid")):
                pids.add(int(d["pid"]))
    if path and os.path.isfile(path) and shutil.which("lsof") and not path.endswith((".db", ".sqlite", ".sqlite3")):
        try:
            import subprocess
            r = subprocess.run(["lsof", "-t", "--", path], capture_output=True, text=True, timeout=3)
            pids.update(int(x) for x in r.stdout.split() if x.isdigit() and int(x) != os.getpid())
        except (OSError, subprocess.SubprocessError):
            pass
    return sorted(pids)


def detail(db, a):
    r = db.execute("SELECT * FROM threads WHERE id=?", (a.id,)).fetchone()
    if r is None:
        raise ValueError("This conversation is no longer in its harness's history. Refresh and search again.")
    msgs = []
    fts = match_query(a.query or "")
    tokens = re.findall(r"\w+", a.query or "")
    if len(tokens) > 1:
        msgs = db.execute("SELECT role, timestamp, text FROM messages WHERE messages MATCH ? AND thread_id=? ORDER BY bm25(messages) LIMIT 4", (phrase_query(tokens), a.id)).fetchall()
    if fts and not msgs:
        msgs = db.execute("SELECT role, timestamp, text FROM messages WHERE messages MATCH ? AND thread_id=? ORDER BY bm25(messages) LIMIT 4", (fts, a.id)).fetchall()
    if not msgs:
        msgs = list(reversed(db.execute("SELECT role, timestamp, text FROM messages WHERE thread_id=? ORDER BY rowid DESC LIMIT 4", (a.id,)).fetchall()))
    resume = json.loads(r["resume"]) if r["resume"] else None
    reason = ""
    if not resume:
        reason = "This harness can't reopen a conversation from here: search and preview only."
    elif resume.get("cwd") and not os.path.isdir(resume["cwd"]):
        reason = f"The project folder is gone: {resume['cwd']}"
    elif resume["kind"] == "terminal" and not shutil.which(resume["argv"][0]) and not os.path.exists(os.path.expanduser(f"~/.local/bin/{resume['argv'][0]}")):
        reason = f"{resume['argv'][0]} isn't installed on this machine (or isn't on Herdr's PATH)."
    elif resume["kind"] == "open" and not os.path.isdir(f"/Applications/{resume['app']}.app"):
        reason = f"{resume['app']} isn't installed."
    return {"id": r["id"], "harness": r["harness"], "native": r["native"], "title": r["title"], "cwd": r["cwd"], "updated_at": r["updated_at"],
            "resume": resume, "resumable": bool(resume) and not reason, "resume_error": reason,
            "live_pids": live_pids(r["harness"], r["native"], r["path"]),
            "messages": [{"role": m["role"], "timestamp": m["timestamp"], "text": m["text"][:6000]} for m in msgs]}


def main():
    os.umask(0o077)
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=Path(os.environ.get("HERDR_APP_HOME", str(HOME / ".config/herdr-app"))) / "data/agent-threads")
    ap.add_argument("action", choices=("sync", "search", "detail", "harnesses"))
    ap.add_argument("--query", default="")
    ap.add_argument("--id")
    ap.add_argument("--harness")
    ap.add_argument("--project")
    ap.add_argument("--days", type=int)
    ap.add_argument("--budget", type=float, default=4)
    a = ap.parse_args()
    with connect(a.data) as db:
        if a.action == "sync":
            out = sync(db, a.data, a.budget, set(a.harness.split(",")) if a.harness else None)
        elif a.action == "search":
            out = search(db, a)
        elif a.action == "detail":
            out = detail(db, a)
        else:
            out = counts(db)
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    try:
        main()
    except (sqlite3.Error, OSError, ValueError) as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
