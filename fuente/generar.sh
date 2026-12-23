#!/bin/sh
# Regenera el juego a partir de las fuentes. Necesita python3 con shapely.
set -e
cd "$(dirname "$0")"
mkdir -p site/js
python3 post.py
python3 mk.py
cp site/index.html site/map.json ..
cp site/js/*.js ../js/
rm -rf site
