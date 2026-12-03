// terminal-browser ⇄ Herdr App bridge.
//
// terminal-browser (https://github.com/zenbu-labs/terminal-browser) scripts the terminal it runs in
// through a small socket API: open a split, list panes, send text to a coding agent, paste, focus.
// It knows the Herdr TUI and Ghostty, but not the Herdr App (whose terminals say TERM_PROGRAM=ghostty),
// so without this bridge its splits and "send to agent" (ctrl+g) would drive the wrong app.
//
// This answers that API for the Herdr App, using Herdr's own CLIs (`herdr-app do`, `hc`).
// A pane is a Herdr terminal address (`t7`); a tab is a Herdr tab id.
//
//   node bridge.mjs              listen (exits on its own when Herdr quits)
//   node bridge.mjs --ping       exit 0 if a bridge is answering
//
// terminal-browser finds it through TERMINAL_BROWSER_TERMINAL_SOCKET=<socket below>, which the
// Browser mod sets for every browser it opens (and ~/.zshrc sets in Herdr terminals, for agents).
// Only the user who runs it can connect (0600 socket in a 0700 folder). It writes nothing but the
// socket and its pid file, and it never presses Enter in anyone's prompt.

import { execFile } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const STATE = path.join(os.homedir(), ".local", "state", "pixel-browser");
export const SOCKET = path.join(STATE, "terminal.sock");
const HC = process.env.HC_BIN || "hc";
const APP = process.env.HERDR_APP_BIN || "herdr-app";
const PATHS = [path.join(os.homedir(), ".local", "bin"), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"];
const ENV = { ...process.env, PATH: [...PATHS, process.env.PATH ?? ""].join(":") };

function run(cmd, args, input) {
  return new Promise((resolve, reject) => {
    const child = execFile(cmd, args, { env: ENV, timeout: 8000, maxBuffer: 16 << 20 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${cmd} ${args[0] ?? ""}: ${String(stderr || err.message).trim().split("\n").pop()}`));
      else resolve(stdout);
    });
    if (input !== undefined) child.stdin.end(input);
  });
}
const json = async (cmd, args) => JSON.parse(await run(cmd, args));
const herdr = (command, args) => run(APP, ["do", command, JSON.stringify(args ?? {})]);

// ── The Herdr side: terminals, their panes, tabs and ttys ────────────────────────────────────
async function world() {
  const [app, core] = await Promise.all([json(APP, ["ls"]), json(HC, ["ls", "--json"])]);
  const byAddr = new Map();
  for (const space of app.spaces ?? []) {
    for (const tab of space.tabs ?? []) {
      for (const t of tab.terminals ?? []) byAddr.set(t.terminal, { id: t.terminal, pane: t.pane, tab: tab.id, space: space.id, app: t.app });
    }
  }
  const live = (core.terminals ?? core).filter((t) => t.state === "live" && byAddr.has(t.address));
  // hc ls is terse: ask for each one in full (pid, foreground) in parallel.
  const full = await Promise.all(live.map((t) => json(HC, ["get", t.address, "--json"]).catch(() => null)));
  const pids = full.filter(Boolean).map((t) => t.pid).filter(Boolean);
  const ttys = new Map();
  if (pids.length) {
    const out = await run("ps", ["-o", "pid=,tty=", "-p", pids.join(",")]).catch(() => "");
    for (const line of out.split("\n")) {
      const [pid, tty] = line.trim().split(/\s+/);
      if (pid && tty && tty !== "??" && tty !== "?") ttys.set(Number(pid), `/dev/${tty}`);
    }
  }
  return full.filter(Boolean).map((t) => ({
    ...byAddr.get(t.address),
    pid: t.pid,
    fgPid: t.foreground?.pid ?? null,
    tty: ttys.get(t.pid) ?? null,
    command: Array.isArray(t.foreground?.argv) ? t.foreground.argv.join(" ") : null,
  }));
}

async function ancestors(pid) {
  const chain = [];
  let p = Number(pid);
  for (let i = 0; i < 40 && p > 1; i++) {
    chain.push(p);
    const out = await run("ps", ["-o", "ppid=", "-p", String(p)]).catch(() => "");
    p = Number(out.trim());
  }
  return chain;
}

async function whereIs(tty, callerPid) {
  // A pane that was just split may not be listed yet: look again for up to ~3 s.
  for (let i = 0; i < 6; i++) {
    const found = await whereOnce(tty, callerPid);
    if (found.me || i === 5) return found;
    await sleep(500);
  }
}

async function whereOnce(tty, callerPid) {
  const all = await world();
  let me = tty ? all.find((t) => t.tty === tty) : null;
  if (!me && callerPid) {
    // Under a nested pty (an agent's shell tool, a multiplexer): the first terminal whose shell or
    // foreground process is an ancestor of the caller.
    for (const pid of await ancestors(callerPid)) {
      me = all.find((t) => t.pid === pid || t.fgPid === pid);
      if (me) break;
    }
  }
  return { me, all };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// ── The API (protocol 1) ───────────────────────────────────────────────────────────────────────
const METHODS = {
  async hello() {
    return { name: "herdr-app", methods: ["getCurrentPane", "split", "listPanes", "neighbor", "sendText", "pasteKey", "focusPane"] };
  },

  async getCurrentPane({ tty }, caller) {
    const { me } = await whereIs(tty, caller?.pid);
    return { pane: me ? { id: me.id, tab: me.tab } : null };
  },

  async listPanes({ tty }, caller) {
    const { me, all } = await whereIs(tty, caller?.pid);
    const tab = me?.tab;
    return { panes: all.filter((t) => !tab || t.tab === tab).map((t) => ({ id: t.id, tab: t.tab, tty: t.tty, command: t.command })) };
  },

  // terminal-browser opens a new split when there's no neighbour; that's always right here.
  async neighbor() {
    return { pane: null };
  },

  async split({ from, direction, command, size }, caller) {
    const all = await world();
    const src = all.find((t) => t.id === from?.id);
    if (!src) throw new Error(`no Herdr terminal ${from?.id}`);
    // Run the command in the caller's folder, and let what it opens find this bridge too.
    const cwd = caller?.cwd || os.homedir();
    const line = `cd ${q(cwd)} 2>/dev/null; export TERMINAL_BROWSER_TERMINAL_SOCKET=${q(SOCKET)}; exec ${command.map(q).join(" ")}`;
    await herdr("pane.split", { direction: direction === "down" || direction === "up" ? "down" : "right", pane: src.pane, argv: ["/bin/sh", "-c", line] });
    return {};
  },

  // Text for an agent's prompt: pasted (bracketed, like a person pasting), never submitted.
  // Herdr pastes from the clipboard, so the clipboard is borrowed and put back.
  async sendText({ pane, text }) {
    const before = await run("pbpaste", []).catch(() => null);
    await run("pbcopy", [], String(text));
    await herdr("pane.focus", { terminal: pane });
    await sleep(120);
    await herdr("terminal.paste");
    await sleep(500);
    const now = await run("pbpaste", []).catch(() => null);
    if (before !== null && now === String(text)) await run("pbcopy", [], before);
    return {};
  },

  // A literal ctrl+v, so an agent reads an image from the clipboard.
  async pasteKey({ pane }) {
    await run(HC, ["keys", pane, "ctrl+v"]);
    return {};
  },

  async focusPane({ pane }) {
    await herdr("pane.focus", { terminal: pane });
    return {};
  },
};

async function answer(line) {
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return { id: "", error: { message: "not json" } };
  }
  const fn = METHODS[req.method];
  if (!fn) return { id: req.id, error: { message: `unknown method ${req.method}` } };
  try {
    return { id: req.id, result: await fn(req.params ?? {}, req.caller ?? {}) };
  } catch (e) {
    return { id: req.id, error: { message: String(e?.message ?? e) } };
  }
}

function ping() {
  return new Promise((resolve) => {
    const c = net.connect(SOCKET);
    const done = (ok) => { c.destroy(); resolve(ok); };
    c.setTimeout(1500, () => done(false));
    c.on("error", () => done(false));
    c.on("data", (d) => done(String(d).includes('"herdr-app"')));
    c.on("connect", () => c.write(`${JSON.stringify({ id: "ping", method: "hello", params: { protocol: 1 } })}\n`));
  });
}

// For the pane toolbars: every open browser with the Herdr terminal and tab it's drawn in (by the
// pane terminal-browser recorded, else by its tty), and its tabs' titles and URLs.
async function browsers() {
  const tb = process.argv[process.argv.indexOf("--browsers") + 1] || "terminal-browser";
  const data = JSON.parse(await run(tb, ["ls", "--all", "--json"]));
  const all = await world();
  return (data.browsers ?? []).map((b) => {
    const t = all.find((x) => x.id === b.pane?.pane) ?? all.find((x) => b.tty && x.tty === b.tty);
    return { key: b.key, terminal: t?.id ?? null, herdrTab: t?.tab ?? null,
      tabs: (b.tabs ?? []).map((x) => ({ id: x.id, title: x.title ?? "", url: x.url ?? "", active: Boolean(x.active) })) };
  });
}

async function main() {
  if (process.argv.includes("--ping")) process.exit((await ping()) ? 0 : 1);
  if (process.argv.includes("--browsers")) {
    try { process.stdout.write(JSON.stringify(await browsers())); process.exit(0); }
    catch (e) { process.stderr.write(String(e?.message ?? e)); process.exit(1); }
  }
  if (await ping()) process.exit(0); // one is already answering
  fs.mkdirSync(STATE, { recursive: true, mode: 0o700 });
  fs.chmodSync(STATE, 0o700);
  try { fs.unlinkSync(SOCKET); } catch {}
  const server = net.createServer((conn) => {
    let buf = "";
    conn.setEncoding("utf8");
    conn.on("data", async (chunk) => {
      buf += chunk;
      const nl = buf.indexOf("\n");
      if (nl < 0) return;
      const reply = await answer(buf.slice(0, nl));
      conn.end(`${JSON.stringify(reply)}\n`);
    });
    conn.on("error", () => {});
  });
  server.listen(SOCKET, () => {
    fs.chmodSync(SOCKET, 0o600);
    fs.writeFileSync(path.join(STATE, "bridge.pid"), String(process.pid));
  });
  // Leave with Herdr: when the app is gone for a minute, stop.
  let away = 0;
  setInterval(async () => {
    const up = await run("pgrep", ["-x", "Herdr"]).then(() => true, () => false);
    away = up ? 0 : away + 1;
    if (away >= 2) { try { fs.unlinkSync(SOCKET); } catch {} process.exit(0); }
  }, 30_000).unref?.();
  setInterval(() => {}, 1 << 30);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
export { METHODS, answer };
