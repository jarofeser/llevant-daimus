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
# sello de versión para que los navegadores no mezclen archivos de versiones distintas
cd ..
M=$(cksum < map.json | cut -d' ' -f1)
sed -i "s/fetch('map.json[^']*')/fetch('map.json?v=$M')/" js/game.js
V=$(cat js/*.js | cksum | cut -d' ' -f1)
sed -i "s#src=\"js/\([a-z]*\)\.js[^\"]*\"#src=\"js/\1.js?v=$V\"#g" index.html
