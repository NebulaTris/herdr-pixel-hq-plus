// Agent Threads: Spotlight-style search over every coding agent's local conversations, in Pixel
// HQ's style. Claude Code, Codex, Antigravity, Kiro, Cursor, Hermes, OpenCode, Pi / oh-my-pi / omo,
// Gemini CLI, Copilot CLI and Ollama (prompts only).
//
// Type to search titles, folders and what was said. Filter by harness, this project, or the past
// two weeks. The preview shows the matching messages; Enter (or the button) resumes the thread in a
// new tab in its own folder with the harness's own resume command, focuses it if it's already
// running, or for Antigravity and Cursor IDE threads opens the project in the app.
//
// All reading is done by search.py (stdlib Python, read-only on every source, no network). Its index
// lives in <herdr home>/data/agent-threads/ (owner-only: it holds conversation text).

import { View, div, svg, image } from "gpui-kit";
import { h_flex, v_flex, InputState, Input, TextView } from "gpui-base";
import { appHome, closeOverlay, exec, focused, notify, panes, props, run, spaces, terminals, theme, checking } from "herdr";
import { duckMood, duckWidth, speciesOf } from "./duck.js";

const MONO = "JetBrains Mono";
const C = { canvas: "#11111b", chrome: "#181825", bg: "#1e1e2e", surface: "#262637", raised: "#313244", line: "#45475a",
  text: "#cdd6f4", dim: "#a6adc8", faint: "#6c7086", work: "#89b4fa", needs: "#f38ba8", done: "#a6e3a1", warn: "#f9e2af", mauve: "#cba6f7", peach: "#fab387" };

// Every harness the indexer reads: its name, Herdr's icon for it, and whether that icon is a picture.
const HARNESS = {
  claude: { name: "Claude Code", icon: "icons/claude.svg", pic: true },
  codex: { name: "Codex", icon: "icons/codex.svg", pic: true },
  antigravity: { name: "Antigravity", icon: "icons/antigravity.svg", pic: true },
  kiro: { name: "Kiro", icon: "icons/kiro.svg", pic: true },
  cursor: { name: "Cursor", icon: "icons/cursor.svg" },
  hermes: { name: "Hermes", icon: "icons/hermes.svg" },
  opencode: { name: "OpenCode", icon: "icons/opencode.svg" },
  pi: { name: "Pi", icon: "icons/pi.svg" },
  omp: { name: "oh-my-pi", icon: "icons/omp.svg" },
  omo: { name: "omo", icon: "icons/agent.svg" },
  gemini: { name: "Gemini", icon: "icons/gemini.svg" },
  copilot: { name: "Copilot", icon: "icons/copilot.svg" },
  ollama: { name: "Ollama", icon: "icons/ollama.svg" },
};
const ORDER = Object.keys(HARNESS);
const nameOf = (h) => HARNESS[h]?.name ?? h;

const notch = (c, [l, r, t, b]) => [
  div().absolute().left(l + 2).right(r + 2).top(t).bottom(b).bg(c),
  div().absolute().left(l).right(r).top(t + 2).bottom(b + 2).bg(c),
];
const box = (frame, fill, shadow) => [...notch(shadow, [2, 0, 2, 0]), ...notch(frame, [0, 2, 0, 2]), ...notch(fill, [2, 4, 2, 4])];
const mono = (size, color, bold = false) => { const d = div().font_family(MONO).text_size(size).text_color(color); return bold ? d.font_bold() : d; };
const icon = (h, size, color = C.text) => {
  const m = HARNESS[h];
  if (!m) return div().size(size).flex_none();
  return m.pic ? image(m.icon).size(size).flex_none() : svg(m.icon).size(size).flex_none().text_color(color);
};
const pet = (h, size, m = "content") => div().relative().w(duckWidth(size)).h(size).flex_none().overflow_hidden()
  .child(duckMood(m, size, { species: speciesOf(h), still: true }));
