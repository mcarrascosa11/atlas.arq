# 033: navegador sin pantalla y three.js (como 024) y el Sun Rock (volumen esquemático, 2.270 placas) con su entorno de OpenStreetMap -> motor/web/v033.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v033_build.py .
