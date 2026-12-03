#!/bin/sh
# Start an agent as a sub-agent of the caller and show it in its own pane.
# Usage: spawn-pane.sh <claude|codex|cursor|rovo|cmd...> "<task>" [--name N] [--cwd DIR] [--place right|down|tab] [--child] [--worktree BRANCH]
# --worktree: run in <repo>/../.worktrees/<repo>-<BRANCH> on its own branch (created if needed), like Pixel HQ hires.
# Default: standalone (--outlive-parent), so it keeps running if the caller exits. --child ties it to the caller.
set -eu
[ -n "${HC_TERMINAL_ID:-}" ] || { echo "not inside Herdr App (HC_TERMINAL_ID unset)" >&2; exit 1; }
[ $# -ge 2 ] || { sed -n 3p "$0" >&2; exit 2; }
agent=$1; task=$2; shift 2
name=""; cwd=$PWD; place=""; life=--outlive-parent; wt=""
while [ $# -gt 0 ]; do
  case $1 in
    --name) name=$2; shift 2 ;;
    --cwd) cwd=$2; shift 2 ;;
    --place) place=$2; shift 2 ;;
    --child) life=""; shift ;;
    --worktree) wt=$2; shift 2 ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
done
later=""
case $agent in
  claude) set -- claude "$task" ;;
  codex) set -- codex "$task" ;;
  cursor|cursor-agent) set -- cursor-agent "$task" ;;
  rovo) set -- rovo; later=$task ;;  # bare `rovo` stays open; `rovo run "<msg>"` answers once and exits
  rovodev) set -- acli rovodev run "$task" ;;
  *) set -- $agent "$task" ;;
esac
if [ -n "$wt" ]; then
  top=$(git -C "$cwd" rev-parse --show-toplevel)
  dir="$(dirname "$top")/.worktrees/$(basename "$top")-$wt"
  if [ ! -d "$dir" ]; then
    if git -C "$top" show-ref --verify --quiet "refs/heads/$wt"; then git -C "$top" worktree add "$dir" "$wt" >&2
    else git -C "$top" worktree add -b "$wt" "$dir" >&2; fi
  fi
  cwd=$dir
fi
[ -n "$name" ] || name="$(printf %s "${agent%% *}" | tr -cd 'a-z0-9-')-$(date +%H%M%S)"

out=$(hc run --bg $life --name "$name" --cwd "$cwd" -- "$@")
t=$(printf '%s' "$out" | jq -r '.address')
[ -n "$t" ] && [ "$t" != null ] || { echo "hc run failed: $out" >&2; exit 1; }

# Tile: first worker goes right of the caller, later ones stack under the last pane in the caller's tab.
panes=$(herdr-app ls | jq -r --arg me "$HC_TERMINAL_ID" '
  .spaces[].tabs[] | select(any(.terminals[]; .terminal == $me)) | [.terminals[].terminal] | join(" ")')
anchor=$HC_TERMINAL_ID
if [ -z "$place" ]; then
  set -- $panes
  if [ $# -le 1 ]; then place=right; else place=down; eval "anchor=\${$#}"; fi
fi
herdr-app do pane.focus --terminal "$anchor" >/dev/null
# The core applies keep asynchronously and refuses it while the terminal is still booting: retry briefly.
i=0
until herdr-app do terminal.keep --terminal "$t" --place "$place" >/dev/null 2>&1; do
  i=$((i+1)); [ $i -lt 20 ] || { echo "started $t but could not give it a pane; try: herdr-app do terminal.keep --terminal $t --place $place" >&2; exit 1; }
  sleep 0.3
done
herdr-app do pane.focus --terminal "$HC_TERMINAL_ID" >/dev/null
# Programs that take no first message (bare rovo): type the task once it reports idle.
if [ -n "$later" ]; then
  i=0
  until [ "$(hc get "$t" --json 2>/dev/null | jq -r '.status.state // empty')" = idle ]; do
    i=$((i+1)); [ $i -lt 180 ] || { echo "started $t but it never went idle; send the task with: hc send $t ..." >&2; exit 1; }
    sleep 0.5
  done
  hc send "$t" "$later" >/dev/null
fi
printf '{"terminal":"%s","name":"%s","place":"%s"}\n' "$t" "$name" "$place"
