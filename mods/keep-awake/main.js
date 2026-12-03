// Stay Awake: an Amphetamine-style keep-awake for Herdr, in Pixel HQ's style.
//
// - Status row (props {part: "status"}): a mug pill; click it for the dialog. This copy owns the
//   work: it checks every 20 s, stops when the time is up, when agents finish ("while agents
//   work"), or on battery at 10 %, and it takes requests from agents.
// - Dialog (mod.open keep-awake, or a click on the pill): pick how long, lid closed, screen on.
//
// It runs macOS's own /usr/bin/caffeinate and nothing else (no admin rights, nothing installed):
//   -i no idle sleep · -s no system sleep, which on power includes closing the lid · -d screen on
//   -w <herdr-core pid> ends with Herdr's core · -t <secs> ends by itself.
// It only ever stops the caffeinate it started (its pid, checked with ps), never anyone else's.
//
// Agents: `herdr-app do keep-awake.agents` (or .h1 .h3 .h8 .forever .off), or write
// data/keep-awake.request.json: {"action":"on","mode":"agents","lid":true,"by":"codex"}.
// State: data/keep-awake.json (also shared as "keep-awake" for every copy).

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, agents, theme, run, notify, props, shared, setShared, nextCommand, checking, appHome, watchFolder, openOverlay } from "herdr";
import * as fs from "fs/promises";
import { MODES, GRACE_MS, caffeinateArgs, untilFor, parseBattery, parseAssertions, busyCount, decide, left, parseRequest } from "./core.js";

const MONO = "JetBrains Mono";
const KEY = "keep-awake", LIVE = "keep-awake.live";
const C = { canvas: "#11111b", chrome: "#181825", bg: "#1e1e2e", surface: "#262637", raised: "#313244", line: "#45475a",
  text: "#cdd6f4", dim: "#a6adc8", faint: "#6c7086", coffee: "#fab387", cream: "#f5e0dc", done: "#a6e3a1", needs: "#f38ba8" };
const dataDir = () => `${appHome()}/data`;
const statePath = () => `${dataDir()}/keep-awake.json`;
const requestPath = () => `${dataDir()}/keep-awake.request.json`;
const COMMANDS = ["agents", "h1", "h3", "h8", "forever"];

// ── Pixel helpers (DESIGN.md §4) ──
const notch = (c, [l, r, t, b]) => [
  div().absolute().left(l + 2).right(r + 2).top(t).bottom(b).bg(c),
  div().absolute().left(l).right(r).top(t + 2).bottom(b + 2).bg(c),
];
const box = (frame, fill, shadow) => [...notch(shadow, [2, 0, 2, 0]), ...notch(frame, [0, 2, 0, 2]), ...notch(fill, [2, 4, 2, 4])];
const px = (s, x, y, w, h, c) => div().absolute().left(x * s).top(y * s).w(w * s).h(h * s).bg(c);

// An 8×8 pixel mug; steam rises while awake.
function mug(s, on) {
  const body = on ? C.cream : C.faint, top = on ? C.coffee : C.line;
  const el = div().relative().w(8 * s).h(8 * s).flex_none().children([
    px(s, 1, 3, 5, 4, body), px(s, 2, 3, 3, 1, top), px(s, 6, 4, 2, 1, body), px(s, 7, 5, 1, 1, body), px(s, 6, 6, 2, 1, body),
    px(s, 0, 7, 7, 1, on ? C.dim : C.line),
  ]);
  if (!on) return el;
  return el.child(div().absolute().left(0).top(0).w(8 * s).h(3 * s)
    .loop("opacity", { from: 0.25, to: 1, period: 1400 })
    .children([px(s, 2, 1, 1, 1, C.dim), px(s, 3, 0, 1, 1, C.dim), px(s, 4, 1, 1, 1, C.dim), px(s, 5, 0, 1, 1, C.dim)]));
}

