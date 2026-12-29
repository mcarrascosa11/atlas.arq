# 036: navegador sin pantalla y three.js (como 024), el plano de La Villette (datos/villette/osm.json -> motor/web/v036.json) y los tiempos de los textos (motor/web/v036t.json)
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v036_build.py .
python3 motor/scripts/v036_tiempos.py .
