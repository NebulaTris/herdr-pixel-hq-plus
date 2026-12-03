// node mods/keep-awake/test.mjs
import assert from "node:assert/strict";
import { caffeinateArgs, parseBattery, parseAssertions, decide, left, parseRequest, busyCount, untilFor, GRACE_MS } from "./core.js";
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok", name); };

t("args: agents, lid, watch core, 12 h cap", () => assert.deepEqual(caffeinateArgs({ mode: "agents", lid: true, watch: 42 }), ["-i", "-s", "-w", "42", "-t", "43200"]));
t("args: 3 h, screen on, no lid", () => assert.deepEqual(caffeinateArgs({ mode: "h3", lid: false, display: true }), ["-i", "-d", "-t", "10800"]));
t("args: forever has no -t", () => assert.deepEqual(caffeinateArgs({ mode: "forever", watch: 7 }), ["-i", "-s", "-w", "7"]));
t("args: unknown mode throws", () => assert.throws(() => caffeinateArgs({ mode: "x" })));
t("until", () => { assert.equal(untilFor("h1", 1000), 1000 + 3600e3); assert.equal(untilFor("agents", 1), null); });

t("battery: AC", () => assert.deepEqual(parseBattery("Now drawing from 'AC Power'\n -InternalBattery-0 (id=1)\t100%; charged;"), { ac: true, hasBattery: true, percent: 100 }));
t("battery: on battery", () => assert.deepEqual(parseBattery("Now drawing from 'Battery Power'\n -InternalBattery-0 (id=1)\t64%; discharging;"), { ac: false, hasBattery: true, percent: 64 }));
t("battery: desktop", () => assert.deepEqual(parseBattery("Now drawing from 'AC Power'\n"), { ac: true, hasBattery: false, percent: null }));

const PM = `   pid 95059(caffeinate): [0x1] 00:03:34 PreventUserIdleSystemSleep named: "caffeinate command-line tool"
   pid 95059(caffeinate): [0x2] 00:03:34 PreventSystemSleep named: "caffeinate command-line tool"
   pid 111(caffeinate): [0x3] 00:00:01 PreventUserIdleDisplaySleep named: "caffeinate command-line tool"
   pid 353(powerd): [0x4] 01:23:42 PreventUserIdleSystemSleep named: "Powerd"`;
t("assertions: only our pid", () => assert.deepEqual(parseAssertions(PM, 95059), { system: true, idle: true, display: false }));
t("assertions: other pid", () => assert.deepEqual(parseAssertions(PM, 111), { system: false, idle: false, display: true }));
t("assertions: none", () => assert.deepEqual(parseAssertions(PM, 5), { system: false, idle: false, display: false }));

const AC = { ac: true, hasBattery: true, percent: 80 }, LOW = { ac: false, hasBattery: true, percent: 9 };
t("decide: off does nothing", () => assert.deepEqual(decide({ on: false }, { now: 1, busy: 0 }), { stop: null, idleSince: null }));
t("decide: agents working keeps on", () => assert.equal(decide({ on: true, mode: "agents" }, { now: 1, busy: 2, battery: AC }).stop, null));
t("decide: agents idle starts grace", () => assert.deepEqual(decide({ on: true, mode: "agents" }, { now: 100, busy: 0, battery: AC }), { stop: null, idleSince: 100 }));
t("decide: agents idle past grace stops", () => assert.equal(decide({ on: true, mode: "agents" }, { now: 100 + GRACE_MS, busy: 0, battery: AC, idleSince: 100 }).stop, "agents finished"));
t("decide: agent back resets grace", () => assert.deepEqual(decide({ on: true, mode: "agents" }, { now: 100 + GRACE_MS, busy: 1, battery: AC, idleSince: 100 }), { stop: null, idleSince: null }));
t("decide: time up", () => assert.equal(decide({ on: true, mode: "h1", until: 50 }, { now: 60, busy: 3, battery: AC }).stop, "time's up"));
t("decide: low battery stops", () => assert.equal(decide({ on: true, mode: "forever" }, { now: 1, busy: 1, battery: LOW }).stop, "battery at 9%"));
t("decide: low but charging keeps on", () => assert.equal(decide({ on: true, mode: "forever" }, { now: 1, busy: 0, battery: { ...LOW, ac: true } }).stop, null));
t("decide: caffeinate gone", () => assert.equal(decide({ on: true, mode: "forever" }, { now: 1, busy: 0, alive: false }).stop, "caffeinate ended"));
t("decide: caffeinate gone at -t end", () => assert.equal(decide({ on: true, mode: "h1", until: 10_000 }, { now: 9_000, busy: 0, alive: false }).stop, "time's up"));
t("decide: forever never stops by itself", () => assert.equal(decide({ on: true, mode: "forever" }, { now: 1e12, busy: 0, battery: AC, idleSince: 1 }).stop, null));

t("left", () => { assert.equal(left({ until: 3 * 3600e3 }, 0), "3:00"); assert.equal(left({ until: 61e3 }, 0), "0:02"); assert.equal(left({}, 0), null); });
t("busy counts working only", () => assert.equal(busyCount([{ status: "working" }, { status: "blocked" }, { status: "done" }, { status: "working" }]), 2));
t("request: on defaults", () => assert.deepEqual(parseRequest('{"action":"on"}'), { action: "on", mode: "agents", lid: true, display: false, by: "an agent" }));
t("request: on full", () => assert.deepEqual(parseRequest('{"action":"on","mode":"h8","lid":false,"display":true,"by":"codex"}'), { action: "on", mode: "h8", lid: false, display: true, by: "codex" }));
t("request: off", () => assert.deepEqual(parseRequest('{"action":"off","by":"rovo"}'), { action: "off", by: "rovo" }));
t("request: junk", () => { assert.equal(parseRequest("nope"), null); assert.equal(parseRequest('{"action":"rm -rf"}'), null); assert.equal(parseRequest("null"), null); });
t("request: bad mode falls back", () => assert.equal(parseRequest('{"action":"on","mode":"; kill"}').mode, "agents"));
console.log(`\n${n} passed`);
