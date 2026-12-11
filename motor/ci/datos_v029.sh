# 029: navegador sin pantalla y three.js (como 024) y el entorno de Ginza de OpenStreetMap -> motor/web/v029.json (la torre se modela en la escena)
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v029_build.py .