// A pixel magnifier, 10×10 cells.
const lens = (s, c) => div().relative().w(10 * s).h(10 * s).flex_none().children([
  [2, 0, 4, 1], [1, 1, 1, 1], [6, 1, 1, 1], [0, 2, 1, 4], [7, 2, 1, 4], [1, 6, 1, 1], [6, 6, 1, 1], [2, 7, 4, 1], [7, 7, 1, 1], [8, 8, 1, 1], [9, 9, 1, 1],
].map(([x, y, w, h]) => div().absolute().left(x * s).top(y * s).w(w * s).h(h * s).bg(c)));

const shortTitle = (s) => (s ?? "").split("\n").find((x) => x.trim())?.trim() || "Untitled conversation";
const projectName = (p) => p?.replace(/\/$/, "").split("/").pop() || "—";
const dateLabel = (sec) => {
  if (!sec) return "";
  const d = new Date(sec * 1000), now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(now) - day(d)) / 86400000);
  if (days === 0) return "TODAY";
  if (days === 1) return "YESTERDAY";
  if (days < 7) return `${days}D AGO`;
  return d.toLocaleDateString("en", { month: "short", day: "numeric" }).toUpperCase();
};

export default class AgentThreads extends View {
  init(_p, cx) {
    this.query = props()?.query ?? "";
    this.input = InputState.new({ placeholder: "Search every agent's conversations…", value: this.query });
    this.handle = cx.focus_handle();
    this.results = []; this.at = 0; this.start = 0;
    this.searchV = 0; this.detailV = 0;
    this.loading = true; this.syncing = false;
    this.harness = props()?.harness ?? null; // null = all
    this.project = false; this.recent = false;
    this.folder = focused()?.cwd ?? null;
    this.stats = {}; this.error = ""; this.syncError = "";
    this.input.on("change", (_e, cx) => {
      this.query = this.input.value();
      const v = ++this.searchV;
      this.loading = true; this.detail = null; this.detailV++;
      cx.timer.after(160, (cx) => { if (v === this.searchV) this.search(cx); });
      cx.notify();
    });
    this.input.on("submit", (_e, cx) => this.resume(cx));
    if (checking()) return;
    // Deep link, for scripts and agents: herdr-app do tab.new '{"mod":"agent-threads","props":{"resume":"<harness>:<id>"}}'
    // resumes that thread (or focuses it if it's already open), then this tab closes itself.
    if (props()?.resume) {
      cx.spawn(async (cx) => {
        try {
          const d = await this.call("detail", ["--id", String(props().resume)]);
          this.results = [{ id: d.id, harness: d.harness, title: d.title, cwd: d.cwd, updated_at: d.updated_at, snippet: "", indexed: true }];
          this.at = 0; this.detail = d; this.loading = false;
          this.resume(cx);
        } catch (e) {
          notify({ title: "Agent Threads couldn't resume that", body: String(e?.message ?? e), level: "error" });
          this.close();
        }
        cx.notify();
      });
      return;
    }
    this.input.focus();
    this.refresh(cx); // searches after each batch it indexes
    if (props()?.demo && props()?.closeAfter) cx.timer.after(Number(props().closeAfter) * 1000, () => this.close());
  }

  async call(action, args = []) {
    // Demo mode (props {demo: "<folder>"}): read a sample home folder made by docs/make-demo.py, for screenshots.
    const demo = props()?.demo;
    const script = `${appHome()}/mods/agent-threads/search.py`;
    const r = demo
      ? await exec("env", [`HOME=${demo}`, "python3", script, "--data", `${demo}/.agent-threads-index`, action, ...args], { timeout: 120_000 })
      : await exec("python3", [script, "--data", `${appHome()}/data/agent-threads`, action, ...args], { timeout: 120_000 });
    let data;
    try { data = JSON.parse(r.stdout); } catch { throw new Error(r.stderr?.trim().split("\n").pop() || "The search helper didn't answer. Try Refresh."); }
    if (r.code !== 0 || data.error) throw new Error(data.error || r.stderr || "Search failed.");
    return data;
  }

