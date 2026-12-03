#!/bin/sh
# Stay Awake, for agents and scripts. Ask Herdr to keep this Mac awake (lid closed on power) and check it.
#   awake.sh agents            while agents work (stops 3 min after the last one, at most 12 h)
#   awake.sh 1h | 3h | 8h      for that long
#   awake.sh forever           until stopped
#   awake.sh off               stop
#   awake.sh status            what's on, and what macOS holds
# Options for on: --no-lid (allow sleep on lid close), --display (screen on), --by <name>.
set -eu
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
state=$home/data/keep-awake.json
[ $# -ge 1 ] || { sed -n 3,9p "$0" >&2; exit 2; }
what=$1; shift
lid=true display=false by=${HC_TERMINAL_ID:+agent $HC_TERMINAL_ID}; by=${by:-a script}
while [ $# -gt 0 ]; do
  case $1 in
    --no-lid) lid=false; shift ;; --display) display=true; shift ;;
    --by) by=$2; shift 2 ;; *) echo "unknown option $1" >&2; exit 2 ;;
  esac
done
status() {
  [ -f "$state" ] || { echo '{"on":false}'; return; }
  cat "$state"
  pid=$(sed -n 's/.*"pid": *\([0-9]*\).*/\1/p' "$state")
  on=$(grep -c '"on": *true' "$state" || true)
  if [ "$on" = 1 ] && [ -n "$pid" ]; then
    ps -p "$pid" -o command= | grep -q '^/usr/bin/caffeinate' && echo "caffeinate $pid: running" || echo "caffeinate $pid: NOT running"
    pmset -g assertions | grep "pid $pid(caffeinate)" | sed 's/.*\] [0-9:]* /macOS holds: /; s/ named.*//'
  fi
  pmset -g batt | head -1
}
case $what in
  status) status; exit 0 ;;
  agents|forever|off) mode=$what ;;
  1h|h1) mode=h1 ;; 3h|h3) mode=h3 ;; 8h|h8) mode=h8 ;;
  *) echo "unknown: $what (agents, 1h, 3h, 8h, forever, off, status)" >&2; exit 2 ;;
esac
before=$(cat "$state" 2>/dev/null || true)
mkdir -p "$home/data"
if [ "$mode" = off ]; then body='{"action":"off","by":"'"$by"'"}'
else body='{"action":"on","mode":"'"$mode"'","lid":'"$lid"',"display":'"$display"',"by":"'"$by"'"}'; fi
tmp=$home/data/.keep-awake.request.$$; printf '%s\n' "$body" > "$tmp"; mv "$tmp" "$home/data/keep-awake.request.json"
# The Stay Awake pill in the status row picks it up within a second (or at its next 20 s check).
i=0; while [ $i -lt 30 ]; do
  [ -s "$home/data/keep-awake.request.json" ] || { now=$(cat "$state" 2>/dev/null || true); [ "$now" != "$before" ] && { status; exit 0; }; }
  i=$((i+1)); sleep 1
done
echo "Herdr didn't pick the request up. Is the pixel-hq-plus layout showing (it has the Stay Awake pill)?" >&2; exit 1
