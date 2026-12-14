#!/usr/bin/env bash
# Fetch the 26 CC0 Kenney models (Nature Kit + Fantasy Town Kit) that world.ts loads, plus the Fantasy Town colour atlas.
# kenney.nl is not reachable from locked-down cloud sandboxes, so this pulls them from a pinned GitHub mirror of the
# Kenney library (sparse, blob-filtered clone: only these files are downloaded). Assets are CC0 (kenney.nl).
# Usage: bash setup/fetch-kenney.sh [dest]   (default: remotion/public/bridge/kenney)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$ROOT/remotion/public/bridge/kenney}"
REPO="https://github.com/shorepine/kenney.git"
REV="3694c6879e487c108f55677be7dd2ca75b07cc3b"
NATURE="tree_oak tree_default tree_detailed tree_fat tree_cone plant_bushLarge plant_bushDetailed plant_bush flower_redA flower_yellowA flower_purpleA grass_large grass lily_large canoe"
TOWN="tree-high-round tree hedge lantern cart stall-red stall-green stall-bench banner-red banner-green windmill"
need=0
for n in $NATURE $TOWN; do [ -s "$DEST/$n.glb" ] || need=1; done
[ -s "$DEST/Textures/colormap.png" ] || need=1
if [ "$need" = 0 ]; then echo "kenney: all assets present in $DEST"; exit 0; fi
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git clone -q --filter=blob:none --no-checkout "$REPO" "$TMP/k"
cd "$TMP/k"
git checkout -q "$REV" -- $(for n in $NATURE; do echo "3d/nature/$n.glb"; done) $(for n in $TOWN; do echo "3d/fantasy-town/$n.glb"; done) 3d/fantasy-town/Textures/colormap.png LICENSE.txt
mkdir -p "$DEST/Textures"
for n in $NATURE; do cp "3d/nature/$n.glb" "$DEST/"; done
for n in $TOWN; do cp "3d/fantasy-town/$n.glb" "$DEST/"; done
cp 3d/fantasy-town/Textures/colormap.png "$DEST/Textures/"
cp LICENSE.txt "$DEST/LICENSE-mirror.txt"
echo "kenney: 26 models + colormap -> $DEST"