  refresh(cx) {
    if (this.syncing) return;
    this.syncing = true; this.syncError = "";
    cx.spawn(async (cx) => {
      try {
        let pending;
        do {
          const d = await this.call("sync", ["--budget", "4"]);
          this.stats = { ...this.stats, ...d };
          pending = d.pending;
          if (d.errors && Object.keys(d.errors).length) this.syncError = Object.entries(d.errors).map(([h, e]) => `${nameOf(h)}: ${e}`).join(" · ");
          this.search(cx);
          cx.notify();
        } while (pending);
      } catch (e) { this.syncError = String(e?.message ?? e); }
      this.syncing = false;
      cx.notify();
    });
    cx.notify();
  }

  search(cx) {
    const v = ++this.searchV;
    const args = ["--query", this.query];
    if (this.harness) args.push("--harness", this.harness === "pi" ? "pi,omp,omo" : this.harness);
    if (this.project && this.folder) args.push("--project", this.folder);
    if (this.recent) args.push("--days", "14");
    this.loading = true;
    cx.spawn(async (cx) => {
      try {
        const d = await this.call("search", args);
        if (v !== this.searchV) return;
        this.results = d.results; this.stats = { ...this.stats, ...d, harnesses: this.stats.harnesses ?? d.harnesses };
        if (!this.harness) this.stats.harnesses = d.harnesses;
        this.at = 0; this.start = 0; this.error = "";
        this.select(0, cx);
      } catch (e) {
        if (v !== this.searchV) return;
        this.error = String(e?.message ?? e); this.results = []; this.detail = null;
      }
      this.loading = false;
      cx.notify();
    });
  }

  select(i, cx) {
    this.at = Math.max(0, Math.min(i, this.results.length - 1));
    if (this.at < this.start) this.start = this.at;
    if (this.at >= this.start + this.rows()) this.start = this.at - this.rows() + 1;
    const row = this.results[this.at];
    this.detail = null;
    const v = ++this.detailV;
    if (row) cx.spawn(async (cx) => {
      try { const d = await this.call("detail", ["--id", row.id, "--query", this.query]); if (v === this.detailV) this.detail = d; }
      catch (e) { if (v === this.detailV) this.detail = { error: String(e?.message ?? e) }; }
      cx.notify();
    });
    cx.notify();
  }

  rows() { return Math.max(2, Math.floor((this.listH ?? 420) / 68)); }
  close() {
    if (props()?.resume || props()?.demo) { for (const p of panes().filter((p) => p.mod === "agent-threads")) run("pane.close", { pane: p.pane }); return; }
    if (props()?.overlay) closeOverlay(props().overlay); else run("overlay.close");
  }

