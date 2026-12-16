# 031: navegador sin pantalla y three.js (como 024) y el Turia de OpenStreetMap (cauce viejo y nuevo, edificios, puentes, costa) -> motor/web/v031.json
set -e
bash motor/ci/datos_v024.sh
python3 motor/scripts/v031_build.py .
