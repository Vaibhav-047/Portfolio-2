#!/bin/sh
# Renders and grades one scene: scripts/blender/scene.sh <scene> <work folder> [percent] [samples] [variant]
cd "$(dirname "$0")" || exit 1
B=/Applications/Blender.app/Contents/MacOS/Blender
case $1 in
  dojo) L=dawn M=.30,.22,.05;; battlement) L=dusk M=.66,.40,.055;; temple) L=snow M=.30,.20,.04;; waterfall) L=dawn M=.30,.06,.02;; bamboo) L=dawn M=.30,.06,.02;;
  beacon) L=dusk M=.36,.46,.03;; final) L=night M=.50,.40,.11;; duel) L=night M=.50,.42,.12; export NOMOON=1;; harbor) L=night M=.62,.20,.055;; tower) L=night M=.22,.22,.05;; *) L=night M=.62,.30,.07;;
esac
export LIGHT=$L MOON=$M SUN=1
case $1 in forge|archive|map) ;; *) [ -f "$2/$1-sky.png" ] || { [ "$1" = temple ] && LIGHT=night; "$B" -b --factory-startup -P sky.py -- "$2/$1-sky.png" >/dev/null 2>&1; LIGHT=$L; };; esac
./place.sh "$1" $L $M "$2" "${3:-100}" "${4:-160}" $5 | grep -v Saved
"$B" -b --factory-startup -P post.py -- "$1" "$2" $5 2>&1 | grep -E "Error|post.py\", line"
