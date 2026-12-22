# 034: navegador sin pantalla y three.js (como 024) y los tiempos de los textos para la escena -> motor/web/v034.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v034_build.py .
