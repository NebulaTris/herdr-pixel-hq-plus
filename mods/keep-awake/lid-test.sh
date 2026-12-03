#!/bin/sh
# Real lid test for Stay Awake. Writes a heartbeat every 10 s; afterwards, reports any gap
# longer than 30 s (= the Mac slept).
#   1. Plug in power. Start Stay Awake (lid closed ticked).
#   2. Run: lid-test.sh start      3. Close the lid for 5+ minutes, then open it.
#   4. Run: lid-test.sh report
log=${TMPDIR:-/tmp}/keep-awake-lid-test.log
case ${1:-} in
  start)
    : > "$log"
    nohup sh -c "while :; do date +%s >> '$log'; sleep 10; done" >/dev/null 2>&1 &
    echo $! > "$log.pid"; echo "heartbeat running (pid $!). Close the lid now; run '$0 report' after." ;;
  report)
    [ -f "$log.pid" ] && kill "$(cat "$log.pid")" 2>/dev/null; rm -f "$log.pid"
    awk 'NR>1 { g=$1-p; if (g>30) { gaps++; printf "GAP %ds after beat %d\n", g, NR-1 } } { if (NR==1) f=$1; p=$1 }
         END { printf "%d beats over %d s; %s\n", NR, p-f, gaps ? gaps " gap(s): the Mac slept" : "no gaps: the Mac stayed awake" }' "$log" \
    ;;
  *) sed -n 2,7p "$0" ;;
esac
