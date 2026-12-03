// Browser: terminal-browser (https://terminal-browser.com) inside Herdr, in Pixel HQ's style.
//
// - Status row (props {part: "status"}): a pixel globe and WEB with how many browsers are open. Click
//   it to open a browser beside the focused pane. This copy also starts the terminal-browser ⇄ Herdr
//   bridge (bridge.mjs) and keeps every open browser's tabs, titles and URLs in shared state for the
//   pane headers (company-pane draws the browser toolbar from it).
// - Commands (palette, keys): pixel-browser.open, .point (pick an element and send it to your
//   agent), .record (start/stop recording the page for your agent).
//
// Links: link.js opens Cmd-clicked web links in a browser pane (see mod.json link_handlers).

import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { exec, hc, panes, focused, run, theme, props, shared, setShared, nextCommand, checking, appHome } from "herdr";
import { tool, bridge, opener, isBrowser, STATE } from "./shared.js";

const MONO = "JetBrains Mono";
const C = { chrome: "#181825", raised: "#313244", line: "#45475a", text: "#cdd6f4", dim: "#a6adc8", faint: "#6c7086", sky: "#89dceb", blue: "#89b4fa" };

// A 9×9 pixel globe.
export const globe = (s, c, land = "#a6e3a1") => div().relative().w(9 * s).h(9 * s).flex_none().children([
  [3, 0, 3, 1, c], [1, 1, 7, 1, c], [0, 2, 9, 5, c], [1, 7, 7, 1, c], [3, 8, 3, 1, c],
  [2, 2, 2, 2, land], [5, 4, 3, 2, land], [3, 6, 2, 1, land],
].map(([x, y, w, h, col]) => div().absolute().left(x * s).top(y * s).w(w * s).h(h * s).bg(col)));

export async function openBrowser(url = "https://www.google.com") {
  const path = await tool();
  if (!path) return false;
  await bridge();
  const f = focused();
  run("pane.split", { direction: "right", ...(f?.pane ? { pane: f.pane } : {}), argv: opener(path, ["open", url]) });
  return true;
}

// Keys into the browser pane the person is looking at (or the most recent one).
async function keysToBrowser(keys) {
  const f = focused();
  const all = panes().filter((p) => p.terminal && isBrowser(p));
  const target = all.find((p) => p.pane === f?.pane) ?? all.find((p) => p.tab === f?.tab) ?? all[0];
  if (!target) return false;
  run("pane.focus", { pane: target.pane });
  await hc(["keys", target.terminal, ...keys]);
  return true;
}

export default class Browser extends View {
  init(_p, cx) {
    this.part = props()?.part ?? "status";
    if (checking()) return;
    cx.spawn(async (cx) => { this.path = await tool(); if (this.path) await bridge(); cx.notify(); });
    // Every 3 s while a browser pane is open: its tabs, titles and URLs, for the pane toolbars.
    cx.timer.every(3000, (cx) => {
      if (!this.path || !panes().some(isBrowser)) { if (shared(STATE)?.browsers?.length) setShared(STATE, { at: Date.now(), browsers: [] }); return; }
      cx.spawn(async (cx) => { await this.poll(); cx.notify(); });
    });
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        if (c === "open") await openBrowser();
        else if (c === "point") await keysToBrowser(["ctrl+g"]);
        else if (c === "record") await keysToBrowser(["ctrl+shift+r"]);
        cx.notify();
      }
    });
  }

  async poll() {
    try {
      const r = await exec("node", [`${appHome()}/mods/pixel-browser/bridge.mjs`, "--browsers", this.path], { timeout: 15000 });
      if (r.code === 0) setShared(STATE, { at: Date.now(), browsers: JSON.parse(r.stdout) });
    } catch {}
  }

  render() {
    const t = theme();
    const n = panes().filter(isBrowser).length;
    const ok = this.path !== null && this.path !== undefined;
    return h_flex().id("web-status").size_full().px(8).gap(6).items_center().cursor_pointer()
      .bg(t.chrome).border_l_1().border_color(C.raised).hover((s) => s.bg(t.hover))
      .tooltip(ok ? `${n} browser${n === 1 ? "" : "s"} open · click to open one beside this pane · links you Cmd-click open here too`
        : "terminal-browser isn't installed: brew install terminal-browser")
      .on_click((_e, cx) => cx.spawn(async () => { await openBrowser(); }))
      .child(globe(2, ok ? C.blue : C.line, ok ? "#a6e3a1" : C.faint))
      .child(div().font_family(MONO).font_bold().text_size(10).text_color(ok ? C.sky : C.faint).child("WEB"))
      .when(n > 0, (el) => el.child(div().font_family(MONO).font_bold().text_size(10).text_color(C.text).child(String(n))));
  }
}
