#!/bin/bash
# Claude Customizer by kc01-8, MIT licence. https://github.com/kc01-8/ClaudeCustomizer
# Claude Code status line, one row: folder │ branch │ model │ context │ usage. Usage is what the account has: the 5-hour
# and weekly limits of a plan and a promotion it takes part in, the spend limit of a company gateway, or, where use is
# billed (API key, cloud provider, usage-based Enterprise), the estimated cost of this session, today and this month.
# The hover-help mod reads this row: keep the ctx, 5h, week, spend, api and ★ words if you edit it.
input=$(cat)
export LC_NUMERIC=C
mapfile -t f < <(jq -r '
  def when: if type == "number" then floor elif type == "string" then (sub("\\.[0-9]+"; "") | sub("\\+00:00$"; "Z") | fromdateiso8601) else 0 end;
  (.workspace.current_dir // .cwd // ""),
  (.model.display_name // "?"),
  ((.context_window.used_percentage // 0) | floor),
  (.rate_limits | (.five_hour, .seven_day, .spend_limit) |
    ((.used_percentage // -1) | floor), ((.resets_at // 0) | when)),
  (.rate_limits.spend_limit | (.used_usd // ""), (.limit_usd // "")),
  (.cost.total_cost_usd // 0), (.session_id // ""), (.transcript_path // "")' <<<"$input" 2>/dev/null)
dir=${f[0]} model=${f[1]:-?} ctx=${f[2]:-0}
five=${f[3]:--1} five_at=${f[4]:-0} week=${f[5]:--1} week_at=${f[6]:-0} limit=${f[7]:--1} limit_at=${f[8]:-0}
limit_used=${f[9]} limit_usd=${f[10]} cost=${f[11]:-0} session=${f[12]//[^A-Za-z0-9-]/} transcript=${f[13]}
here=$(dirname -- "$0")
home=$(dirname -- "$here")

[ "$dir" = "$HOME" ] && short="~" || short=$(basename -- "$dir")
branch=$(git --no-optional-locks -C "$dir" symbolic-ref --quiet --short HEAD 2>/dev/null ||
         git --no-optional-locks -C "$dir" rev-parse --short HEAD 2>/dev/null)
if [ -n "$branch" ] && [ -n "$(git --no-optional-locks -C "$dir" status --porcelain -uno 2>/dev/null | head -c1)" ]; then
  branch="$branch*"
fi

# How this session is signed in, as Claude Code itself sees it: method, plan, kind of plan. Asked for only when needed.
signed_in() {
  [ -n "$auth" ] || auth=$(timeout 3 claude auth status --json 2>/dev/null | jq -r '[.authMethod, .subscriptionType, .planTier] | map(. // "-") | join(" ")' 2>/dev/null)
  read -r method plan tier <<<"$auth"
}

# Plan limits come with the first reply of a session.
promo=
if [ "$five" -ge 0 ] || [ "$week" -ge 0 ]; then
  promo=$(jq -r 'now as $n | map(select((.start | fromdateiso8601) <= $n and $n < (.end | fromdateiso8601)))[0] // empty
    | "\(.label) \(.end | fromdateiso8601) \(.plans // [] | join(",")) \(.accountsBefore // "-")"' "$here/usage-promos.json" 2>/dev/null)
  if [ -n "$promo" ]; then
    read -r label ends plans before <<<"$promo"
    promo="$label $ends"
    signed_in
    [[ ",$plans," == *",$plan,"* ]] || promo=
    [[ $tier =~ usage_based|hipaa|higher_ed|gov ]] && promo=
    # A seat goes by when the organization joined, which is not known here.
    if [ "$before" != - ] && [[ $plan =~ ^(pro|max|ultra)$ ]]; then
      account="$home/.claude.json"
      [ -r "$account" ] || account="$HOME/.claude.json"
      created=$(jq -r '.oauthAccount.accountCreatedAt // empty' "$account" 2>/dev/null)
      [ -n "$created" ] && [ "$(date -d "$created" +%s 2>/dev/null || echo 0)" -ge "$(date -d "$before" +%s)" ] && promo=
    fi
  fi
fi

# Whether what is used is paid for by the dollar. A subscriber's cost figure is no charge, so it is never shown.
is_billed() {
  signed_in
  case $method in
    api_key | api_key_helper | third_party) return 0 ;;
    # A gateway's token, or one of a subscription from claude setup-token.
    oauth_token) [ -n "$ANTHROPIC_AUTH_TOKEN" ] ;;
    '') [ -n "$ANTHROPIC_API_KEY$ANTHROPIC_AUTH_TOKEN$CLAUDE_CODE_USE_BEDROCK$CLAUDE_CODE_USE_VERTEX$CLAUDE_CODE_USE_FOUNDRY" ] ;;
    # A Console login has no plan. Of the plans, only usage-based Enterprise is billed by use.
    *) [ "$plan" = - ] || [[ $tier == *usage_based* ]] ;;
  esac
}

# Keeps what each session cost on each day in api-costs/<day>.<session>, as "<spent that day> <session total>".
# Sets today and month, summed over the sessions of this computer.
add_up() {
  local costs="$home/api-costs" day last spent=0 total=0 began file
  day=$(date +%F)
  mkdir -p "$costs" 2>/dev/null || return
  file="$costs/$day.$session"
  if [ -r "$file" ]; then
    read -r spent total <"$file"
  else
    last=$(ls -- "$costs"/*."$session" 2>/dev/null | tail -1)
    if [ -n "$last" ]; then
      read -r _ total <"$last"
    else
      # Seen for the first time: what an older session cost before today is not today's.
      began=$(head -n 20 -- "$transcript" 2>/dev/null | jq -rRn '[inputs | fromjson? | .timestamp // empty][0] // empty')
      [ -n "$began" ] && [ "$(date -d "$began" +%F)" != "$day" ] && total=$cost
    fi
  fi
  # A total that fell started over.
  awk -v spent="${spent:-0}" -v total="${total:-0}" -v cost="$cost" \
    'BEGIN { printf "%.6f %.6f\n", spent + (cost >= total ? cost - total : cost), cost }' >"$costs/.$session.$$" 2>/dev/null && mv -- "$costs/.$session.$$" "$file"
  today=$(cat -- "$costs/$day".* 2>/dev/null | awk '{ sum += $1 } END { print sum + 0 }')
  month=$(cat -- "$costs/${day%-*}"-* 2>/dev/null | awk '{ sum += $1 } END { print sum + 0 }')
}
today= month=
if [ "$five" -lt 0 ] && [ "$week" -lt 0 ] && [ "$limit" -lt 0 ] && [ -n "$session" ] && awk -v c="$cost" 'BEGIN { exit !(c > 0) }' && is_billed; then
  add_up
  [ -n "$today" ] || today=$cost month=$cost
fi
dollars() { awk -v v="$1" 'BEGIN { printf (v >= 100 ? "$%.0f" : "$%.2f"), v }'; }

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
  if [ "$limit" -ge 0 ]; then
    out+="$sep$(meter spend "$limit" "$1")"
    [ -n "$limit_used" ] && [ -n "$limit_usd" ] && out+=" $(dollars "$limit_used")/$(dollars "$limit_usd")"
    [ "$limit_at" -gt 0 ] && out+="$dim $(date -d "@$limit_at" '+%b %-d')$off"
  fi
  if [ -n "$today" ]; then
    out+="$sep"$'api \e[32m'"$(dollars "$cost")$off$dim · $(dollars "$today") today"
    [ "$1" -gt 0 ] && out+=" · $(dollars "$month") $(date +%b)"
    out+="$off"
  fi
  [ -n "$promo" ] && out+="$sep"$'\e[1;33m'"★ ${promo% *}$off$dim to $(date -d "@${promo##* }" '+%b %-d')$off"
  printf '%s' "$out"
}
line=$(row 4)
plain=$(sed 's/\x1b\[[0-9;]*m//g' <<<"$line")
# In a narrow window the bars go and the numbers stay.
[ "${COLUMNS:-0}" -gt 0 ] && [ ${#plain} -gt $((COLUMNS - 4)) ] && line=$(row 0)
printf '%s\n' "$line"
