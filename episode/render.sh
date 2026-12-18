#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export SAVE=1 WIDTH=${WIDTH:-648} SPP=${SPP:-7}
node art.mjs
for key in cell/{04-cell,03-corridor,06-food,01-campus,02-registration,07-payment,05-control} guard/{01-contract,02-watch,03-inside}; do
  if [[ $# -gt 0 && " $* " != *" $key "* ]]; then continue; fi
  if [[ "$key" = cell/05-control ]]; then .venv/bin/python feeds.py; fi
  echo "Rendering $key"
  blender -b -t "${THREADS:-4}" --python-exit-code 1 -P scene.py -- "$key" >"build/${key#*/}.log" 2>&1 || { tail -40 "build/${key#*/}.log"; exit 1; }
  .venv/bin/python denoise.py build/"$key"-*.png
done
if [[ $# = 0 ]]; then
  blender -b -t 4 --python-exit-code 1 -P verify.py
  .venv/bin/python sheets.py
fi
