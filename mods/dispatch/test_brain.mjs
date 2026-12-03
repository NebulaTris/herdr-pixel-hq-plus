// node --test mods/dispatch/test_brain.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCommand, whyStuck } from "./brain.js";

test("the request from the brief", () => {
  const c = parseCommand("Could you do the following task in a Claude session? Add a dark mode toggle to the settings page");
  assert.equal(c.harness, "claude");
  assert.equal(c.task, "Add a dark mode toggle to the settings page");
});

test("harness named anywhere, routing words removed", () => {
  for (const [said, harness, task] of [
    ["in a codex session, write tests for the parser", "codex", "Write tests for the parser"],
    ["ask gemini to summarise the README", "gemini", "Summarise the README"],
    ["spawn an opencode agent and fix the flaky login test", "opencode", "Fix the flaky login test"],
    ["use kiro to draft a spec for webhooks", "kiro", "Draft a spec for webhooks"],
    ["refactor the billing module with claude code", "claude", "Refactor the billing module"],
    ["start hermes and check my calendar for conflicts", "hermes", "Check my calendar for conflicts"],
    ["have cursor migrate the buttons to tailwind", "cursor", "Migrate the buttons to tailwind"],
  ]) {
    const c = parseCommand(said);
    assert.equal(c.harness, harness, said);
    assert.equal(c.task, task, said);
  }
});

test("no harness named: the default, the whole text", () => {
  const c = parseCommand("bump the version and write the changelog", "codex");
  assert.deepEqual([c.harness, c.task, c.named], ["codex", "Bump the version and write the changelog", false]);
});

test("sub-agents", () => {
  const a = parseCommand("in a claude session, audit every endpoint with sub-agents as needed");
  assert.equal(a.subagents, true);
  assert.equal(a.task, "Audit every endpoint");
  const b = parseCommand("use 3 agents in parallel to port the tests to vitest");
  assert.equal(b.subagents, true);
  assert.equal(b.count, 3);
  assert.equal(b.task, "Port the tests to vitest");
  assert.equal(parseCommand("fix the typo in the footer").subagents, false);
});

test("why stuck: a Claude permission prompt with options", () => {
  const s = whyStuck(`
⏺ Bash(rm -rf build && npm run build)
 Do you want to proceed?
 ❯ 1. Yes
   2. Yes, and don't ask again for npm run build commands
   3. No, and tell Claude what to do differently (esc)`);
  assert.equal(s.kind, "permission");
  assert.match(s.reason, /^Wants your OK: Do you want to proceed\?/);
  assert.deepEqual(s.options.map((o) => o.key), ["1", "2", "3"]);
  assert.equal(s.options[0].label, "Yes");
});

test("why stuck: limits, logins, errors, questions", () => {
  assert.equal(whyStuck("Working…\nAPI Error: 429 rate_limit_error: too many requests").kind, "limit");
  assert.equal(whyStuck("Your session expired. Please run /login to sign in again").kind, "login");
  assert.equal(whyStuck("npm ERR! Error: Cannot find module 'vite'\n  at node:internal").kind, "error");
  const q = whyStuck("I found two configs.\nShould I keep the old one or replace it?");
  assert.deepEqual([q.kind, q.reason], ["question", "Asked you: Should I keep the old one or replace it?"]);
  assert.equal(whyStuck(""), null);
});

test("why stuck: Codex's numbered prompt", () => {
  const s = whyStuck("  Update available · 0.172.0 → 0.173.0\n› 1. Update now\n  2. Skip\n  3. Skip until next version\n  enter continue · esc skip");
  assert.deepEqual(s.options.map((o) => o.label), ["Update now", "Skip", "Skip until next version"]);
});

test("what speech makes of the names", () => {
  for (const [said, harness, task] of [
    ["In a cla session can you check the clutter body report", "claude", "Check the clutter body report"],
    ["in a cloud code session, rename the env vars", "claude", "Rename the env vars"],
    ["in a code x session please write the migration", "codex", "Write the migration"],
    ["on a kero agent draft the spec", "kiro", "Draft the spec"],
    ["deploy the site to the cloud", "claude", "Deploy the site to the cloud"],
  ]) {
    const c = parseCommand(said);
    assert.equal(c.harness, harness, said);
    assert.equal(c.task, task, said);
  }
  assert.equal(parseCommand("move the backups to cloud storage", "codex").harness, "codex");
});

test("why stuck: a shell yes/no before the agent starts", () => {
  const s = whyStuck("[oh-my-zsh] Would you like to update? [Y/n]");
  assert.equal(s.kind, "permission");
  assert.deepEqual(s.options.map((o) => o.keys), [["y", "enter"], ["n", "enter"]]);
});

const RULE = "─".repeat(80), DASH = "╌".repeat(80);
test("real screen: Claude's Bash permission dialog", () => {
  const s = whyStuck([
    "⏺ Bash(touch /tmp/dz/dispatch-try/marker.txt)", RULE,
    " Bash command", " Tip: auto mode handles these prompts for you — choose \"switch to auto mode\" below",
    " Create empty marker file", DASH, " touch /tmp/dz/dispatch-try/marker.txt", DASH,
    " Do you want to proceed?", " ❯ 1. Yes",
    "   2. Yes, and always allow access to /tmp/dz/dispatch-try from this project",
    "   3. Yes, and switch to auto mode · auto mode handles these prompts for you", "   4. No",
    " Esc to cancel · Tab to amend"].join("\n"));
  assert.equal(s.kind, "permission");
  assert.equal(s.reason, "Wants your OK: Do you want to proceed? (touch /tmp/dz/dispatch-try/marker.txt)");
  assert.deepEqual(s.options.map((o) => o.keys), [["1"], ["2"], ["3"], ["4"]]);
});

test("real screen: an arrow menu without numbers", () => {
  const s = whyStuck([
    "✻ Cogitated for 6s · done 9:26 PM", RULE,
    "  Autocompact now defaults to 400k tokens",
    "  Auto will now compact near 400k tokens instead of 1M. Quality should stay the same for most tasks.",
    "  ❯ Apply (all models)", "    Apply (Opus 5.5 only)", "    Keep 1M",
    "  Enter to confirm · Esc to close"].join("\n"));
  assert.equal(s.kind, "choice");
  assert.equal(s.reason, "Wants you to pick: Autocompact now defaults to 400k tokens");
  assert.deepEqual(s.options.map((o) => [o.label, o.keys]), [
    ["Apply (all models)", ["enter"]], ["Apply (Opus 5.5 only)", ["down", "enter"]], ["Keep 1M", ["down", "down", "enter"]]]);
});

test("an idle prompt is not a menu", () => {
  const s = whyStuck(["⏺ ready", RULE, "❯ ", RULE, "  Opus 5.5 · 5% context"].join("\n"));
  assert.deepEqual(s.options, []);
});
