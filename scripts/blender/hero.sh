#!/bin/sh
# Every layer of one hero light: scripts/blender/hero.sh <night|dawn|dusk|snow> <work folder> [samples]
cd "$(dirname "$0")" || exit 1
B=/Applications/Blender.app/Contents/MacOS/Blender
export LIGHT=$1
mkdir -p "$2"
run() { "$B" -b --factory-startup -P "$@" 2>&1 | grep -E "Error|line [0-9]+, in"; }
run sky.py -- "$2/sky.png"
for k in far0 far1 far2 castle mid; do run land.py -- $k "$2/$k.exr" 100 "${3:-128}"; done
for k in fore sit; do run fore.py -- $k "$2/$k.exr" 100 "${3:-128}"; done
run comp.py -- "$2"
