// Pixel Usage: a small Pixel HQ sidebar section with what Claude Code and Codex used today, the
// last 7 days and the last hour, in tokens and dollars (Codex's dollars are an estimate, "≈").
// It runs the Agent Usage collector (mods/agent-usage/collect.mjs, ~1.5 s) at start and every
// 5 minutes while Herdr is in front, and reads nothing else. A click opens the Agent Usage dialog.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, appHome, theme, run, checking, window as app } from "herdr";

const MONO = "JetBrains Mono";
const EVERY = 5 * 60_000;
const AGENTS = [
  { key: "claude", name: "CLAUDE", logo: "mods/company-spaces/logos/claude.png", color: "#fab387" },
  { key: "codex", name: "CODEX", logo: "mods/company-spaces/logos/codex.png", color: "#89b4fa" },
];
const pix = (c, w, h) => [div().absolute().left(2).top(0).w(w - 4).h(h).bg(c), div().absolute().left(0).top(2).w(w).h(h - 4).bg(c)];
const fmt = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e8 ? 0 : 1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(Math.round(n)));
const usd = (n) => (n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(n >= 10 ? 1 : 2)}`);
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function sum(doc, now = new Date()) {
  const today = ymd(now), hour = now.getHours();
  const week = new Set(Array.from({ length: 7 }, (_, k) => ymd(new Date(now.getTime() - k * 86400000))));
  const out = {};
  for (const a of AGENTS) out[a.key] = { day: 0, dayCost: 0, week: 0, weekCost: 0, hour: 0, est: false, days: {} };
  for (const r of doc?.rows ?? []) {
    const o = out[r.agent]; if (!o || !week.has(r.d)) continue;
    const tok = (r.in ?? 0) + (r.out ?? 0) + (r.cr ?? 0) + (r.cw ?? 0), cost = r.cost ?? 0;
    o.week += tok; o.weekCost += cost; o.days[r.d] = (o.days[r.d] ?? 0) + tok;
    if (r.est) o.est = true;
    if (r.d === today) { o.day += tok; o.dayCost += cost; if (r.h === hour) o.hour += tok; }
  }
  return out;
}

export default class PixelUsage extends View {
  init(_props, cx) {
    this.data = null; this.busy = false; this.error = null; this.at = 0;
    if (checking()) return;
    this.refresh(cx);
    cx.timer.every(60_000, (cx) => { if (Date.now() - this.at >= EVERY && app()?.active !== false) this.refresh(cx); });
  }

  refresh(cx) {
    if (this.busy) return;
    this.busy = true; cx.notify();
    cx.spawn(async (cx) => {
      try {
        const r = await exec("node", [`${appHome()}/mods/agent-usage/collect.mjs`], { timeout: 60_000 });
        if (r.code === 0) { this.data = sum(JSON.parse(r.stdout)); this.error = null; }
        else this.error = "collector failed";
      } catch (e) { this.error = /ENOENT|not found/i.test(String(e)) ? "needs node" : "collector failed"; }
      this.busy = false; this.at = Date.now(); cx.notify();
    });
  }

  row(a, d, t) {
    const vals = Object.values(d.days), most = Math.max(1, ...vals);
    const W = 64, fill = Math.max(2, Math.round((d.day / most) * W));
    return h_flex().id(`usage-${a.key}`).h(20).gap(7).items_center().font_family(MONO)
      .tooltip(`${a.name.toLowerCase()}: today ${fmt(d.day)} tokens (${d.est ? "≈" : ""}${usd(d.dayCost)}) · 7 days ${fmt(d.week)} (${d.est ? "≈" : ""}${usd(d.weekCost)}) · last hour ${fmt(d.hour)}`)
      .child(image(a.logo).size(14).flex_none().rounded(3))
      .child(div().w(46).flex_none().text_size(9.5).font_bold().text_color(t.dim).child(a.name))
      .child(div().relative().w(W).h(8).flex_none().children(pix("#313244", W, 8)).child(div().absolute().left(0).top(0).h(8).w(fill).children(pix(a.color, fill, 8))))
      .child(div().flex_1().min_w(0).text_size(10.5).font_bold().text_color(t.foreground).truncate().child(fmt(d.day)))
      .child(div().flex_none().text_size(10).text_color(d.hour > 0 ? "#a6e3a1" : t.muted).child(d.dayCost > 0 ? `${d.est ? "≈" : ""}${usd(d.dayCost)}` : d.day > 0 ? "no price" : "—"));
  }

  render() {
    const t = theme(), d = this.data;
    const head = h_flex().h(18).items_center().justify_between()
      .child(div().font_family(MONO).font_bold().text_size(10).text_color(t.dim).child("USAGE · TODAY"))
      .child(h_flex().gap(6).items_center()
        .when(Boolean(this.error), (el) => el.child(div().font_family(MONO).text_size(9).text_color("#f38ba8").child(this.error)))
        .child(div().id("usage-refresh").size(16).flex().items_center().justify_center().cursor_pointer().hover((s) => s.bg(t.hover)).tooltip("Refresh")
          .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
          .on_click((_e, cx) => { cx.stop_propagation(); this.refresh(cx); })
          .child(this.busy ? svg("mods/workspace-chrome/spinner.svg").size(10).text_color(t.dim).spin(900)
            : div().font_family(MONO).text_size(11).text_color(t.muted).child("↻"))));
    return v_flex().id("pixel-usage").size_full().px(16).py(6).gap(3).bg(t.chrome).cursor_pointer()
      .hover((s) => s.bg(t.hover)).tooltip("Open Agent Usage (cmd-shift-u)")
      .on_click(() => run("mod.open", { name: "agent-usage" }))
      .child(head)
      .children(d ? AGENTS.map((a) => this.row(a, d[a.key], t))
        : [div().font_family(MONO).text_size(10).text_color(t.muted).child(this.busy ? "reading usage…" : "no reading yet")]);
  }
}
