#!/usr/bin/env bash
# plan master führt zwei Gitlinks, die der Fitness-Build liest:
#   training/6pack          -> Vital-OS/6pack-dev (catalogContent.mjs)
#   vendor/free-exercise-db -> yuhonas/free-exercise-db (dist/exercises.json)
# Ein flacher `git clone` lässt beide leer. Kein --recursive auf vitalos:
# journal pinnt private aos-*. Beide Ziele sind öffentlich; extraheader des
# vitalos-Checkouts würde auf ihnen 404 liefern.
set -euo pipefail
plan="${1:?Pfad zum plan-Checkout}"
if [[ ! -e "$plan/.git" ]]; then
  echo "::error::init-plan-gitlinks: ${plan} ist kein Git-Checkout" >&2
  exit 1
fi

init_gitlink() {
  local rel="$1" marker="$2" mode
  mode="$(git -C "$plan" ls-tree HEAD -- "$rel" | awk '{print $1}')"
  if [[ "$mode" == "160000" ]]; then
    git -C "$plan" -c http.https://github.com/.extraheader= submodule update --init --depth 1 -- "$rel"
  fi
  if [[ ! -e "$plan/$rel/$marker" ]]; then
    echo "::error::${plan}/${rel}/${marker} fehlt." >&2
    exit 1
  fi
}

init_gitlink training/6pack catalogContent.mjs
init_gitlink vendor/free-exercise-db dist/exercises.json
