# 030: navegador sin pantalla y three.js (como 024) y planta de Pruitt-Igoe calcada + calles de OpenStreetMap -> motor/web/v030.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v030_build.py .
