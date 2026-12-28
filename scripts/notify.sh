#!/bin/bash
# Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
# Claude Code hook (Stop, Notification): desktop popup and sound, as /notify set them in notify.json. The notify mod
# writes that file; its names and values are listed in mods/notify/hooks/settings.ts. Without it: popups, no sound.
input=$(cat)
get() { jq -r "$1 // empty" <<<"$input" 2>/dev/null; }

file="$(dirname -- "$(dirname -- "$(readlink -f -- "$0")")")/notify.json"
[ -r "$file" ] && saved=$(<"$file")
jq -e 'type == "object"' >/dev/null 2>&1 <<<"$saved" || saved='{}'
IFS=$'\t' read -r on finished needs away after preview stays finished_sound needs_sound quiet < <(jq -r '
  def or_(v): if . == null then v else . end;
  [(.on|or_(true)), (.finished|or_(true)), (.needs|or_(true)), (.away|or_(true)), (.after|or_(0)), (.preview|or_(true)),
   (.stays|or_("normal")), (.finishedSound|or_("none")), (.needsSound|or_("none")), (.quiet|or_("never"))] | map(tostring) | @tsv' <<<"$saved")

event=$(get .hook_event_name)
if [ "$event" != Test ]; then
  [ "$on" = false ] && exit 0
  if [[ $quiet =~ ^([0-9]+)-([0-9]+)$ ]]; then
    hour=$((10#$(date +%H))) from=$((10#${BASH_REMATCH[1]})) to=$((10#${BASH_REMATCH[2]}))
    if [ $from -le $to ]; then [ $hour -ge $from ] && [ $hour -lt $to ] && exit 0
    else { [ $hour -ge $from ] || [ $hour -lt $to ]; } && exit 0; fi
  fi
  if [ "$away" != false ] && [ -n "$WINDOWID" ] && command -v xprop >/dev/null; then
    active=$(xprop -root _NET_ACTIVE_WINDOW 2>/dev/null | grep -oE '0x[0-9a-f]+' | head -1)
    [ -n "$active" ] && [ $((active)) -eq "$WINDOWID" ] && exit 0
  fi
fi

# Seconds since the last prompt was sent; nothing when the transcript does not say.
took() {
  local began
  began=$(tail -n 5000 -- "$(get .transcript_path)" 2>/dev/null | jq -rRn '
    [inputs | fromjson? | select(.type == "user" and .isSidechain != true and .promptId != null)]
    | (last | .promptId) as $id | [.[] | select(.promptId == $id)][0].timestamp // empty')
  [ -n "$began" ] && echo $(($(date +%s) - $(date -d "$began" +%s)))
}

project=$(basename -- "$(get .cwd)")
case $event in
  Stop)
    [ "$finished" = false ] && exit 0
    if [[ $after =~ ^[1-9][0-9]*$ ]]; then
      seconds=$(took)
      [ -n "$seconds" ] && [ "$seconds" -lt "$after" ] && exit 0
    fi
    title="Claude finished · $project" urgency=normal icon=dialog-information sound=$finished_sound
    body=$(get .last_assistant_message | grep -m1 '[^[:space:]]' | tr -d '*`#') ;;
  Notification)
    [ "$needs" = false ] && exit 0
    # idle_prompt repeats what Stop already said.
    case $(get .notification_type) in idle_prompt|auth_success) exit 0 ;; esac
    title="Claude needs you · $project" urgency=critical icon=dialog-warning sound=$needs_sound
    body=$(get .message) ;;
  Test)
    title="Claude finished · $project" urgency=normal icon=dialog-information sound=$finished_sound
    body="This is what a notification looks like." ;;
  *) exit 0 ;;
esac
[ "$preview" = false ] && body=
body=${body:0:160}
body=${body//&/"&amp;"}; body=${body//</"&lt;"}

# A desktop keeps a critical popup until it is closed, so a time to go away needs a normal one.
case $stays in
  short) show=(-u normal -t 5000) ;;
  long) show=(-u normal -t 20000) ;;
  forever) show=(-u critical -t 0) ;;
  *) show=(-u "$urgency") ;;
esac
case $sound in
  chime) sound=complete ;; message) sound=message-new-instant ;; bell) sound=bell ;; alert) sound=dialog-warning ;; *) sound= ;;
esac
if [ -n "$sound" ]; then
  tone=/usr/share/sounds/freedesktop/stereo/$sound.oga
  for player in pw-play paplay; do
    command -v $player >/dev/null && [ -r "$tone" ] && { timeout 5 $player "$tone" >/dev/null 2>&1 & break; }
  done
fi
notify-send -a "Claude Code" "${show[@]}" -i "$icon" -- "$title" "$body" 2>/dev/null
wait
exit 0