// ── caffeinate (local, its own pid only) ──
async function corePid() {
  for (const args of [["-f", "herdr-core --hc-launchd"], ["-x", "Herdr"]]) {
    try { const r = await exec("/usr/bin/pgrep", args, { timeout: 5000 }); const p = Number(r.stdout.trim().split("\n")[0]); if (p > 0) return p; } catch {}
  }
  return null;
}
export async function alive(pid) {
  if (!pid) return false;
  try { const r = await exec("/bin/ps", ["-p", String(pid), "-o", "command="], { timeout: 5000 }); return r.code === 0 && /^\/usr\/bin\/caffeinate\b/.test(r.stdout.trim()); }
  catch { return false; }
}
async function start(args) {
  // Detached: exec returns at once, caffeinate lives on (until -t, -w, or our kill).
  const r = await exec("/bin/sh", ["-c", `/usr/bin/caffeinate ${args.join(" ")} </dev/null >/dev/null 2>&1 & echo $!`], { timeout: 10_000 });
  const pid = Number(String(r.stdout).trim());
  return pid > 0 ? pid : null;
}
async function stop(pid) { if (await alive(pid)) await exec("/bin/kill", [String(pid)], { timeout: 5000 }); }

async function save(st) {
  setShared(KEY, st);
  try { await fs.mkdir(dataDir(), { recursive: true }); } catch {}
  await fs.writeFile(statePath(), JSON.stringify(st, null, 2) + "\n");
}
export async function turnOn({ mode, lid = true, display = false, by = "you" }) {
  const cur = shared(KEY);
  if (cur?.on && cur.pid) await stop(cur.pid);
  const watch = await corePid();
  const pid = await start(caffeinateArgs({ mode, lid, display, watch }));
  if (!(await alive(pid))) throw new Error("caffeinate did not start");
  const now = Date.now();
  const st = { on: true, mode, lid, display, pid, watch, started: now, until: untilFor(mode, now), by };
  await save(st);
  return st;
}
export async function turnOff(reason = "stopped", by = "you") {
  const cur = shared(KEY) ?? {};
  if (cur.pid) await stop(cur.pid);
  const st = { on: false, mode: cur.mode ?? "agents", lid: cur.lid ?? true, display: cur.display ?? false, ended: Date.now(), reason, by };
  await save(st);
  return st;
}
async function readLive(pid) {
  const live = { at: Date.now() };
  try { live.battery = parseBattery((await exec("/usr/bin/pmset", ["-g", "batt"], { timeout: 5000 })).stdout); } catch {}
  if (pid) {
    try { live.holds = parseAssertions((await exec("/usr/bin/pmset", ["-g", "assertions"], { timeout: 5000 })).stdout, pid); } catch {}
    live.alive = await alive(pid);
  }
  return live;
}
const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

export default class StayAwake extends View {
  init(_p, cx) {
    this.part = props()?.part ?? "dialog";
    const st = shared(KEY);
    this.pick = { mode: st?.mode ?? "agents", lid: st?.lid ?? true, display: st?.display ?? false };
    this.busy = false; this.error = null;
    if (checking()) return;
    if (this.part === "status") this.own(cx);
    else {
      this.refresh(cx);
      cx.timer.every(5000, (cx) => this.refresh(cx));
    }
  }

  // Dialog: refresh power and macOS's locks while open.
  refresh(cx) {
    cx.spawn(async (cx) => { this.live = await readLive(shared(KEY)?.on ? shared(KEY).pid : null); cx.notify(); });
  }

  // Status copy: load state, then watch the clock, the agents, the battery, and requests.
  own(cx) {
    cx.spawn(async (cx) => {
      try {
        const st = JSON.parse(await fs.readFile(statePath(), "utf8"));
        if (st?.on && !(await alive(st.pid))) setShared(KEY, { ...st, on: false, ended: Date.now(), reason: "caffeinate ended" });
        else setShared(KEY, st);
      } catch {}
      await this.tick(cx);
      cx.notify();
    });
    cx.timer.every(20_000, (cx) => cx.spawn(async (cx) => { await this.tick(cx); cx.notify(); }));
    cx.spawn(async (cx) => { for (;;) { await watchFolder(dataDir()); await this.takeRequest(cx); cx.notify(); } });
    cx.spawn(async (cx) => { for (;;) { const c = await nextCommand(); await this.command(c, cx); cx.notify(); } });
  }