  resume(cx) {
    const d = this.detail;
    if (this.loading || this.resuming || !d?.resumable || d.id !== this.results[this.at]?.id) return;
    this.resuming = true; cx.notify();
    cx.spawn(async (cx) => {
      try {
        const fresh = await this.call("detail", ["--id", d.id]);
        if (!fresh.resumable) {
          this.detail = fresh;
          if (props()?.resume) { notify({ title: "Agent Threads couldn't resume that", body: fresh.resume_error, level: "warning" }); this.close(); }
          return;
        }
        const r = fresh.resume;
        if (r.kind === "open") {
          await exec("open", ["-a", r.app, ...(r.path ? [r.path] : [])]);
        } else {
          // Already open? Focus it: by the process that has it open (Claude's session file, lsof),
          // or by its id on the command line. Open outside Herdr: say so, don't start a second copy.
          const pids = fresh.live_pids ?? [];
          const live = terminals().find((t) => t.state === "live" && (pids.includes(t.foreground?.pid) || pids.includes(t.pid)
            || [...(t.argv ?? []), ...(t.foreground?.argv ?? [])].some((a) => a === fresh.native || String(a).endsWith(fresh.native))));
          if (live) run("agent.focus", { terminal: live.address });
          else if (pids.length) {
            const why = `Already open outside Herdr (process ${pids.join(", ")}). Close it there first, or it would run twice.`;
            this.detail = { ...fresh, resumable: false, resume_error: why };
            if (props()?.resume) { notify({ title: "Agent Threads", body: why, level: "warning" }); this.close(); }
            return;
          }
          else {
            const name = shortTitle(fresh.title).slice(0, 60);
            const space = r.cwd ? spaces().find((s) => !s.machine && s.folder === r.cwd) : spaces().find((s) => s.id === focused()?.space);
            if (space || !r.cwd) run("tab.new", { space: space?.id, name, folder: r.cwd || undefined, argv: r.argv });
            else run("space.new", { name: projectName(r.cwd), folder: r.cwd, machine: "", tab: name, argv: r.argv });
          }
        }
        this.close();
      } catch (e) { this.error = String(e?.message ?? e); }
      finally { this.resuming = false; cx.notify(); }
    });
  }

  chip(id, h, label, on, onClick) {
    return h_flex().id(id).relative().h(24).px(8).gap(5).flex_none().items_center().cursor_pointer()
      .children(box(on ? C.mauve : C.line, on ? "#2f2a3d" : C.chrome, C.canvas)).hover((s) => s.opacity(0.85))
      .on_click((_e, cx) => { onClick(); this.search(cx); this.input.focus(); })
      .when(Boolean(h), (el) => el.child(div().relative().child(icon(h, 12, on ? C.mauve : C.dim))))
      .child(mono(9.5, on ? C.mauve : C.dim, true).relative().child(label));
  }

  preview() {
    const row = this.results[this.at], d = this.detail;
    if (!row) return v_flex().size_full().items_center().justify_center().gap(12)
      .child(h_flex().gap(4).children(["crab", "bot", "arch", "kiro", "cube"].map((s, i) => div().relative().w(duckWidth(34)).h(34).overflow_hidden().child(duckMood(i % 2 ? "content" : "snooze", 34, { species: s, still: true })))))
      .child(mono(11, C.dim, true).child("FIND THE CONVERSATION YOU REMEMBER"))
      .child(mono(10, C.faint).child("A few words you said, a project name, or what the agent answered."));
    const who = nameOf(row.harness).toUpperCase();
    return v_flex().size_full().min_w(0).gap(12).px(18).py(14)
      .child(h_flex().gap(12).items_start()
        .child(pet(row.harness, 46, "happy"))
        .child(v_flex().flex_1().min_w(0).gap(4)
          .child(h_flex().gap(6).items_center().child(icon(row.harness, 12)).child(mono(9.5, C.mauve, true).child(`${who} · ${dateLabel(row.updated_at)}`)))
          .child(mono(14, C.text, true).child(shortTitle(row.title).slice(0, 200)))
          .child(mono(9.5, C.faint).truncate().child(row.cwd || "no folder recorded"))))
      .child(div().h(2).flex_none().bg(C.raised))
      .child(v_flex().id("at-preview").flex_1().min_h(0).overflow_y_scrollbar().gap(16)
        .when(Boolean(d?.error), (el) => el.child(mono(10.5, C.needs).child(d.error)))
        .when(!d, (el) => el.child(mono(10, C.faint).child("Loading…")))
        .when(Boolean(d) && !d.error && !d.messages?.length, (el) => el.child(mono(10, C.faint).child(row.indexed ? "No messages with text in this one." : "Still indexing this one; the preview appears when it's done.")))
        .children((d?.messages ?? []).map((m, i) => v_flex().gap(6)
          .child(h_flex().gap(8).items_center()
            .child(div().size(6).flex_none().bg(m.role === "user" ? C.work : C.peach))
            .child(mono(9.5, m.role === "user" ? C.work : C.peach, true).child(m.role === "user" ? "YOU" : who))
            .child(mono(9, C.faint).child(String(m.timestamp ?? "").slice(0, 10))))
          .child(TextView.markdown(`at-msg-${row.id}-${i}-${this.detailV}`, m.text.replace(/\s*<oai-mem-citation>[\s\S]*?<\/oai-mem-citation>\s*/g, "\n\n")).text_size(12).text_color(C.text)))))
      .when(Boolean(d) && !d.error && !d.resumable, (el) => el.child(mono(10, C.warn).child(d.resume_error)));
  }

