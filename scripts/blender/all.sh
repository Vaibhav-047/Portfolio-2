#!/bin/sh
# Every scene and sprite: scripts/blender/all.sh <work folder>
cd "$(dirname "$0")" || exit 1
B=/Applications/Blender.app/Contents/MacOS/Blender
for k in forge archive dojo temple battlement tower waterfall bamboo harbor beacon final map duel; do ./scene.sh $k "$1/p" 100 160; done
./scene.sh forge "$1/p" 100 160 off; ./scene.sh tower "$1/p" 100 160 flash; ./scene.sh tower "$1/p" 100 160 clear
MOON=.5,.5,.26 "$B" -b --factory-startup -P sky.py -- "$1/p/moon.png" >/dev/null 2>&1
mkdir -p "$1/s"
for x in "hero guard" "hero attack" "hero deflect" "hero stand" "hero jump" "hero grapple" "hero leap" "hero run0" "hero run1" "hero run2" "hero run3" "hero run4" "hero run5" "hero run6" "hero run7" "foe idle" "foe windup" "foe strike" "foe recover" "foe stagger"; do
  set -- "$1" $x
  "$B" -b --factory-startup -P fighter.py -- $2 $3 "$1/s/$2-$3.exr" 96 2>&1 | grep -E "Error"
  "$B" -b --factory-startup -P sprite.py -- "$1/s/$2-$3.exr" "$1/s/$2-$3.png" 1.5 2>&1 | grep Error
done
echo done
