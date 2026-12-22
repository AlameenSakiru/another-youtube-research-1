#!/usr/bin/env bash
# Downloads the public-domain map layers and builds the relief maps. Safe to run again: finished files are skipped.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p ../build
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
for n in ne_50m_lakes ne_50m_rivers_lake_centerlines ne_10m_lakes ne_10m_rivers_lake_centerlines ne_10m_populated_places_simple; do [ -s "$n.geojson" ] || curl -fsSL --retry 4 -o "$n.geojson" "$NE/$n.geojson"; done
cd ..
world() { [ -s "data/$1.jpg" ] || node data/terrain.mjs "$1" -180 -80 180 83.5 4 $2; }
world world "" & world world_paper paper & world world_night night & world world_floor floor & wait
[ -s data/atlantic.elev ] || node data/terrain.mjs atlantic -78 33 0 48 7 3d floor iso500
region() { [ -s "data/$1.jpg" ] || node data/terrain.mjs "$@"; }
region tonga 175.5 -23.5 189 -15.5 8 floor & region redsea 24 6 66 36 6 floor & region baltic 4 52.5 34 67 6 floor & wait
region sahara -19 3 41 38.5 6 3d & region chad 7.5 6.5 26 23 8 3d & wait
[ -s data/sahara_green.jpg ] || node data/greensahara.mjs
[ -s data/mars.jpg ] || node data/mars.mjs
