# 028: navegador sin pantalla y three.js (como 024) y los datos del Algarrobico: MDT05 del IGN, OpenStreetMap y el calco del hotel -> motor/web/v028.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v028_build.py .
