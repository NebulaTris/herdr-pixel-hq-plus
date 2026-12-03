// Cmd-click (Ctrl-click) a web link in a terminal: it opens in terminal-browser
// (https://terminal-browser.com), a real browser drawn inside a Herdr pane beside the
// one you clicked, rather than in your system browser. Good for a dev server
// (`http://localhost:5173`), a PR, a preview deploy or docs an agent just printed.
//
// One browser pane per tab: a second click replaces it, so panes don't pile up.
// Falls back to the system browser ("pass") when terminal-browser is missing or can't
// start (for example, when a device policy blocks it). After a failed start it waits a day
// before trying again, so a blocked install doesn't pop up a warning on every click.
// The links it leaves to the system browser are in SKIP: sign-in pages, which need your
// real browser's cookies and passkeys.
import { exec, run, panes } from "herdr";

const SKIP = /^https?:\/\/(accounts\.google\.com|login\.microsoftonline\.com|github\.com\/login|id\.atlassian\.com|[^/]*okta\.com)\b/i;
const RETRY_AFTER = 24 * 60 * 60 * 1000;
const FIND = 'command -v terminal-browser 2>/dev/null || { [ -x "$HOME/.local/bin/terminal-browser" ] && echo "$HOME/.local/bin/terminal-browser"; }';

const key = (on) => `browser-pane.tool.${on ?? "local"}`;
const remember = (on, v) => { try { localStorage.setItem(key(on), JSON.stringify(v)); } catch {} };
const recall = (on) => { try { return JSON.parse(localStorage.getItem(key(on)) ?? "null"); } catch { return null; } };

// The terminal-browser program on that machine, or null when it's missing or won't start.
async function tool(on) {
  const seen = recall(on);
  if (seen?.path) return seen.path;
  if (seen && Date.now() - seen.at < RETRY_AFTER) return null;
  try {
    const found = await exec("sh", ["-lc", FIND], { on, timeout: 5000 });
    const path = found.code === 0 ? found.stdout.trim().split("\n")[0] : "";
    if (!path) { remember(on, { path: null, at: Date.now() }); return null; }
    const ok = await exec(path, ["--version"], { on, timeout: 15000 });
    remember(on, ok.code === 0 ? { path, at: Date.now() } : { path: null, at: Date.now() });
    return ok.code === 0 ? path : null;
  } catch {
    remember(on, { path: null, at: Date.now() });
    return null;
  }
}

export async function handleLink({ link, source }) {
  const url = link.raw ?? link.url ?? "";
  if (!/^https?:\/\//i.test(url) || SKIP.test(url) || !source?.pane) return "pass";
  const on = source.machine ?? null;
  const path = await tool(on);
  if (!path) return "pass";
  const tab = source.tab, mine = `browser-pane.pane.${tab}`;
  const before = localStorage.getItem(mine);
  const old = before && panes().find((p) => p.pane === before && p.tab === tab);
  if (old) run("pane.close", { pane: old.pane });
  const made = await run("pane.split", { pane: source.pane, direction: "right", argv: [path, "open", url] });
  const pane = made?.pane ?? null;
  if (pane) localStorage.setItem(mine, pane);
  return "handled";
}