  async command(c, cx) {
    if (c === "open" || c === "toggle-dialog") return this.openDialog();
    if (c === "off") return this.act(() => turnOff("stopped", "a command"), "Stay Awake off", cx);
    if (c === "toggle") return shared(KEY)?.on ? this.command("off", cx) : this.command(this.pick.mode, cx);
    if (COMMANDS.includes(c)) {
      const last = shared(KEY) ?? {};
      return this.act(() => turnOn({ mode: c, lid: last.lid ?? true, display: last.display ?? false, by: "a command" }), `Stay Awake on · ${MODES[c].label.toLowerCase()}`, cx);
    }
  }

  async takeRequest(cx) {
    let text; try { text = await fs.readFile(requestPath(), "utf8"); } catch { return; }
    if (!text.trim()) return;
    try { await fs.writeFile(requestPath(), ""); } catch {} // emptied, not deleted: mods may only write here
    const r = parseRequest(text);
    if (!r) return;
    if (r.action === "off") await this.act(() => turnOff("stopped", r.by), `Stay Awake off · ${r.by} asked`, cx);
    else await this.act(() => turnOn(r), `Stay Awake on · ${r.by} asked: ${MODES[r.mode].label.toLowerCase()}`, cx);
  }

  async act(fn, title, cx) {
    this.busy = true; this.error = null; cx?.notify();
    try {
      const st = await fn();
      this.live = await readLive(st.on ? st.pid : null);
      setShared(LIVE, { ...this.live, idleSince: null });
      if (st.on && st.lid && this.live.battery?.hasBattery && !this.live.battery.ac)
        notify({ title, body: "On battery: closing the lid will still sleep the Mac. Plug in first.", level: "warning" });
      else notify({ title, body: st.on ? "Your Mac stays awake. Agents keep running." : "Your Mac can sleep again.", level: "info" });
    } catch (e) {
      this.error = String(e?.message ?? e);
      notify({ title: "Stay Awake failed", body: this.error, level: "error" });
    }
    this.busy = false;
  }

  async tick(cx) {
    await this.takeRequest(cx);
    const st = shared(KEY);
    if (!st?.on) { if (shared(LIVE)?.alive) setShared(LIVE, {}); return; }
    const live = await readLive(st.pid);
    const busy = busyCount(agents());
    const prev = shared(LIVE)?.idleSince ?? null;
    const d = decide(st, { now: Date.now(), busy, battery: live.battery, alive: live.alive, idleSince: prev });
    setShared(LIVE, { ...live, busy, idleSince: d.idleSince });
    if (d.stop) {
      await turnOff(d.stop, "Stay Awake");
      notify({ title: "Stay Awake ended", body: `${d.stop[0].toUpperCase()}${d.stop.slice(1)}. Your Mac can sleep again.`, level: "info" });
    }
  }

  openDialog() { openOverlay({ mod: "keep-awake", kind: "dialog", frame: "none", width: 470, height: 486 }); }

  render() {
    return this.part === "status" ? this.renderStatus() : this.renderDialog();
  }

  // ── Status row pill ──
  renderStatus() {
    const t = theme(), st = shared(KEY), live = shared(LIVE) ?? {}, on = Boolean(st?.on);
    const value = !on ? "OFF" : st.until ? left(st, Date.now()) : st.mode === "agents" ? "AGENTS" : "ON";
    const tip = !on ? "Stay Awake is off. Click to keep the Mac awake while you're away."
      : `Awake · ${MODES[st.mode]?.label.toLowerCase()}${st.lid ? " · lid can close on power" : ""}${live.battery && !live.battery.ac && live.battery.hasBattery ? " · ON BATTERY" : ""}`;
    return h_flex().id("awake-status").size_full().px(8).gap(6).items_center().cursor_pointer()
      .bg(on ? "#231f25" : t.chrome).border_l_1().border_color(C.raised).hover((s) => s.bg(t.hover)).tooltip(tip)
      .on_click(() => this.openDialog())
      .child(mug(2, on))
      .child(div().font_family(MONO).font_bold().text_size(10).text_color(on ? C.coffee : C.faint).child("AWAKE"))
      .child(div().font_family(MONO).font_bold().text_size(10).text_color(on ? C.text : C.faint).truncate().child(value));
  }

