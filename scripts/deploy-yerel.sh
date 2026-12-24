#!/usr/bin/env bash
# Build the committed Next applications on a worker computer (lola-site-derle). The VPS only swaps ready releases.
# APPS="frontend admin_panel" BUILD_ONLY=1 STAGE_DIR=/tmp/konig-release bash scripts/deploy-yerel.sh
# APPS="frontend admin_panel" DEPLOY_ONLY=1 STAGE_DIR=/tmp/konig-release bash scripts/deploy-yerel.sh
export LC_ALL=C
set -Eeuo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
node "$repo/scripts/derleme-kilidi.mjs"
host="${DEPLOY_SERVER:?DEPLOY_SERVER gerekli (ssh adi)}"
remote=/var/www/vps-guezel/konigsmassage
read -r -a apps <<<"${APPS:-frontend admin_panel}"
declare -A selected
for app in "${apps[@]}"; do
  case "$app" in frontend|admin_panel) ;; *) echo "Unknown application: $app" >&2; exit 1 ;; esac
  [[ -z "${selected[$app]:-}" ]] || { echo "Duplicate application: $app" >&2; exit 1; }
  selected[$app]=1
done
(("${#apps[@]}" > 0))
sha="$(git -C "$repo" rev-parse --verify "${DEPLOY_REF:-HEAD}^{commit}")"
umask 077
if [[ -n "${STAGE_DIR:-}" ]]; then
  mkdir -p "$STAGE_DIR"
  stage="$(realpath "$STAGE_DIR")"
else
  stage="$(mktemp -d /tmp/konig-release.XXXXXXXX)"
fi
case "$stage" in /tmp/konig-release.*|/tmp/konig-release|"$HOME"/tmp/konig-release) ;; *) echo "Use a /tmp/konig-release or ~/tmp/konig-release staging directory" >&2; exit 1 ;; esac

if [[ "${DEPLOY_ONLY:-0}" != 1 ]]; then
  source_dir="$(mktemp -d "$stage/source.XXXXXX")"
  trap 'rm -rf -- "$source_dir"' EXIT
  git -C "$repo" archive "$sha" scripts "${apps[@]}" | tar -x -C "$source_dir"
  site="$(ssh -o BatchMode=yes "$host" "sed -nE 's/^NEXT_PUBLIC_SITE_URL=\"?(https:[^\" ]+[^\"\/ ]).*/\1/p' '$remote/frontend/.env.production' | tail -n 1")"
  jobs=()
  for app in "${apps[@]}"; do
    mkdir -p "$stage/$app"
    rm -f "$stage/$app/.release-sha"
    rsync -a --delete --exclude=/.next "$source_dir/$app/" "$stage/$app/"
    # Pages read the API while building; the worker reaches it through the public site address.
    (cd "$repo" && YALNIZ_DERLE=1 DERLEME_KOPYASI="$stage" lola-site-derle "$host" "$remote" "$sha" "$app/.next" .next-yeni \
      --genel "8093=$site" -- 'export NEXT_TELEMETRY_DISABLED=1; bun run build && rm -rf .next/diagnostics && node -p "require(\"next/package.json\").version" >.next/next-version') &
    jobs+=($!)
  done
  failed=0; for j in "${jobs[@]}"; do wait "$j" || failed=1; done
  [[ "$failed" = 0 ]] || { echo "Build failed, server unchanged" >&2; exit 1; }
  for app in "${apps[@]}"; do
    runtime="$stage/runtime-$app"
    mkdir -p "$runtime"
    cp "$stage/$app/package.json" "$stage/$app/bun.lock" "$runtime/"
    (cd "$runtime" && bun install --production --frozen-lockfile --ignore-scripts)
    build_version="$(cat "$stage/$app/.next/next-version")"
    runtime_version="$(cd "$runtime" && node -p 'require("next/package.json").version')"
    [[ "$build_version" = "$runtime_version" ]]
    (cd "$runtime" && node -e 'require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }))')
    [[ -s "$stage/$app/.next/BUILD_ID" ]]
    # Both builds use webpack. Refuse artifacts with machine-local externals.
    [[ ! -d "$stage/$app/.next/node_modules" ]]
    printf '%s\n%s\n' "$sha" "$build_version" >"$stage/$app/.release-sha"
  done
fi
for app in "${apps[@]}"; do
  [[ "$(head -n 1 "$stage/$app/.release-sha")" = "$sha" ]]
done
if [[ "${BUILD_ONLY:-0}" = 1 ]]; then
  echo "Local builds ready at $stage for $sha"
  exit 0
fi

"$repo/../../calisma-plani/yayin-kapisi" "${LOLA_ARAC:?LOLA_ARAC gerekli}" "$host"
free_kib="$(ssh -o BatchMode=yes "$host" 'df -Pk / | awk "NR==2 {print \$4}"')"
[[ "$free_kib" =~ ^[0-9]+$ && "$free_kib" -ge 3145728 ]] || { echo "VPS needs at least 3 GiB free" >&2; exit 1; }
release="${sha:0:12}-$(date +%s)-$$"
ssh -o BatchMode=yes "$host" "mkdir -m 700 '$remote/.release-upload-$release'"
for app in "${apps[@]}"; do
  target="$host:$remote/.release-upload-$release/$app/"
  ssh -o BatchMode=yes "$host" "mkdir -m 700 '$remote/.release-upload-$release/$app'"
  rsync -az "$stage/$app/.next" "$stage/$app/public" "$stage/$app"/next.config.* \
    "$stage/$app/package.json" "$stage/$app/.release-sha" "$stage/runtime-$app/node_modules" "$target"
done

ssh -o BatchMode=yes "$host" bash -s -- "$release" "$sha" "${apps[@]}" <"$repo/scripts/sunucuda-yayin-gecisi.sh"
echo "Deployed $sha"
