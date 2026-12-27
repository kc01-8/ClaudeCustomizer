#!/bin/bash
# Claude Code status line, one row: folder │ branch │ model │ context │ 5-hour and weekly
# plan usage │ any promotion in usage-promos.json that is on now.
# The hover-help mod reads this row: keep the ctx, 5h, week and ★ words if you edit it.
input=$(cat)
mapfile -t f < <(jq -r '
  def when: if type == "number" then floor elif type == "string" then (sub("\\.[0-9]+"; "") | sub("\\+00:00$"; "Z") | fromdateiso8601) else 0 end;
  (.workspace.current_dir // .cwd // ""),
  (.model.display_name // "?"),
  ((.context_window.used_percentage // 0) | floor),
  (.rate_limits | (.five_hour, .seven_day) |
    ((.used_percentage // -1) | floor), ((.resets_at // 0) | when))' <<<"$input" 2>/dev/null)
dir=${f[0]} model=${f[1]:-?} ctx=${f[2]:-0}
five=${f[3]:--1} five_at=${f[4]:-0} week=${f[5]:--1} week_at=${f[6]:-0}

[ "$dir" = "$HOME" ] && short="~" || short=$(basename -- "$dir")
branch=$(git --no-optional-locks -C "$dir" symbolic-ref --quiet --short HEAD 2>/dev/null ||
         git --no-optional-locks -C "$dir" rev-parse --short HEAD 2>/dev/null)
if [ -n "$branch" ] && [ -n "$(git --no-optional-locks -C "$dir" status --porcelain -uno 2>/dev/null | head -c1)" ]; then
  branch="$branch*"
fi
# Plan limits come with the first reply of a session, and only on a subscription.
promo=
if [ "$five" -ge 0 ] || [ "$week" -ge 0 ]; then
  promo=$(jq -r 'now as $n | map(select((.start | fromdateiso8601) <= $n and $n < (.end | fromdateiso8601)))[0] // empty
    | "\(.label) \(.end | fromdateiso8601)"' "$(dirname -- "$0")/usage-promos.json" 2>/dev/null)
fi

dim=$'\e[2m' off=$'\e[0m' sep=$'\e[2m │ \e[0m'
meter() { # label, percent, bar width
  local c=32 bar= i filled=$(( (($2 > 100 ? 100 : $2) * $3 + 50) / 100 ))
  [ "$2" -gt 0 ] && [ $filled -eq 0 ] && filled=1
  [ "$2" -ge 60 ] && c=33
  [ "$2" -ge 80 ] && c=31
  for ((i = 0; i < $3; i++)); do [ $i -lt $filled ] && bar+=█ || bar+=░; done
  printf '%s \e[%sm%s%s%%\e[0m' "$1" "$c" "${bar:+$bar }" "$2"
}
row() { # bar width
  local out=$'\e[1;36m'"$short$off"
  [ -n "$branch" ] && out+="$sep"$'\e[35m'"$branch$off"
  out+="$sep$model$sep$(meter ctx "$ctx" "$1")"
  if [ "$five" -ge 0 ]; then
    out+="$sep$(meter 5h "$five" "$1")"
    [ "$five_at" -gt 0 ] && out+="$dim $(date -d "@$five_at" +%H:%M)$off"
  fi
  if [ "$week" -ge 0 ]; then
    out+="$sep$(meter week "$week" "$1")"
    [ "$week_at" -gt 0 ] && out+="$dim $(date -d "@$week_at" +%a)$off"
  fi
  [ -n "$promo" ] && out+="$sep"$'\e[1;33m'"★ ${promo% *}$off$dim to $(date -d "@${promo##* }" '+%b %-d')$off"
  printf '%s' "$out"
}
line=$(row 4)
plain=$(sed 's/\x1b\[[0-9;]*m//g' <<<"$line")
# In a narrow window the bars go and the numbers stay.
[ "${COLUMNS:-0}" -gt 0 ] && [ ${#plain} -gt $((COLUMNS - 4)) ] && line=$(row 0)
printf '%s\n' "$line"
