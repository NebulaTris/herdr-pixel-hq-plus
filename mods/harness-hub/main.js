// Harness HQ: every coding-agent harness Herdr knows, as Pixel HQ pets, in one place.
//
// - Dialog (mod.open harness-hub, ⌘⇧H, or a click on the status pill): one card per harness with its
//   pet (alive when it runs), who makes it, whether it's installed on the machine of the space you're
//   in, and how many of it are on the floor now (typing, needing you, on break). Start one in a new
//   tab or a split, jump to it, copy its install command or open its docs. Filter: all, installed,
//   on the floor, or type a name.
// - Status row (props {part: "status"}): a pill with how many harnesses are on the floor and installed.
//
// It runs nothing but what you click: Herdr's own launcher (tab.new / pane.split with the harness's
// `run`), `open` for docs, and the clipboard for install commands. Installed means Herdr's
// knownAgents() found it, asked of the shell agents start in.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex, InputState, Input } from "gpui-base";
import { agents, knownAgents, focused, spaces, theme, run, props, closeOverlay, openOverlay, exec, checking, shared, setShared, nextCommand, window, appHome } from "herdr";
import { ROSTER, duckMood, duckWidth, mood, speciesOf } from "./duck.js";
import { HARNESSES } from "./harnesses.js";

const MONO = "JetBrains Mono";
const C = { canvas: "#11111b", chrome: "#181825", bg: "#1e1e2e", surface: "#262637", raised: "#313244", line: "#45475a",
  text: "#cdd6f4", dim: "#a6adc8", faint: "#6c7086", work: "#89b4fa", needs: "#f38ba8", done: "#a6e3a1", warn: "#f9e2af", mauve: "#cba6f7" };
const KNOWN = "harness-hub.known"; // shared: { at, machine, list: [{key, name, icon, tint, run, installed}] }
const RANK = { blocked: 4, working: 3, done: 2, idle: 1 };

// ── Pixel helpers (DESIGN.md §5) ──
const notch = (c, [l, r, t, b]) => [
  div().absolute().left(l + 2).right(r + 2).top(t).bottom(b).bg(c),
  div().absolute().left(l).right(r).top(t + 2).bottom(b + 2).bg(c),
];
const box = (frame, fill, shadow) => [...notch(shadow, [2, 0, 2, 0]), ...notch(frame, [0, 2, 0, 2]), ...notch(fill, [2, 4, 2, 4])];
// Lamps: 8 px notched (DESIGN.md §7); smaller ones are plain squares, a notch would make them a "+".
const lamp = (c, s = 8) => (s >= 8 ? div().relative().size(s).flex_none().children(notch(c, [0, 0, 0, 0])) : div().size(s).flex_none().bg(c));
const mono = (size, color, bold = false) => { const d = div().font_family(MONO).text_size(size).text_color(color); return bold ? d.font_bold() : d; };

// A 7×7 "crew" glyph for the pill: three heads.
const crew = (s, c) => div().relative().w(9 * s).h(7 * s).flex_none().children([
  [0, 1, 2, 2], [0, 4, 3, 3], [6, 1, 2, 2], [5, 4, 3, 3], [3, 0, 3, 3], [2, 3, 5, 4],
].map(([x, y, w, h], i) => div().absolute().left(x * s).top(y * s).w(w * s).h(h * s).bg(i >= 4 ? c : C.dim)));

function machineOfFocus() {
  const f = focused();
  return spaces().find((s) => s.id === f?.space)?.machine ?? null;
}

