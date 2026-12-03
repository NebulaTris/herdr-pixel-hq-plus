// What the Browser mod's parts share: where terminal-browser is, the bridge, and which panes are browsers.
import { exec, appHome, home } from "herdr";

export const SOCKET = () => `${home()}/.local/state/pixel-browser/terminal.sock`;
export const STATE = "pixel-browser.state"; // shared: { at, browsers: [{key, terminal, tty, tabs: [{id, title, url, active}]}] }
const FIND = 'command -v terminal-browser 2>/dev/null || for p in /opt/homebrew/bin/terminal-browser "$HOME/.local/bin/terminal-browser" /usr/local/bin/terminal-browser; do [ -x "$p" ] && { echo "$p"; break; }; done';

let found;
// The terminal-browser program, or null when it isn't installed.
export async function tool() {
  if (found !== undefined) return found;
  try {
    const r = await exec("sh", ["-lc", FIND], { timeout: 8000 });
    found = r.code === 0 && r.stdout.trim() ? r.stdout.trim().split("\n")[0] : null;
  } catch { found = null; }
  return found;
}

// Starts the terminal-browser ⇄ Herdr App bridge unless one is already answering.
export async function bridge() {
  const js = `${appHome()}/mods/pixel-browser/bridge.mjs`;
  const line = `node "${js}" --ping 2>/dev/null || (nohup node "${js}" </dev/null >/dev/null 2>&1 &)`;
  try { await exec("sh", ["-lc", line], { timeout: 10000 }); } catch {}
}

// A shell line that opens terminal-browser with the bridge, for a pane's argv.
export function opener(path, args) {
  const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
  return ["/bin/sh", "-lc", `export TERMINAL_BROWSER_TERMINAL_SOCKET=${q(SOCKET())}; exec ${[path, ...args].map(q).join(" ")}`];
}

// Is this pane showing terminal-browser?
export const isBrowser = (p) => p?.program?.key === "terminal-browser"
  || /(^|\/)terminal-browser\b/.test(String(p?.title ?? "")) || /terminal-browser/i.test(String(p?.program?.name ?? ""));

export const browserFor = (state, terminal) => (state?.browsers ?? []).find((b) => b.terminal === terminal) ?? null;
export const activeTab = (b) => b?.tabs?.find((t) => t.active) ?? b?.tabs?.[0] ?? null;
