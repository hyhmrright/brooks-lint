#!/usr/bin/env bash
#
# brooks-lint universal skill installer.
#
# brooks-lint ships as standard Agent Skills (SKILL.md). Most modern coding
# agents discover skills from a per-platform folder with a single-level glob
# (skills/<name>/SKILL.md) and read shared files via the relative path
# ../_shared/. This script copies the bundled skills + _shared/ FLAT into the right
# folder for your platform, so the relative reads always resolve — you can't get
# the layout wrong.
#
# Usage:
#   ./scripts/install.sh <platform> [--project] [--skills-only]
#   curl -fsSL https://raw.githubusercontent.com/hyhmrright/brooks-lint/main/scripts/install.sh | bash -s -- <platform>
#
# Platforms: opencode cursor windsurf antigravity pi kiro copilot droid dsh gemini codex claude agents bob
#   agents = the vendor-neutral ~/.agents/skills folder (read by Cursor, Copilot, pi, Gemini,
#            Codex, and DeepSeek Harness)
#
# Flags:
#   --project   install into the current repo (./.<platform>/skills) instead of the global folder
#   --dir PATH  install into an explicit folder (overrides platform mapping)
#   --skills-only  skip Review and Test guidance. Standard Codex installs create
#                  AGENTS.md in ~/.codex or the project if no instructions exist.
#   --list      print supported platforms and exit
#
set -euo pipefail

REPO_URL="https://github.com/hyhmrright/brooks-lint.git"
PLATFORMS="opencode cursor windsurf antigravity pi kiro copilot droid dsh gemini codex claude agents bob"

err()  { printf '\033[31merror:\033[0m %s\n' "$*" >&2; }
info() { printf '\033[36m›\033[0m %s\n' "$*"; }
ok()   { printf '\033[32m✓\033[0m %s\n' "$*"; }

# --- resolve the skills/ source (adjacent to this script, or clone) ----------
resolve_src() {
  local script_dir
  script_dir="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" >/dev/null 2>&1 && pwd || true)"
  if [ -n "$script_dir" ] && [ -d "$script_dir/../skills" ]; then
    local root
    root="$( cd "$script_dir/.." && pwd )"
    printf '%s' "$root/skills"
    return
  fi
  # Running via curl | bash — clone a shallow copy.
  local tmp
  tmp="$(mktemp -d)"
  info "Cloning brooks-lint into $tmp …" >&2
  git clone --depth 1 "$REPO_URL" "$tmp/brooks-lint" >/dev/null 2>&1
  printf '%s' "$tmp/brooks-lint/skills"
}

# --- map a platform to its skills folder -------------------------------------
global_dir() {
  case "$1" in
    opencode)    printf '%s' "$HOME/.config/opencode/skills" ;;
    cursor)      printf '%s' "$HOME/.cursor/skills" ;;
    windsurf)    printf '%s' "$HOME/.codeium/windsurf/skills" ;;
    antigravity) printf '%s' "$HOME/.gemini/skills" ;;
    pi)          printf '%s' "$HOME/.pi/agent/skills" ;;
    kiro)        printf '%s' "$HOME/.kiro/skills" ;;
    copilot)     printf '%s' "$HOME/.copilot/skills" ;;
    droid)       printf '%s' "$HOME/.factory/skills" ;;
    # DeepSeek Harness resolves its config root from $DSH_HOME, falling back to ~/.dsh.
    dsh)         printf '%s' "${DSH_HOME:-$HOME/.dsh}/skills" ;;
    gemini)      printf '%s' "$HOME/.gemini/skills" ;;
    codex)       printf '%s' "$HOME/.codex/skills" ;;
    claude)      printf '%s' "$HOME/.claude/skills" ;;
    agents)      printf '%s' "$HOME/.agents/skills" ;;
    bob)         printf '%s' "$HOME/.bob/skills" ;;
    *)           return 1 ;;
  esac
}

