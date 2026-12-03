# 027: navegador sin pantalla y three.js (como 024) y el trazado real de El Quiñón: datos/sesena/osm.json (OpenStreetMap) -> motor/web/v027.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v027_build.py .
