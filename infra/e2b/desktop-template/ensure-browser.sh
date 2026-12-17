#!/usr/bin/env bash
set -euo pipefail

if [ -f /tmp/dormer-session.env ]; then
  # shellcheck disable=SC1091
  . /tmp/dormer-session.env
fi

export DISPLAY="${DISPLAY:-:99}"
export HOME="${HOME:-/home/agent}"

cdp_up() { curl -fsS --max-time 2 http://127.0.0.1:9222/json/version >/dev/null 2>&1; }

if cdp_up; then
  exit 0
fi

# A Chrome that is still alive (a freshly resumed desktop can be slow to answer) must not get a second copy on the
# same profile: that shows "Profile error" and "Restore pages?". Wait for it instead, and only replace it if it hangs.
if pgrep -u "$(id -u)" -f -- "--user-data-dir=$HOME/.config/chromium" >/dev/null 2>&1; then
  for _ in $(seq 1 75); do
    if cdp_up; then
      exit 0
    fi
    sleep 0.2
  done
  pkill -u "$(id -u)" -f -- "--user-data-dir=$HOME/.config/chromium" || true
  sleep 1
fi

mkdir -p "$HOME/.config/chromium"
# A Chrome that was killed must reopen clean, without the crash bubble.
for prefs in "$HOME/.config/chromium/Default/Preferences"; do
  if [ -f "$prefs" ]; then
    sed -i 's/"exit_type":"[A-Za-z]*"/"exit_type":"Normal"/; s/"exited_cleanly":false/"exited_cleanly":true/' "$prefs" || true
  fi
done
rm -f \
  "$HOME/.config/chromium/SingletonLock" \
  "$HOME/.config/chromium/SingletonCookie" \
  "$HOME/.config/chromium/SingletonSocket"

chrome_args=(
  --disable-dev-shm-usage
  --no-first-run
  --no-default-browser-check
  --disable-background-networking
  --disable-sync
  --password-store=basic
  --hide-crash-restore-bubble
  --noerrdialogs
  --force-renderer-accessibility
  --remote-debugging-address=127.0.0.1
  --remote-debugging-port=9222
  --user-data-dir="$HOME/.config/chromium"
  --window-position=52,56
  --window-size=1336,760
)

if [ "${DORMER_GUEST:-}" = "microsandbox" ]; then
  chrome_args+=(--no-sandbox --disable-gpu)
fi

nohup /usr/local/bin/dormer-chrome \
  "${chrome_args[@]}" \
  about:blank >/tmp/chromium.log 2>&1 </dev/null &

cdp_tries=50
if [ "${DORMER_GUEST:-}" = "microsandbox" ]; then
  cdp_tries=100
fi

for _ in $(seq 1 "$cdp_tries"); do
  if curl -fsS --max-time 1 http://127.0.0.1:9222/json/version >/dev/null 2>&1; then
    exit 0
  fi
  sleep 0.2
done

echo "Chromium failed to expose CDP on 127.0.0.1:9222" >&2
tail -n 40 /tmp/chromium.log >&2 || true
exit 1