  render() {
    const counts = this.stats.harnesses ?? {};
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const piCount = (counts.pi ?? 0) + (counts.omp ?? 0) + (counts.omo ?? 0);
    const present = ORDER.filter((h) => (h === "pi" ? piCount : counts[h]) && !["omp", "omo"].includes(h));
    const shown = this.results.slice(this.start, this.start + this.rows());
    const d = this.detail;
    const ready = !this.loading && !this.resuming && d?.resumable;
    const action = d?.resume?.kind === "open" ? `↵  OPEN IN ${String(d.resume.app).toUpperCase()}` : d?.live_pids?.length ? "↵  GO TO IT · RUNNING NOW" : "↵  RESUME IN NEW TAB";

    return v_flex().id("agent-threads").relative().size_full().min_h(0).children(box(C.line, C.bg, C.canvas))
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.key === "escape") { this.close(); return; }
        if (e.key === "down" || e.key === "up") { this.select(this.at + (e.key === "down" ? 1 : -1), cx); cx.stop_propagation(); }
      })
      .child(v_flex().relative().size_full().min_h(0)
        // Search line.
        .child(h_flex().h(58).flex_none().px(18).gap(12).items_center()
          .child(lens(2.4, C.mauve))
          .child(Input.new(this.input).flex_1().h(44).text_size(19).text_color(C.text))
          .child(h_flex().relative().h(20).px(6).items_center().children(box(C.line, C.chrome, C.canvas)).child(mono(9, C.faint, true).relative().child("ESC"))))
        // Harness chips and filters.
        .child(h_flex().flex_none().px(14).py(8).gap(6).items_center().flex_wrap().border_t(2).border_color(C.raised)
          .child(this.chip("h-all", null, `ALL ${total}`, !this.harness, () => { this.harness = null; }))
          .children(present.map((h) => this.chip(`h-${h}`, h, `${nameOf(h).toUpperCase()} ${h === "pi" ? piCount : counts[h]}`, this.harness === h, () => { this.harness = this.harness === h ? null : h; })))
          .child(div().w(2).h(16).mx(4).bg(C.raised))
          .when(Boolean(this.folder), (el) => el.child(this.chip("f-proj", null, "THIS PROJECT", this.project, () => { this.project = !this.project; })))
          .child(this.chip("f-recent", null, "2 WEEKS", this.recent, () => { this.recent = !this.recent; }))
          .child(div().flex_1())
          .child(mono(9.5, C.faint, true).child(this.loading ? "SEARCHING…" : this.stats.matched > this.results.length ? `${this.results.length} OF ${this.stats.matched}` : `${this.stats.matched ?? 0} THREADS`)))
        // Results and preview.
        .child(h_flex().flex_1().min_h(0).items_stretch().border_t(2).border_color(C.raised)
          .child(v_flex().w(400).h_full().flex_none().min_h(0).bg(C.chrome).border_r(2).border_color(C.raised)
            .child(h_flex().h(28).flex_none().px(14).items_center().justify_between()
              .child(mono(9, C.faint, true).child(this.query ? "MATCHING THREADS" : "RECENT THREADS"))
              .when(Boolean(this.results.length), (el) => el.child(mono(9, C.faint, true).child(`${this.at + 1} / ${this.results.length}`))))
            .child(v_flex().id("at-results").flex_1().min_h(0).px(6)
              .on_size_change((size, cx) => { if (this.listH !== size.height) { this.listH = size.height; cx.notify(); } })
              .on_scroll_wheel((e, cx) => { this.select(this.at + (e.delta.y < 0 ? 1 : -1), cx); cx.stop_propagation(); })
              .when(Boolean(this.error), (el) => el.child(div().p(12).child(mono(10.5, C.needs).child(this.error))))
              .when(!this.loading && !this.results.length && !this.error, (el) => el.child(v_flex().p(14).gap(6)
                .child(mono(12, C.text, true).child(total ? "NOTHING BY THAT" : this.syncing ? "READING YOUR HISTORY…" : "NO CONVERSATIONS YET"))
                .child(mono(10, C.dim).child(total ? "Try a project name, an error message, or a word the agent used." : "Agent Threads reads the history your harnesses keep on this Mac."))))
              .children(shown.map((row, j) => {
                const i = this.start + j, sel = i === this.at;
                return h_flex().id(`at-${row.id}`).relative().h(64).flex_none().mb(4).px(8).gap(8).items_center().cursor_pointer()
                  .children(sel ? box(C.mauve, "#2a2538", C.canvas) : [div().absolute().left(0).right(0).top(0).bottom(0).bg(C.chrome)])
                  .hover((s) => s.opacity(0.9))
                  .on_click((_e, cx) => { this.select(i, cx); this.input.focus(); })
                  .child(div().relative().child(pet(row.harness, 30)))
                  .child(v_flex().relative().flex_1().min_w(0).gap(3)
                    .child(h_flex().gap(6).items_center()
                      .child(mono(11, C.text, true).flex_1().min_w(0).truncate().child(shortTitle(row.title)))
                      .child(mono(8.5, C.faint, true).flex_none().child(dateLabel(row.updated_at))))
                    .child(mono(9.5, sel ? C.text : C.dim).truncate().child(row.snippet))
                    .child(h_flex().gap(5).items_center()
                      .child(icon(row.harness, 10, C.faint))
                      .child(mono(8.5, C.faint, true).truncate().child(`${nameOf(row.harness).toUpperCase()} · ${projectName(row.cwd)}${row.match_role ? (row.match_role === "user" ? " · YOU SAID" : " · IT SAID") : ""}`))));
              }))))
          .child(div().flex_1().h_full().min_w(0).min_h(0).child(this.preview())))
        // Footer.
        .child(h_flex().h(40).flex_none().px(14).gap(12).items_center().border_t(2).border_color(C.raised)
          .child(mono(9, C.faint, true).child("↑↓ SELECT"))
          .child(h_flex().id("at-refresh").gap(5).items_center().cursor_pointer().on_click((_e, cx) => this.refresh(cx))
            .tooltip(this.syncError || "Read new conversations from every harness")
            .child(div().size(6).flex_none().bg(this.syncError ? C.needs : this.syncing ? C.work : C.done))
            .child(mono(9, this.syncError ? C.needs : C.dim, true).child(this.syncError ? `COULDN'T READ: ${this.syncError.slice(0, 70).toUpperCase()} · RETRY` : this.syncing ? "INDEXING…" : `${this.stats.indexed ?? 0} INDEXED · REFRESH`)))
          .child(div().flex_1())
          .child(h_flex().id("at-resume").relative().h(28).px(12).flex_none().items_center()
            .children(box(ready ? C.mauve : C.line, ready ? C.mauve : C.raised, C.canvas))
            .when(Boolean(ready), (el) => el.cursor_pointer().hover((s) => s.opacity(0.85)))
            .on_click((_e, cx) => this.resume(cx))
            .child(mono(10, ready ? C.canvas : C.faint, true).relative().child(this.resuming ? "…" : action)))));
  }
}
