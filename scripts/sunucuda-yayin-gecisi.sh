#!/usr/bin/env bash
# Run over SSH. Only verifies, switches and restarts compiled artifacts.
set -Eeuo pipefail

release="$1"
sha="$2"
shift 2
[[ "$release" =~ ^[a-f0-9]{12}-[0-9]+-[0-9]+$ ]]
[[ "$sha" =~ ^[a-f0-9]{40}$ ]]
cd /var/www/vps-guezel/konigsmassage
exec 9>.next-release.lock
flock -n 9

upload=".release-upload-$release"
previous=".release-previous"
mkdir -p "$previous"
switched=()
moving_candidate=''
check_dir="$(mktemp -d /tmp/konig-health.XXXXXXXX)"
process_name() {
  case "$1" in frontend) echo konigsmassage-frontend ;; admin_panel) echo konigsmassage-admin-panel ;; esac
}
cleanup() {
  rm -rf -- "$check_dir"
}
rollback() {
  local status="$?"
  trap - ERR
  set +e
  local restore_success=1
  if [[ -n "$moving_candidate" && ! -e "$moving_candidate" ]]; then
    mv "$upload/$moving_candidate.rollback" "$moving_candidate" || restore_success=0
  fi
  for ((i=${#switched[@]}-1; i>=0; i--)); do
    local app="${switched[i]}"
    if ! mv "$app" "$upload/$app.failed" || ! mv "$upload/$app.rollback" "$app" ||
      ! pm2 restart "$(process_name "$app")" >/dev/null; then
      restore_success=0
    fi
  done
  if [[ "$restore_success" = 1 ]]; then
    echo "Release failed ($status). Restored ${switched[*]:-no switched applications}." >&2
    rm -rf -- "$upload"
  else
    echo "Release failed ($status). Preserved rollback files at $upload." >&2
  fi
  exit "$status"
}
trap cleanup EXIT
trap rollback ERR

for app in "$@"; do
  case "$app" in frontend|admin_panel) ;; *) echo "Unknown app: $app" >&2; false ;; esac
  candidate="$upload/$app"
  test -d "$app" && test ! -L "$app"
  test -s "$candidate/.next/BUILD_ID"
  test "$(head -n 1 "$candidate/.release-sha")" = "$sha"
  runtime_version="$(cd "$candidate" && node -p 'require("./node_modules/next/package.json").version')"
  test "$runtime_version" = "$(sed -n '2p' "$candidate/.release-sha")"
  test "$runtime_version" = "$(cd "$candidate" && node -p 'require("./package.json").dependencies.next')"
  test ! -d "$candidate/.next/node_modules"

  # Carry environment, PM2 config and server-managed files into the new tree.
  # Avoid copying build artifacts and private runtime packages from the live tree.
  rsync -a --ignore-existing --exclude=/.next --exclude=/node_modules --exclude=/.release-sha "$app/" "$candidate/"
  test -f "$candidate/.env.production"
done

probe() {
  local url="$1" host="$2" expected="$3" status
  status="$(curl -sS --max-time 8 -H "Host: $host" -H 'X-Forwarded-Proto: https' \
    -o "$check_dir/response" -w '%{http_code}' "$url")" || return 1
  [[ "$status" = "$expected" ]] || return 1
  ! grep -qE 'Application error: a (client|server)-side exception|Expected clientReferenceManifest' "$check_dir/response"
}

for app in "$@"; do
  moving_candidate="$app"
  mv "$app" "$upload/$app.rollback"
  mv "$upload/$app" "$app"
  switched+=("$app")
  moving_candidate=''
  pm2 restart "$(process_name "$app")" >/dev/null

  healthy=0
  for ((attempt=1; attempt<=12; attempt++)); do
    if [[ "$app" = frontend ]]; then
      domain=energetische-massage-bonn.de
      origin=http://127.0.0.1:3055
      if probe "$origin/de" "$domain" 200 &&
        probe "$origin/de/blog/darmreinigung-darmgesundheit" "$domain" 200 &&
        probe "$origin/de/services/energetische-entspannungsmassage" "$domain" 200 &&
        probe "$origin/sitemap.xml" "$domain" 200 &&
        grep -q '/de/gutschein' "$check_dir/response"; then
        healthy=1
      fi
    else
      origin=http://127.0.0.1:3056
      if probe "$origin/auth/login" 127.0.0.1 200 &&
        probe "$origin/admin" 127.0.0.1 200 &&
        probe "$origin/admin/dashboard" 127.0.0.1 200; then
        healthy=1
      fi
    fi
    [[ "$healthy" = 1 ]] && break
    sleep 2
  done
  [[ "$healthy" = 1 ]] || { echo "Health check failed for $app" >&2; false; }
  echo "$app healthy"
done

trap - ERR
for app in "${switched[@]}"; do
  rm -rf -- "$previous/$app"
  mv "$upload/$app.rollback" "$previous/$app"
done
rmdir "$upload"
