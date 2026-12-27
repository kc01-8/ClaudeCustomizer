#!/bin/bash
# Claude Code hook (Stop, Notification): desktop popup, unless this terminal has the focus.
input=$(cat)
get() { jq -r "$1 // empty" <<<"$input" 2>/dev/null; }

if [ -n "$WINDOWID" ] && command -v xprop >/dev/null; then
  active=$(xprop -root _NET_ACTIVE_WINDOW 2>/dev/null | grep -oE '0x[0-9a-f]+' | head -1)
  [ -n "$active" ] && [ $((active)) -eq "$WINDOWID" ] && exit 0
fi

project=$(basename -- "$(get .cwd)")
case $(get .hook_event_name) in
  Stop)
    title="Claude finished · $project" urgency=normal icon=dialog-information
    body=$(get .last_assistant_message | grep -m1 '[^[:space:]]' | tr -d '*`#') ;;
  Notification)
    # idle_prompt repeats what Stop already said.
    case $(get .notification_type) in idle_prompt|auth_success) exit 0 ;; esac
    title="Claude needs you · $project" urgency=critical icon=dialog-warning
    body=$(get .message) ;;
  *) exit 0 ;;
esac
body=${body:0:160}
body=${body//&/"&amp;"}; body=${body//</"&lt;"}
notify-send -a "Claude Code" -u "$urgency" -i "$icon" -- "$title" "$body" 2>/dev/null
exit 0