// The roster joined with Herdr's agent table, the live floor and the docs.
function roster(known, query, filter) {
  const byKey = new Map((known ?? []).map((k) => [k.key, k]));
  const floor = new Map();
  for (const a of agents()) {
    const sp = speciesOf(a.program?.key ?? a.app ?? a.program?.name);
    const f = floor.get(sp) ?? { n: 0, working: 0, blocked: 0, done: 0, idle: 0, top: null, list: [] };
    f.n++; f[a.status] = (f[a.status] ?? 0) + 1; f.list.push(a);
    if (!f.top || (RANK[a.status] ?? 0) > (RANK[f.top.status] ?? 0)) f.top = a;
    floor.set(sp, f);
  }
  const q = (query ?? "").trim().toLowerCase();
  const rows = ROSTER.map((r, i) => {
    const meta = HARNESSES[r.species] ?? {};
    const k = byKey.get(meta.program) ?? byKey.get(r.key) ?? null;
    return { ...r, ...meta, order: i, known: k, installed: Boolean(k?.installed), launchable: Boolean(k?.run?.length), floor: floor.get(r.species) ?? null };
  }).filter((h) => {
    if (filter === "installed" && !h.installed) return false;
    if (filter === "live" && !h.floor) return false;
    if (q && !`${h.name} ${h.role} ${h.maker ?? ""} ${h.key} ${h.program ?? ""}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const weight = (h) => (h.floor?.blocked ? 40 : 0) + (h.floor?.working ? 30 : 0) + (h.floor ? 20 : 0) + (h.installed ? 10 : 0);
  rows.sort((a, b) => weight(b) - weight(a) || a.order - b.order);
  return rows;
}

export default class HarnessHub extends View {
  init(_p, cx) {
    this.part = props()?.part ?? "dialog";
    if (this.part !== "status") {
      this.filter = "all";
      this.query = "";
      this.input = InputState.new({ placeholder: "Find a harness: name, maker, role…" });
      this.input.on("change", (_e, cx) => { this.query = this.input.value(); cx.notify(); });
      this.handle = cx.focus_handle();
    }
    if (checking()) return;
    if (this.part === "status") {
      this.check(cx);
      cx.timer.every(120_000, (cx) => this.check(cx));
      cx.spawn(async (cx) => { for (;;) { const c = await nextCommand(); if (c === "open") this.openDialog(); cx.notify(); } });
      return;
    }
    this.input.focus();
    this.check(cx);
    // MORE lists only the companion mods that are installed here.
    this.more = new Set();
    cx.spawn(async (cx) => {
      const r = await exec("/bin/sh", ["-c", `cd "${appHome()}/mods" 2>/dev/null && ls -d sessions agent-threads agent-usage automations 2>/dev/null`]).catch(() => ({ stdout: "" }));
      this.more = new Set(r.stdout.split("\n").map((x) => x.trim()).filter(Boolean));
      cx.notify();
    });
  }

  // Ask Herdr which agents are installed (on the focused space's machine). Shared, so the pill and
  // the dialog agree and the dialog opens with last answer at once.
  check(cx) {
    const machine = machineOfFocus();
    cx.spawn(async (cx) => {
      try {
        const list = await knownAgents({ on: machine });
        setShared(KNOWN, { at: Date.now(), machine, list: list.map((a) => ({ key: a.key, name: a.name, icon: a.icon, tint: a.tint, tile: a.tile, color: a.color, run: a.run, installed: a.installed })) });
        this.error = null;
      } catch (e) {
        this.error = String(e?.message ?? e);
      }
      cx.notify();
    });
  }

  openDialog() { openOverlay({ mod: "harness-hub", kind: "dialog", frame: "none", width: 1072, height: 720 }); }
  close() { if (props()?.overlay) closeOverlay(props().overlay); else run("overlay.close"); }

  render() { return this.part === "status" ? this.renderStatus() : this.renderDialog(); }

  // ── Status row pill ──
  renderStatus() {
    const t = theme();
    const known = shared(KNOWN)?.list ?? [];
    const installed = known.filter((k) => k.installed).length;
    const list = agents();
    const busy = list.filter((a) => a.status === "working").length;
    const needs = list.filter((a) => a.status === "blocked").length;
    const tint = needs ? C.needs : busy ? C.work : C.mauve;
    const pill = h_flex().id("hq-status").size_full().px(8).gap(6).items_center().cursor_pointer()
      .bg(t.chrome).border_l_1().border_color(C.raised).hover((s) => s.bg(t.hover))
      .tooltip(`${list.length} on the floor · ${busy} typing · ${needs} need you · ${installed} of ${ROSTER.length} harnesses installed. Click for Harness HQ (⌘⇧H).`)
      .on_click(() => this.openDialog())
      .child(crew(2, tint))
      .child(mono(10, tint, true).child("HQ"))
      .child(mono(10, list.length ? C.text : C.faint, true).truncate().child(`${list.length}/${installed}`));
    return needs ? pill.child(lamp(C.needs, 6).loop("opacity", { from: 0.35, to: 1, period: 700, easing: "ease-in-out" })) : pill;
  }

  // ── Dialog ──
  btn(id, label, { tip, primary, onClick, color } = {}) {
    const fill = primary ? (color ?? C.work) : C.raised;
    const frame = primary ? (color ?? C.work) : C.line;
    let el = h_flex().id(id).relative().h(22).px(8).flex_none().items_center().justify_center().cursor_pointer()
      .children(box(frame, fill, C.canvas)).hover((s) => s.opacity(0.85))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); onClick?.(cx); })
      .child(mono(9, primary ? C.canvas : C.text, true).relative().child(label));
    return tip ? el.tooltip(tip) : el;
  }

  chip(id, label, on, onClick) {
    return h_flex().id(id).relative().h(22).px(9).flex_none().items_center().cursor_pointer()
      .children(box(on ? C.mauve : C.line, on ? "#2f2a3d" : C.chrome, C.canvas))
      .on_click((_e, cx) => onClick(cx))
      .child(mono(9.5, on ? C.mauve : C.dim, true).relative().child(label));
  }

  logo(h) {
    const k = h.known;
    if (!k?.icon) return null;
    return k.tint ? svg(k.icon).size(12).flex_none().text_color(C.text) : image(k.icon).size(12).flex_none();
  }

  launch(h, place) {
    const k = h.known;
    if (!k?.run?.length) return;
    const f = focused();
    if (place === "split") run("pane.split", { direction: "right", argv: k.run });
    else run("tab.new", { name: h.name, space: f?.space, argv: k.run });
    this.close();
  }

  jump(h) {
    const a = h.floor?.top;
    if (!a) return;
    run("agent.focus", { terminal: a.address });
    this.close();
  }

  docs(h) {
    if (!h.docs) return;
    const mac = window()?.platform === "macos";
    exec(mac ? "open" : "xdg-open", [h.docs]).catch(() => {});
  }

  card(h, i) {
    const f = h.floor;
    const status = f?.blocked ? "blocked" : f?.working ? "working" : f?.done ? "done" : f ? "idle" : null;
    const alive = h.installed || Boolean(f);
    const frame = status === "blocked" ? C.needs : status === "working" ? C.work : status === "done" ? C.done : h.installed ? C.line : C.surface;
    const PET = 62;
    const pet = div().relative().w(duckWidth(PET)).h(PET).flex_none().overflow_hidden()
      .opacity(alive ? 1 : 0.38)
      .child(duckMood(status ? mood(status) : "content", PET, { species: h.species, still: !alive }));

    const state = f
      ? [f.blocked ? [C.needs, `${f.blocked} NEED${f.blocked > 1 ? "" : "S"} YOU`] : null,
        f.working ? [C.work, `${f.working} TYPING`] : null,
        f.done ? [C.done, `${f.done} SHIPPED`] : null,
        f.idle ? [C.faint, `${f.idle} ON BREAK`] : null].filter(Boolean)
      : [h.installed ? [C.done, "READY"] : h.known?.run ? [C.faint, "NOT INSTALLED"] : [C.faint, "NO CLI HERE"]];
    const stateRow = h_flex().gap(8).items_center().flex_wrap().children(state.map(([c, t], j) => {
      const l = lamp(c, 6);
      return h_flex().gap(4).items_center()
        .child(j === 0 && status === "blocked" ? l.loop("opacity", { from: 0.35, to: 1, period: 700, easing: "ease-in-out" }) : l)
        .child(mono(9, c, true).child(t));
    }));

    const cmd = h.known?.run?.join(" ");
    const buttons = [];
    if (f?.top) buttons.push(this.btn(`jump-${h.species}`, "JUMP", { primary: true, color: status === "blocked" ? C.needs : C.work, tip: `Go to ${f.top.tab_name || f.top.title || h.name}`, onClick: () => this.jump(h) }));
    if (h.installed && h.launchable) {
      buttons.push(this.btn(`tab-${h.species}`, "NEW TAB", { primary: !f?.top, tip: `Start ${h.name} in a new tab: ${cmd}`, onClick: () => this.launch(h, "tab") }));
      buttons.push(this.btn(`split-${h.species}`, "SPLIT", { tip: `Start ${h.name} beside the focused pane`, onClick: () => this.launch(h, "split") }));
    } else if (h.install) {
      buttons.push(this.btn(`inst-${h.species}`, this.copied === h.species ? "COPIED ✓" : "COPY INSTALL", {
        tip: `Copies: ${h.install}  (paste it in a terminal; nothing runs from here)`,
        onClick: (cx) => { cx.write_to_clipboard(h.install); this.copied = h.species; cx.notify(); },
      }));
    }
    if (h.docs) buttons.push(this.btn(`docs-${h.species}`, "DOCS", { tip: h.docs, onClick: () => this.docs(h) }));

    return v_flex().id(`hq-${h.species}`).relative().w(246).h(158).flex_none()
      .children(box(frame, alive ? C.surface : C.chrome, C.canvas))
      .child(v_flex().relative().size_full().px(10).py(8).gap(6)
        .child(h_flex().gap(8).items_start()
          .child(pet.id(`pet-${h.species}`).when(Boolean(f?.top), (el) => el.cursor_pointer()).on_click(() => this.jump(h)))
          .child(v_flex().flex_1().min_w(0).gap(3).pt(2)
            .child(h_flex().gap(5).items_center().min_w(0)
              .when(Boolean(this.logo(h)), (el) => el.child(this.logo(h)))
              .child(mono(11.5, alive ? C.text : C.dim, true).truncate().child(h.name)))
            .child(mono(9, C.dim).truncate().child(h.role))
            .child(mono(9, C.faint).truncate().child(h.maker ?? ""))))
        .child(stateRow)
        .child(mono(9, C.faint).truncate().child(cmd ? `$ ${cmd}` : "· not in Herdr's agent table ·"))
        .child(div().flex_1())
        .child(h_flex().gap(5).children(buttons)));
  }

  renderDialog() {
    const known = shared(KNOWN);
    const rows = roster(known?.list, this.query, this.filter);
    const all = roster(known?.list, "", "all");
    const installed = all.filter((h) => h.installed).length;
    const live = agents();
    const typing = live.filter((a) => a.status === "working").length;
    const needs = live.filter((a) => a.status === "blocked").length;
    const COLS = 4;
    const grid = [];
    for (let i = 0; i < rows.length; i += COLS) grid.push(h_flex().gap(12).children(rows.slice(i, i + COLS).map((h, j) => this.card(h, i + j))));

    const stat = (c, label) => h_flex().gap(5).items_center().child(lamp(c, 6)).child(mono(9.5, c, true).child(label));

    return v_flex().id("hq-dialog").relative().size_full().children(box(C.line, C.bg, C.canvas))
      .track_focus(this.handle)
      .on_key_down((e, cx) => { if (e.key === "escape") { this.close(); cx.stop_propagation(); } })
      .child(v_flex().relative().size_full().px(18).py(14).gap(12)
        // Header: the title, today's floor, close.
        .child(h_flex().gap(12).items_center()
          .child(div().relative().w(duckWidth(34) * 2 - 20).h(34).flex_none()
            .child(div().absolute().left(0).top(0).child(duckMood(typing ? "stab" : "content", 34, { species: "crab" })))
            .child(div().absolute().left(duckWidth(34) - 26).top(0).child(duckMood(needs ? "angry" : "happy", 34, { species: "kiro" }))))
          .child(v_flex().flex_1().gap(2)
            .child(h_flex().gap(8).items_center()
              .child(mono(14, C.text, true).child("HARNESS HQ"))
              .child(h_flex().relative().h(16).px(5).items_center().children(notch(C.mauve, [0, 0, 0, 0])).child(mono(9, C.canvas, true).relative().child(`${ROSTER.length} ON STAFF`))))
            .child(mono(10, C.dim).child("Every coding-agent harness Herdr knows, at its desk. Start one, jump to one, or hire one.")))
          .child(h_flex().gap(12).items_center()
            .child(stat(C.work, `${typing} TYPING`))
            .child(stat(C.needs, `${needs} NEED YOU`))
            .child(stat(C.done, `${installed} INSTALLED`)))
          .child(div().id("hq-close").size(24).flex().items_center().justify_center().cursor_pointer().hover((s) => s.bg(C.raised))
            .on_click(() => this.close()).child(mono(12, C.faint).child("✕"))))
        // Filters and search.
        .child(h_flex().gap(6).items_center()
          .child(this.chip("f-all", `ALL ${all.length}`, this.filter === "all", (cx) => { this.filter = "all"; cx.notify(); }))
          .child(this.chip("f-installed", `INSTALLED ${installed}`, this.filter === "installed", (cx) => { this.filter = "installed"; cx.notify(); }))
          .child(this.chip("f-live", `ON THE FLOOR ${live.length}`, this.filter === "live", (cx) => { this.filter = "live"; cx.notify(); }))
          .child(div().w(10))
          .child(h_flex().relative().flex_1().h(26).px(8).gap(6).items_center().children(box(C.line, C.chrome, C.canvas))
            .child(mono(10, C.faint, true).relative().child("⌕"))
            .child(Input.new(this.input).flex_1().h(22).text_size(11).text_color(C.text)))
          .child(this.btn("hq-recheck", "RECHECK", { tip: "Ask the shell again which harnesses are installed", onClick: (cx) => this.check(cx) })))
        .when(Boolean(this.error), (el) => el.child(mono(10, C.needs).child(`Couldn't check what's installed: ${this.error}`)))
        // The floor.
        .child(v_flex().id("hq-grid").flex_1().min_h(0).overflow_y_scrollbar().gap(12).pr(4)
          .when(!rows.length, (el) => el.child(v_flex().p(20).gap(6)
            .child(mono(12, C.text, true).child("NOBODY BY THAT NAME"))
            .child(mono(10, C.dim).child("Try a maker (Google, Anthropic…) or a role (reviewer, architect…)."))))
          .children(grid))
        // Everything else about your agents, one click away.
        .child(h_flex().gap(6).items_center()
          .when(Boolean(this.more?.size), (el) => el.child(mono(9, C.faint, true).child("MORE")))
          .when(this.more?.has("sessions"), (el) => el.child(this.btn("hq-sessions", "PAST SESSIONS", { tip: "Search and resume Claude Code, Codex, Pi and oh-my-pi sessions (ctrl-b h)", onClick: () => { this.close(); run("mod.open", { name: "sessions" }); } })))
          .when(this.more?.has("agent-threads"), (el) => el.child(this.btn("hq-threads", "AGENT THREADS", { tip: "Search, preview and resume conversations from every harness: Claude, Codex, Antigravity, Kiro, Cursor, Hermes, OpenCode… (⌘⇧K)", onClick: () => { this.close(); run("mod.open", { name: "agent-threads" }); } })))
          .when(this.more?.has("agent-usage"), (el) => el.child(this.btn("hq-usage", "USAGE", { tip: "Claude and Codex usage (⌘⇧U)", onClick: () => { this.close(); run("mod.open", { name: "agent-usage" }); } })))
          .when(this.more?.has("automations"), (el) => el.child(this.btn("hq-auto", "AUTOMATIONS", { tip: "Run an agent on a schedule or event", onClick: () => { this.close(); run("mod.open", { name: "automations" }); } })))
          .child(div().flex_1())
          .child(mono(9, C.faint).child("⌘⇧H opens this · ESC closes"))));
  }
}
