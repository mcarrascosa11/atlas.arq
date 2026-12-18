# 032: navegador sin pantalla y three.js (como 024) y la Sagrada Família de OpenStreetMap (torres, planta, Eixample) -> motor/web/v032.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v032_build.py .