  // ── Dialog ──
  btn(id, label, { tip, primary, danger, selected, onClick, w } = {}) {
    const fill = primary ? C.coffee : selected ? "#3b2f30" : C.raised;
    const frame = danger ? C.needs : primary || selected ? C.coffee : C.line;
    const fg = primary ? C.canvas : danger ? C.needs : selected ? C.coffee : C.text;
    let el = h_flex().id(id).relative().h(primary || danger ? 34 : 26).px(10).items_center().justify_center().cursor_pointer()
      .children(box(frame, fill, C.canvas)).hover((s) => s.opacity(0.85))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => { cx.stop_propagation(); onClick?.(cx); })
      .child(div().relative().font_family(MONO).font_bold().text_size(primary || danger ? 12 : 10).text_color(fg).child(label));
    if (tip) el = el.tooltip(tip);
    if (w) el = el.w(w); else el = el.flex_none();
    return el;
  }

  check(id, on, label, note, onClick) {
    return h_flex().id(id).gap(8).items_center().cursor_pointer().on_click((_e, cx) => onClick(cx))
      .child(div().relative().size(14).flex_none().children(box(on ? C.coffee : C.line, C.bg, C.canvas))
        .when(on, (el) => el.child(div().absolute().left(4).top(4).size(6).bg(C.coffee))))
      .child(div().font_family(MONO).font_bold().text_size(10.5).text_color(C.text).child(label))
      .child(div().font_family(MONO).text_size(9.5).text_color(C.faint).child(note));
  }

  label(text) { return div().font_family(MONO).font_bold().text_size(9).text_color(C.faint).child(text); }

  renderDialog() {
    const st = shared(KEY), on = Boolean(st?.on), owner = shared(LIVE) ?? {}, live = this.live ?? {};
    const bat = live.battery, holds = live.holds, now = Date.now(), p = this.pick;
    const choose = (k) => (cx) => { this.pick = { ...p, mode: k }; cx.notify(); };
    const doStart = (cx) => cx.spawn(async (cx) => { await this.act(() => turnOn({ ...this.pick, by: "you" }), `Stay Awake on · ${MODES[this.pick.mode].label.toLowerCase()}`, cx); cx.notify(); });
    const doStop = (cx) => cx.spawn(async (cx) => { await this.act(() => turnOff("stopped", "you"), "Stay Awake off", cx); cx.notify(); });

    // What's happening now.
    let headline, sub, foot;
    if (on) {
      headline = `AWAKE · ${MODES[st.mode]?.label}`;
      if (st.mode === "agents") {
        const n = owner.busy ?? busyCount(agents());
        sub = n > 0 ? `${n} agent${n > 1 ? "s" : ""} working · stops 3 min after the last one finishes`
          : owner.idleSince ? `No agent working · stopping in ${Math.max(1, Math.ceil((GRACE_MS - (now - owner.idleSince)) / 60_000))} min`
          : "Waiting for an agent to start working";
      } else sub = st.until ? `${left(st, now)} left · ends at ${hhmm(st.until)}` : "Until you stop it";
      foot = `Started ${hhmm(st.started)} by ${st.by} · caffeinate pid ${st.pid}`;
    } else {
      headline = "SLEEPS AS USUAL";
      sub = "Pick how long, then press Start before you leave.";
      foot = st?.ended ? `Last: ${st.reason ?? "stopped"} at ${hhmm(st.ended)}` : "Uses macOS's own caffeinate. No admin rights, nothing to install.";
    }

    const power = !bat ? null : !bat.hasBattery ? { c: C.done, t: "PLUGGED IN · NO BATTERY", n: "The lid setting doesn't apply." }
      : bat.ac ? { c: C.done, t: `ON POWER · ${bat.percent ?? "?"}%`, n: "You can close the lid; the Mac keeps running." }
      : { c: p.lid ? C.needs : C.dim, t: `ON BATTERY · ${bat.percent ?? "?"}%`, n: p.lid ? "macOS sleeps on lid close on battery. Plug in first." : "Stops by itself at 10%." };

    const tick = (okay, text) => h_flex().gap(4).items_center()
      .child(div().font_family(MONO).font_bold().text_size(10).text_color(okay ? C.done : C.faint).child(okay ? "✓" : "·"))
      .child(div().font_family(MONO).text_size(9.5).text_color(okay ? C.text : C.faint).child(text));

    const card = v_flex().relative().w_full().px(14).py(12).gap(4)
      .children(box(on ? C.coffee : C.line, on ? "#2a2433" : C.surface, C.canvas))
      .child(h_flex().relative().gap(10).items_center()
        .child(mug(4, on))
        .child(v_flex().flex_1().min_w(0).gap(3)
          .child(div().font_family(MONO).font_bold().text_size(12).text_color(on ? C.coffee : C.dim).truncate().child(headline))
          .child(div().font_family(MONO).text_size(10).text_color(C.text).child(sub))
          .child(div().font_family(MONO).text_size(9).text_color(C.faint).truncate().child(foot))))
      .when(on && Boolean(holds), (el) => el.child(h_flex().relative().pt(6).gap(12).flex_wrap()
        .child(div().font_family(MONO).font_bold().text_size(9).text_color(C.faint).child("MACOS HOLDS"))
        .child(tick(holds.idle, "no idle sleep"))
        .child(tick(holds.system, "no system sleep (lid)"))
        .child(tick(holds.display, "screen on"))));

    return v_flex().id("awake-dialog").relative().size_full().children(box(C.line, C.bg, C.canvas))
      .child(v_flex().relative().size_full().px(20).py(16).gap(12)
        // header
        .child(h_flex().gap(10).items_center()
          .child(mug(3, on))
          .child(v_flex().flex_1().gap(1)
            .child(div().font_family(MONO).font_bold().text_size(13).text_color(C.text).child("STAY AWAKE"))
            .child(div().font_family(MONO).text_size(9.5).text_color(C.dim).child("Keep the Mac and your agents running while you're away")))
          .child(div().id("awake-close").size(22).flex().items_center().justify_center().cursor_pointer().hover((s) => s.bg(C.raised))
            .on_click(() => run("overlay.close")).child(div().font_family(MONO).text_size(12).text_color(C.faint).child("✕"))))
        .child(card)
        // how long
        .child(this.label("HOW LONG"))
        .child(h_flex().gap(6).flex_wrap()
          .child(this.btn("m-agents", MODES.agents.label, { tip: MODES.agents.tip, selected: p.mode === "agents", onClick: choose("agents") }))
          .child(this.btn("m-h1", "1 H", { tip: MODES.h1.tip, selected: p.mode === "h1", onClick: choose("h1") }))
          .child(this.btn("m-h3", "3 H", { tip: MODES.h3.tip, selected: p.mode === "h3", onClick: choose("h3") }))
          .child(this.btn("m-h8", "8 H", { tip: MODES.h8.tip, selected: p.mode === "h8", onClick: choose("h8") }))
          .child(this.btn("m-forever", MODES.forever.label, { tip: MODES.forever.tip, selected: p.mode === "forever", onClick: choose("forever") })))
        // options
        .child(this.label("OPTIONS"))
        .child(this.check("o-lid", p.lid, "Lid closed", "keep running with the lid shut (on power)", (cx) => { this.pick = { ...p, lid: !p.lid }; cx.notify(); }))
        .child(this.check("o-display", p.display, "Screen on", "don't let the display sleep", (cx) => { this.pick = { ...p, display: !p.display }; cx.notify(); }))
        // power
        .when(Boolean(power), (el) => el.child(h_flex().gap(8).items_center()
          .child(div().size(8).flex_none().bg(power.c))
          .child(div().font_family(MONO).font_bold().text_size(10).text_color(power.c).child(power.t))
          .child(div().flex_1().min_w(0).font_family(MONO).text_size(9.5).text_color(C.dim).child(power.n))))
        .when(Boolean(this.error), (el) => el.child(div().font_family(MONO).text_size(10).text_color(C.needs).child(this.error)))
        .child(div().flex_1())
        // action
        .child(h_flex().gap(8)
          .child(on
            ? this.btn("awake-stop", this.busy ? "…" : "STOP", { danger: true, w: 130, onClick: doStop })
            : div())
          .child(this.btn("awake-start", this.busy ? "…" : on ? "RESTART WITH THESE" : "START", { primary: true, onClick: doStart }).flex_1()))
        .child(div().font_family(MONO).text_size(9).text_color(C.faint)
          .child("Agents can ask too: herdr-app do keep-awake.agents  ·  keep-awake.off")));
  }
}
