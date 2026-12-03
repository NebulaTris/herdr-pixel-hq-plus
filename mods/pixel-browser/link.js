// Cmd-click (Ctrl-click) a web link in a terminal: it opens in terminal-browser, a real browser drawn
// inside a Herdr pane, instead of your system browser. A dev server an agent started, a PR, a preview
// deploy, docs: you never leave the terminal.
//
// If this tab already has a browser, the link opens as a new tab in it; otherwise a browser opens
// in a split to the right of the pane you clicked. Sign-in pages (they need your real browser's
// cookies and passkeys) and machines without terminal-browser fall back to the system browser.
import { exec, run, shared } from "herdr";
import { tool, bridge, opener, STATE, SOCKET } from "./shared.js";

const SKIP = /^https?:\/\/(accounts\.google\.com|login\.microsoftonline\.com|github\.com\/login|id\.atlassian\.com|[^/]*okta\.com|appleid\.apple\.com)\b/i;

export async function handleLink({ link, source }) {
  const url = link.raw ?? link.url ?? "";
  if (!/^https?:\/\//i.test(url) || SKIP.test(url) || !source?.pane || source.machine) return "pass";
  const path = await tool();
  if (!path) return "pass";
  await bridge();
  // A browser already in this tab? Open the link as one of its tabs.
  const here = (shared(STATE)?.browsers ?? []).find((b) => b.herdrTab === source.tab);
  if (here) {
    const r = await exec("sh", ["-lc", `TERMINAL_BROWSER_TERMINAL_SOCKET='${SOCKET()}' '${path}' new-tab --browser '${here.key}' '${url.replace(/'/g, "'\\''")}'`], { timeout: 15000 }).catch(() => null);
    if (r?.code === 0) { run("pane.focus", { terminal: here.terminal }); return "handled"; }
  }
  await run("pane.split", { pane: source.pane, direction: "right", argv: opener(path, ["open", url]) });
  return "handled";
}
