#!/bin/sh
# One scene: scripts/blender/place.sh <scene> <light> <moon x,y,r> <work folder> [percent] [samples] [variant]
cd "$(dirname "$0")" || exit 1
B=/Applications/Blender.app/Contents/MacOS/Blender
export LIGHT=$2 MOON=$3
mkdir -p "$4"
"$B" -b --factory-startup -P places.py -- "$1" "$4/$1${7:+-$7}.exr" "${5:-100}" "${6:-160}" $7 > "$4/$1${7:+-$7}.log" 2>&1
grep -E "Error|places.py\", line|Saved" "$4/$1${7:+-$7}.log" | tail -4
