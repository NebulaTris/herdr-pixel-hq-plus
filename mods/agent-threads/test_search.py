"""Synthetic history for every harness (no real conversations), indexed, searched and previewed.
Run: python3 -m unittest discover -s mods/agent-threads -p 'test_*.py'"""
import json
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent


def w(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)


def jl(*rows):
    return "\n".join(json.dumps(r) for r in rows) + "\n"


class AgentThreads(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        h = cls.home = Path(cls.tmp.name)
        proj = h / "Code" / "orbit"
        (proj / ".git").mkdir(parents=True)
        P = str(proj)
        # Claude Code
        w(h / ".claude/projects/-x-orbit/c1a.jsonl", jl(
            {"type": "user", "cwd": P, "message": {"role": "user", "content": "Fix the flaky websocket reconnect test"}, "timestamp": "2026-11-01T10:00:00Z"},
            {"type": "assistant", "cwd": P, "message": {"role": "assistant", "content": [{"type": "thinking", "thinking": "hmm"}, {"type": "text", "text": "The reconnect backoff never resets."}]}},
            {"type": "user", "cwd": P, "message": {"role": "user", "content": [{"type": "tool_result", "content": "ok"}]}},
            {"type": "user", "isMeta": True, "message": {"role": "user", "content": "<command-name>/clear</command-name>"}},
            {"type": "ai-title", "aiTitle": "Websocket reconnect fix", "sessionId": "c1a"}))
        # Codex rollout (no state db)
        w(h / ".codex/sessions/2026/11/02/rollout-2026-11-02T10-00-00-0199aaaa-bbbb-cccc-dddd-eeeeffff0000.jsonl", jl(
            {"type": "session_meta", "payload": {"cwd": P}},
            {"type": "event_msg", "payload": {"type": "user_message", "message": "Add pagination to the invoices API"}, "timestamp": "t"},
            {"type": "event_msg", "payload": {"type": "agent_message", "message": "Added cursor pagination."}, "timestamp": "t"}))
        # Antigravity
        w(h / ".gemini/antigravity-ide/brain/ag-1/.system_generated/logs/transcript.jsonl", jl(
            {"step_index": 0, "source": "USER_EXPLICIT", "type": "USER_INPUT", "created_at": "2026-11-03T10:00:00Z",
             "content": f"<USER_REQUEST>\nMake the loader page feel more aesthetic\n</USER_REQUEST>\n<ADDITIONAL_METADATA>\nActive Document: {P}/web/loader.html (LANGUAGE_HTML)\n</ADDITIONAL_METADATA>"},
            {"step_index": 1, "source": "MODEL", "type": "PLANNER_RESPONSE", "content": "I softened the gradient and spacing."},
            {"step_index": 2, "source": "MODEL", "type": "VIEW_FILE", "content": "secret file body"}))
        # Kiro 3.0, 2.x classic, SQLite v2 and v1
        w(h / ".kiro/sessions/abc/sess_1/session.json", json.dumps({"id": "sess_1", "title": "Terraform drift", "workspacePaths": [P], "createdAt": "2026-11-04T10:00:00Z", "lastModifiedAt": "2026-11-04T11:00:00Z"}))
        # Shaped like kiro-cli-history's fixtures (tool calls and a usage summary are not messages).
        w(h / ".kiro/sessions/abc/sess_1/messages.jsonl", jl({"payload": {"type": "user", "content": "Why does terraform plan show drift on the bucket?"}},
                                                           {"payload": {"type": "tool_call", "toolName": "tools: fs_read"}},
                                                           {"payload": {"type": "assistant", "content": "The bucket ACL is managed twice."}},
                                                           {"payload": {"type": "usage_summary", "promptTurnSummaries": [{"unit": "credit", "usage": 1.25}]}}))
        w(h / ".kiro/sessions/cli/k2.json", json.dumps({"session_id": "k2", "title": "Lambda cold starts", "cwd": P, "updated_at": "2026-11-05T10:00:00Z"}))
        w(h / ".kiro/sessions/cli/k2.jsonl", jl({"version": "v1", "kind": "Prompt", "data": {"message_id": "m1", "content": [{"kind": "text", "data": "Reduce lambda cold starts"}]}},
                                               {"version": "v1", "kind": "AssistantMessage", "data": {"message_id": "m2", "content": [{"kind": "text", "data": "Use provisioned concurrency."}]}}))
        kdir = h / ("Library/Application Support/kiro-cli" if sys.platform == "darwin" else ".local/share/kiro-cli")
        kdir.mkdir(parents=True)
        db = sqlite3.connect(kdir / "data.sqlite3")
        db.execute("CREATE TABLE conversations_v2 (key TEXT, conversation_id TEXT, value TEXT, created_at INTEGER, updated_at INTEGER)")
        db.execute("CREATE TABLE conversations (key TEXT, value TEXT)")
        # A real history pairs entries: a prompt, then the reply; tool use is an entry with an empty content.
        hist = lambda q, a: json.dumps({"conversation_id": "k1", "history": [
            {"user": {"content": {"Prompt": {"prompt": q}}}, "assistant": {}},
            {"user": {}, "assistant": {"ToolUse": {"message_id": "t", "content": "", "tool_uses": [{"name": "fs_read"}]}}},
            {"user": {}, "assistant": {"Response": {"message_id": "r", "content": a}}}]})
        db.execute("INSERT INTO conversations_v2 VALUES (?,?,?,?,?)", (P, "kv2", hist("Explain the dynamodb hot partition", "Spread the keys."), 1793000000000, 1793001000000))
        db.execute("INSERT INTO conversations VALUES (?,?)", (P, hist("Old kiro question about ecs", "ECS answer.")))
        db.commit(); db.close()
        # Cursor CLI store.db (hex meta, JSON and binary blobs) and an IDE transcript
        sd = h / ".cursor/chats/hash1/cur-1"
        sd.mkdir(parents=True)
        db = sqlite3.connect(sd / "store.db")
        db.execute("CREATE TABLE meta (key TEXT, value TEXT)"); db.execute("CREATE TABLE blobs (id TEXT, data BLOB)")
        db.execute("INSERT INTO meta VALUES ('0', ?)", (json.dumps({"agentId": "cur-1", "name": "Tailwind migration", "createdAt": 1793100000000}).encode().hex(),))
        db.execute("INSERT INTO blobs VALUES ('a', ?)", (json.dumps({"role": "user", "content": [{"type": "text", "text": "Migrate the buttons to tailwind"}]}).encode(),))
        db.execute("INSERT INTO blobs VALUES ('b', ?)", (json.dumps({"role": "assistant", "content": [{"type": "reasoning", "text": "x"}, {"type": "text", "text": "Converted 14 buttons."}]}).encode(),))
        db.execute("INSERT INTO blobs VALUES ('c', ?)", (b"\x0a\x20" + f'{{"cwd":"{P}"}}'.encode(),))
        db.commit(); db.close()
        # Real layout (Cursor forum sample): agent-transcripts/<id>/<id>.jsonl, rows of {role, message: {content: [blocks]}},
        # user text in <user_query>, tool_use blocks, and delegated runs under subagents/.
        w(h / ".cursor/projects/x/agent-transcripts/ide-9/ide-9.jsonl", jl(
            {"role": "user", "message": {"content": [{"type": "text", "text": "<user_query>\nWhy is the sidebar janky\n</user_query>"}]}},
            {"role": "assistant", "message": {"content": [{"type": "tool_use", "name": "read_file", "input": {}}, {"type": "text", "text": "Layout thrash in onScroll."}]}}))
        w(h / ".cursor/projects/x/agent-transcripts/ide-9/subagents/sub-1.jsonl", jl(
            {"role": "user", "message": {"content": [{"type": "text", "text": "subagent busywork zebra"}]}}))
        w(h / ".cursor/projects/x/agent-transcripts/old-1.txt", "user:\nlegacy question about webpack\nassistant:\nUse vite.\n")
        # Hermes
        (h / ".hermes").mkdir()
        db = sqlite3.connect(h / ".hermes/state.db")
        db.execute("CREATE TABLE sessions (id TEXT, title TEXT, cwd TEXT, started_at REAL, ended_at REAL, parent_session_id TEXT, archived INTEGER)")
        db.execute("CREATE TABLE messages (id INTEGER PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, timestamp REAL)")
        db.execute("INSERT INTO sessions VALUES ('h1','Morning briefing',?,1793200000,1793200500,NULL,0)", (P,))
        db.executemany("INSERT INTO messages (session_id, role, content, timestamp) VALUES (?,?,?,?)",
                       [("h1", "user", "Summarise my calendar", 1793200000), ("h1", "tool", "{...}", 1793200001), ("h1", "assistant", "Three meetings today.", 1793200002)])
        db.commit(); db.close()
        # OpenCode
        od = h / ".local/share/opencode"; od.mkdir(parents=True)
        db = sqlite3.connect(od / "opencode.db")
        db.execute("CREATE TABLE session_v2 (id TEXT, directory TEXT, title TEXT, time_created INTEGER, time_updated INTEGER, parent_id TEXT, time_archived INTEGER)")
        db.execute("CREATE TABLE session_message (id TEXT, session_id TEXT, type TEXT, seq INTEGER, data TEXT)")
        db.execute("INSERT INTO session_v2 VALUES ('ses_1',?, 'Rust borrow error', 1793300000000, 1793300100000, NULL, NULL)", (P,))
        db.executemany("INSERT INTO session_message VALUES (?,?,?,?,?)", [
            ("m1", "ses_1", "user", 1, json.dumps({"text": "borrowed value does not live long enough"})),
            ("m2", "ses_1", "assistant", 2, json.dumps({"content": [{"type": "reasoning", "text": "r"}, {"type": "text", "text": "Clone the Arc before the spawn."}]}))])
        db.commit(); db.close()
        # Pi, Gemini CLI, Copilot, Ollama
        w(h / ".pi/agent/sessions/--x--/2026_p1.jsonl", jl({"type": "session", "cwd": P}, {"type": "message", "message": {"role": "user", "content": [{"type": "text", "text": "Write a haiku generator"}]}}))
        import hashlib
        w(h / ".gemini/tmp/abc/chats/session-g1.json", json.dumps({"sessionId": "g1", "projectHash": hashlib.sha256(P.encode()).hexdigest(), "messages": [{"type": "user", "content": "Explain kubernetes operators"}, {"type": "gemini", "content": "Controllers with CRDs."}]}))
        w(h / ".copilot/session-state/cp1.jsonl", jl({"type": "user.message", "data": {"content": "Rename the env vars"}}, {"type": "assistant.message", "data": {"content": "Renamed 6."}}))
        w(h / ".ollama/history", "how do llamas sleep\n/bye\n")
        cls.env = {**os.environ, "HOME": str(h), "HERDR_APP_HOME": str(h / "herdr")}
        for v in ("CLAUDE_CONFIG_DIR", "CODEX_HOME", "PI_CODING_AGENT_DIR"):
            cls.env.pop(v, None)
        cls.P = P
        cls.sync = cls.run_("sync", "--budget", "30")

    @classmethod
    def run_(cls, *args):
        r = subprocess.run([sys.executable, str(HERE / "search.py"), *args], env=cls.env, capture_output=True, text=True)
        return json.loads(r.stdout or r.stderr)

    def test_every_harness_indexed(self):
        s = self.sync
        self.assertFalse(s["pending"])
        self.assertEqual(s["errors"], {})
        want = {"claude": self.sync["harnesses"]["claude"], "codex": 1, "antigravity": 1, "kiro": 4, "cursor": 3, "hermes": 1, "opencode": self.sync["harnesses"]["opencode"], "pi": 1, "gemini": 1, "copilot": 1, "ollama": 1}
        self.assertEqual(s["harnesses"], want)

    def find(self, q, **kw):
        args = ["search", "--query", q] + sum([[f"--{k}", v] for k, v in kw.items()], [])
        return self.run_(*args)["results"]

    def test_search_bodies_per_harness(self):
        for q, h in [("backoff", "claude"), ("pagination", "codex"), ("gradient", "antigravity"), ("bucket ACL", "kiro"),
                     ("provisioned concurrency", "kiro"), ("hot partition", "kiro"), ("ecs", "kiro"), ("tailwind", "cursor"),
                     ("onScroll", "cursor"), ("calendar", "hermes"), ("Arc", "opencode"), ("haiku", "pi"), ("operators", "gemini"),
                     ("env vars", "copilot"), ("llamas", "ollama")]:
            res = self.find(q)
            self.assertTrue(res and res[0]["harness"] == h, (q, h, res[:1]))

    def test_titles_and_folders(self):
        r = {x["harness"] + ":" + x["title"]: x for x in self.find("")}
        self.assertIn("claude:Websocket reconnect fix", r)
        self.assertIn("cursor:Tailwind migration", r)
        self.assertIn("kiro:Terraform drift", r)
        self.assertEqual(r["antigravity:Make the loader page feel more aesthetic"]["cwd"], self.P)  # git root of the active document
        self.assertEqual(r["cursor:Tailwind migration"]["cwd"], self.P)  # from a binary blob

    def test_kiro_message_counts(self):
        ix = sqlite3.connect(self.home / "herdr/data/agent-threads/threads.sqlite")
        n = dict(ix.execute("SELECT t.title, count(m.rowid) FROM threads t LEFT JOIN messages m ON m.thread_id=t.id WHERE t.harness='kiro' GROUP BY t.id"))
        self.assertEqual(n, {"Terraform drift": 2, "Lambda cold starts": 2, "Explain the dynamodb hot partition": 2, "Old kiro question about ecs": 2})

    def test_cursor_transcripts(self):
        r = {x["title"]: x for x in self.find("", harness="cursor")}
        self.assertIn("Why is the sidebar janky", r)          # <user_query> tags gone
        self.assertIn("legacy question about webpack", r)     # legacy .txt
        self.assertEqual(self.find("zebra"), [])               # subagent runs aren't threads
        d = self.run_("detail", "--id", r["Why is the sidebar janky"]["id"])
        self.assertEqual([m["role"] for m in d["messages"]], ["user", "assistant"])

    def test_noise_left_out(self):
        self.assertEqual(self.find("secret file body"), [])   # tool output
        self.assertEqual(self.find("clear"), [])               # slash command
        self.assertEqual(self.find("ADDITIONAL_METADATA"), [])

    def test_filters(self):
        self.assertTrue(all(x["harness"] == "kiro" for x in self.find("", harness="kiro")))
        self.assertEqual({x["harness"] for x in self.find("", harness="claude,cursor")}, {"claude", "cursor"})
        self.assertTrue(all(x["cwd"] == self.P for x in self.find("", project=self.P)))

    def test_resume_commands(self):
        ids = {x["harness"] + ":" + x["title"]: x["id"] for x in self.find("")}
        d = lambda k: self.run_("detail", "--id", ids[k])["resume"]
        self.assertEqual(d("claude:Websocket reconnect fix")["argv"], ["claude", "--resume", "c1a"])
        self.assertEqual(d("kiro:Terraform drift")["argv"], ["kiro-cli", "chat", "--resume-id", "sess_1"])
        self.assertEqual(d("kiro:Lambda cold starts")["argv"], ["kiro-cli", "chat", "--resume-id", "k2"])
        self.assertEqual(d("cursor:Tailwind migration")["argv"][1:], ["--resume", "cur-1"])
        self.assertEqual(d("hermes:Morning briefing")["argv"], ["hermes", "--resume", "h1"])
        self.assertEqual(d("opencode:Rust borrow error")["argv"], ["opencode", self.P, "--session", "ses_1"])
        self.assertEqual(d("gemini:Explain kubernetes operators"), {"kind": "terminal", "argv": ["gemini", "--resume", "g1"], "cwd": self.P})  # folder from its hash
        self.assertEqual(d("pi:Write a haiku generator")["argv"][:2], ["pi", "--session"])
        det = self.run_("detail", "--id", ids["ollama:Prompts typed in ollama run"])
        self.assertFalse(det["resumable"])

    def test_preview_and_reindex(self):
        det = self.run_("detail", "--id", "claude:c1a", "--query", "backoff")
        self.assertEqual(det["messages"][0]["role"], "assistant")
        f = self.home / ".claude/projects/-x-orbit/c1a.jsonl"
        with f.open("a") as fh:
            fh.write(json.dumps({"type": "user", "message": {"role": "user", "content": "Also add jitter please"}}) + "\n")
        self.run_("sync")
        self.assertEqual(self.find("jitter")[0]["harness"], "claude")

    def test_exact_phrase_ranks_first(self):
        # The trap from real use: another thread's title holds every query word as a fragment
        # ("rate" in "moderate", "with" in "withdrawn"). The thread that has the exact phrase wins.
        h = self.home
        w(h / ".claude/projects/-x-orbit/rank1.jsonl", jl(
            {"type": "user", "message": {"role": "user", "content": "unrelated body text"}},
            {"type": "ai-title", "aiTitle": "Moderate limits withdrawn retries"}))
        w(h / ".claude/projects/-x-orbit/rank3.jsonl", jl(
            {"type": "user", "message": {"role": "user", "content": "Client tweaks"}},
            {"type": "assistant", "message": {"role": "assistant", "content": "Next I'll add a rate limit with retries to the client."}},
            {"type": "ai-title", "aiTitle": "Client tweaks"}))
        self.run_("sync")
        self.assertEqual(self.find("rate limit with retries")[0]["id"], "claude:rank3")
        det = self.run_("detail", "--id", "claude:rank3", "--query", "limit with retries")
        self.assertIn("limit with retries", det["messages"][0]["text"])

    def test_reader_change_rereads(self):
        self.assertEqual(self.run_("sync")["reread"], 0)  # nothing changed
        env = dict(self.env, AGENT_THREADS_PARSER_SALT="next")
        r = subprocess.run([sys.executable, str(HERE / "search.py"), "sync", "--budget", "30"], env=env, capture_output=True, text=True)
        out = json.loads(r.stdout)
        self.assertEqual(out["reread"], out["total"])  # a new reader reads every thread again
        subprocess.run([sys.executable, str(HERE / "search.py"), "sync", "--budget", "30"], env=self.env, capture_output=True)

    def test_opencode_quoted_prompt(self):
        h = self.home
        db = sqlite3.connect(h / ".local/share/opencode/opencode.db")
        db.execute("INSERT INTO session_v2 VALUES ('ses_q',?, '\"Quoted title', 1793300000000, 1793300200000, NULL, NULL)", (self.P,))
        db.execute("INSERT INTO session_message VALUES ('mq','ses_q','user',1,?)", (json.dumps({"text": json.dumps("Reply with JSON only.\n\nplease")}),))
        db.commit(); db.close()
        self.run_("sync")
        d = self.run_("detail", "--id", "opencode:ses_q")
        self.assertEqual(d["title"], "Quoted title")
        self.assertTrue(d["messages"][0]["text"].startswith("Reply with JSON only."))

    def test_running_claude_session_is_detected(self):
        w(self.home / ".claude/sessions/1.json", json.dumps({"pid": os.getpid(), "sessionId": "c1a"}))
        w(self.home / ".claude/sessions/2.json", json.dumps({"pid": 999999, "sessionId": "rank1"}))  # gone
        self.assertEqual(self.run_("detail", "--id", "claude:c1a")["live_pids"], [os.getpid()])
        self.assertEqual(self.run_("detail", "--id", "claude:rank1")["live_pids"], [])
        (self.home / ".claude/sessions/1.json").unlink()

    def test_sources_untouched(self):
        before = (self.home / ".hermes/state.db").read_bytes()
        self.run_("sync")
        self.assertEqual(before, (self.home / ".hermes/state.db").read_bytes())
        self.assertEqual(oct((self.home / "herdr/data/agent-threads/threads.sqlite").stat().st_mode & 0o777), "0o600")


if __name__ == "__main__":
    unittest.main()
