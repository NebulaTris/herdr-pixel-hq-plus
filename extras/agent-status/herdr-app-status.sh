#!/bin/sh
# Reports Cursor's status to Herdr App (herdr-core) with OSC 7501, so Cursor panes get
# their logo, a desk, and done/blocked notifications. No-op outside Herdr App.
# Usage: herdr-app-status.sh <idle|working|blocked|error> [app]   (app defaults to cursor)
state=${1:-idle}; app=${2:-cursor}
cat >/dev/null 2>&1   # drain the hook payload
[ -n "${HC_TERMINAL_ID:-}" ] || exit 0
# Find the terminal: walk up from the hook to the first ancestor with a tty.
pid=$$; tty=""
i=0
while [ "$pid" -gt 1 ] && [ $i -lt 12 ]; do
  t=$(ps -o tty= -p "$pid" 2>/dev/null | tr -d ' ')
  case $t in ""|"?"|"??") ;; *) tty=$t; break ;; esac
  pid=$(ps -o ppid= -p "$pid" 2>/dev/null | tr -d ' '); i=$((i+1))
done
[ -n "$tty" ] || exit 0
case $tty in /dev/*) ;; *) tty=/dev/$tty ;; esac
printf '\033]7501;state=%s:app=%s\033\\' "$state" "$app" > "$tty" 2>/dev/null || true
exit 0
