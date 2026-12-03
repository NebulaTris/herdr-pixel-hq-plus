// Stay Awake: the logic, kept free of Herdr imports so `node test.mjs` can check it.
// The view (main.js) runs macOS's own /usr/bin/caffeinate with these arguments and reads
// `pmset -g batt` and `pmset -g assertions` back to show what macOS actually holds.

export const GRACE_MS = 3 * 60_000;      // "while agents work": stop this long after the last one stops
export const AGENT_CAP_S = 12 * 3600;    // ...and never past 12 hours, even if Herdr is gone
export const LOW_BATTERY = 10;           // on battery at or below this %, stop

export const MODES = {
  agents: { label: "WHILE AGENTS WORK", short: "AGENTS", tip: "Until no agent has been working for 3 minutes (at most 12 h)" },
  h1: { label: "1 H", short: "1H", secs: 3600, tip: "For one hour" },
  h3: { label: "3 H", short: "3H", secs: 3 * 3600, tip: "For three hours" },
  h8: { label: "8 H", short: "8H", secs: 8 * 3600, tip: "For eight hours" },
  forever: { label: "UNTIL I STOP", short: "ON", tip: "Until you stop it, or Herdr's core quits" },
};

// -i: no idle sleep. -s: no system sleep, which on AC power includes closing the lid.
// -d: screen stays on. -w: end with Herdr's core (agents run there). -t: end by itself.
export function caffeinateArgs({ mode, lid = true, display = false, watch = null }) {
  if (!MODES[mode]) throw new Error(`unknown mode ${mode}`);
  const a = ["-i"];
  if (lid) a.push("-s");
  if (display) a.push("-d");
  if (watch) a.push("-w", String(watch));
  const secs = MODES[mode].secs ?? (mode === "agents" ? AGENT_CAP_S : null);
  if (secs) a.push("-t", String(secs));
  return a;
}

export function untilFor(mode, now) {
  const s = MODES[mode]?.secs;
  return s ? now + s * 1000 : null;
}

export function parseBattery(text = "") {
  const m = text.match(/(\d+)%/);
  return {
    ac: /'AC Power'/.test(text),
    hasBattery: /InternalBattery/.test(text),
    percent: m ? Number(m[1]) : null,
  };
}

// Which sleep locks macOS lists for this pid.
export function parseAssertions(text = "", pid) {
  const kinds = new Set();
  for (const line of text.split("\n")) {
    const m = line.match(/pid (\d+)\(caffeinate\):.*?\b(Prevent\w+)/);
    if (m && Number(m[1]) === Number(pid)) kinds.add(m[2]);
  }
  return {
    system: kinds.has("PreventSystemSleep"),
    idle: kinds.has("PreventUserIdleSystemSleep"),
    display: kinds.has("PreventUserIdleDisplaySleep"),
  };
}

export const busyCount = (list = []) => list.filter((a) => a.status === "working").length;

// Called every tick while on. Returns { stop: reason | null, idleSince }.
export function decide(state, { now, busy, battery, alive = true, idleSince = null }) {
  if (!state?.on) return { stop: null, idleSince: null };
  if (!alive) return { stop: state.until && now >= state.until - 5000 ? "time's up" : "caffeinate ended", idleSince: null };
  if (battery && battery.hasBattery && !battery.ac && battery.percent != null && battery.percent <= LOW_BATTERY)
    return { stop: `battery at ${battery.percent}%`, idleSince };
  if (state.until && now >= state.until) return { stop: "time's up", idleSince: null };
  if (state.mode === "agents") {
    if (busy > 0) return { stop: null, idleSince: null };
    const since = idleSince ?? now;
    if (now - since >= GRACE_MS) return { stop: "agents finished", idleSince: null };
    return { stop: null, idleSince: since };
  }
  return { stop: null, idleSince: null };
}

export function left(state, now) {
  if (!state?.until) return null;
  const m = Math.max(0, Math.ceil((state.until - now) / 60_000));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}

// A request an agent (or awake.sh) leaves in data/keep-awake.request.json.
export function parseRequest(text) {
  let r; try { r = JSON.parse(text); } catch { return null; }
  if (!r || typeof r !== "object") return null;
  const action = r.action === "off" ? "off" : r.action === "on" ? "on" : null;
  if (!action) return null;
  if (action === "off") return { action, by: String(r.by ?? "an agent").slice(0, 40) };
  const mode = MODES[r.mode] ? r.mode : "agents";
  return {
    action, mode,
    lid: r.lid !== false,
    display: r.display === true,
    by: String(r.by ?? "an agent").slice(0, 40),
  };
}