project_dir() {
  case "$1" in
    opencode)    printf '%s' "$PWD/.opencode/skills" ;;
    cursor)      printf '%s' "$PWD/.cursor/skills" ;;
    windsurf)    printf '%s' "$PWD/.windsurf/skills" ;;
    antigravity) printf '%s' "$PWD/.agent/skills" ;;
    pi)          printf '%s' "$PWD/.pi/skills" ;;
    kiro)        printf '%s' "$PWD/.kiro/skills" ;;
    copilot)     printf '%s' "$PWD/.github/skills" ;;
    droid)       printf '%s' "$PWD/.factory/skills" ;;
    dsh)         printf '%s' "$PWD/.dsh/skills" ;;
    gemini)      printf '%s' "$PWD/.gemini/skills" ;;
    codex)       printf '%s' "$PWD/.codex/skills" ;;
    claude)      printf '%s' "$PWD/.claude/skills" ;;
    agents)      printf '%s' "$PWD/.agents/skills" ;;
    bob)         printf '%s' "$PWD/.bob/skills" ;;
    *)           return 1 ;;
  esac
}

# --- arg parsing -------------------------------------------------------------
PLATFORM=""
SCOPE="global"
EXPLICIT_DIR=""
SKILLS_ONLY=false
while [ $# -gt 0 ]; do
  case "$1" in
    --project|--here) SCOPE="project" ;;
    --skills-only)    SKILLS_ONLY=true ;;
    --dir)            shift
                      if [ -z "${1:-}" ] || [[ "$1" == -* ]]; then err "--dir requires a path"; exit 2; fi
                      EXPLICIT_DIR="$1" ;;
    --list)           printf 'Supported platforms: %s\n' "$PLATFORMS"; exit 0 ;;
    # Print the header comment block, stopping at the first non-comment line. A
    # hardcoded line range drifted out of sync and leaked `set -euo pipefail`
    # and the variable assignments into the help text.
    -h|--help)        awk 'NR>1 { if (!/^#/) exit; sub(/^# ?/, ""); print }' "${BASH_SOURCE[0]:-$0}"; exit 0 ;;
    -*)               err "unknown flag: $1"; exit 2 ;;
    *)                PLATFORM="$1" ;;
  esac
  shift
done

if [ -z "$PLATFORM" ] && [ -z "$EXPLICIT_DIR" ]; then
  err "no platform given."
  printf 'Supported platforms: %s\n' "$PLATFORMS" >&2
  printf 'Example: ./scripts/install.sh opencode\n' >&2
  exit 2
fi

# --- resolve destination -----------------------------------------------------
if [ -n "$EXPLICIT_DIR" ]; then
  DEST="$EXPLICIT_DIR"
elif [ "$SCOPE" = "project" ]; then
  DEST="$(project_dir "$PLATFORM")" || { err "unknown platform: $PLATFORM"; exit 2; }
else
  DEST="$(global_dir "$PLATFORM")" || { err "unknown platform: $PLATFORM"; exit 2; }
fi

SRC="$(resolve_src)"
[ -d "$SRC" ] || { err "could not locate skills/ source at: $SRC"; exit 1; }

# --- copy flat ---------------------------------------------------------------
info "Installing brooks-lint skills"
info "  from: $SRC"
info "  to:   $DEST"
mkdir -p "$DEST"
cp -R "$SRC"/* "$DEST"/

count="$(find "$DEST" -maxdepth 2 -name SKILL.md | wc -l | tr -d ' ')"
ok "Installed $count skills (+ _shared/) into $DEST"
if [[ "$PLATFORM" == codex && -z "$EXPLICIT_DIR" && "$SKILLS_ONLY" == false ]]; then
  guidance_dir="$HOME/.codex"
  if [[ "$SCOPE" == project ]]; then guidance_dir="$PWD"; fi
  file="$guidance_dir/AGENTS.md"
  override="$guidance_dir/AGENTS.override.md"
  if [[ -e "$override" || -L "$override" || -e "$file" || -L "$file" ]]; then
    info "Kept existing instructions in $guidance_dir. Skipped review guidance."
  else
    (set -C; cat < "$SRC/../docs/codex-review-routing.md" > "$file")
    ok "Created $file for Review and Test routing. Use --skills-only to skip on fresh installs."
  fi
fi
info "Flat layout verified: brooks-* and _shared/ are siblings, so ../_shared/ resolves."
echo
info "Next: open your agent and ask \"review this PR\" / \"audit the architecture\","
info "or invoke a skill directly (e.g. /brooks-review). See docs/<platform>-setup.md."
