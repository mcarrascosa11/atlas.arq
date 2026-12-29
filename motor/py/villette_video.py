# 036 · Parc de la Villette · fotogramas de la escena 3D (motor/web/vvillette.html, three.js) capturados con un navegador sin pantalla.
# Encaja en el modo «python» del render: deja PNG numerados y los títulos los pone después post032.py.
# uso: python3 villette_video.py -- ESCENA_JSON(no se usa) CARPETA F0 F1 [PORCENTAJE]   (F0 puede ser una lista: 45,142,...)
import asyncio, os, sys, subprocess, time, socket
from multiprocessing import Process
PAGE = 'vvillette.html'; FPS = 30
argv = sys.argv[sys.argv.index('--') + 1:]; OUT = argv[1]; os.makedirs(OUT, exist_ok=True)
FRAMES = [int(x) for x in argv[2].split(',')] if ',' in argv[2] else list(range(int(argv[2]), int(argv[3]) + 1))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); WEB = os.path.join(ROOT, 'motor', 'web')
SS = float(os.environ.get('SUPERMUESTREO', '2'))   # 2 = se dibuja a 2160x3840 y se reduce a 1080x1920
def reduce_(path):
    if SS <= 1: return
    from PIL import Image
    im = Image.open(path).convert('RGB').resize((1080, 1920), Image.LANCZOS); im.paste(im.crop((0, 1916, 1080, 1918)), (0, 1918)); im.save(path)   # la última fila sale oscura (borde del pase de tinta): se copia la de encima
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; NAV = int(os.environ.get('NAVEGADORES', 3))
async def trabajo(k, port):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=ARGS); pg = await br.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=SS)
        await pg.goto(f'http://127.0.0.1:{port}/{PAGE}'); await pg.wait_for_function('window.READY || window.ERR', timeout=300000)
        err = await pg.evaluate('window.ERR')
        if err: raise SystemExit('ERR ' + str(err))
        t0 = time.time(); n = 0
        for f in FRAMES[k::NAV]:
            await pg.evaluate(f'window.renderAt({f / FPS})'); await pg.screenshot(path=f'{OUT}/{f:05d}.tmp.png'); reduce_(f'{OUT}/{f:05d}.tmp.png'); os.replace(f'{OUT}/{f:05d}.tmp.png', f'{OUT}/{f:05d}.png'); n += 1
            if k == 0 and (n % 30 == 0 or len(FRAMES) <= 15): print(f'fotograma {min(n * NAV, len(FRAMES))}/{len(FRAMES)} · {time.time() - t0:.0f} s', flush=True)
        await br.close()
def lanza(k, port): asyncio.run(trabajo(k, port))
if __name__ == '__main__':
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=WEB, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
    try:
        ps = [Process(target=lanza, args=(k, port)) for k in range(min(NAV, len(FRAMES)))]
        for q in ps: q.start()
        for q in ps: q.join()
    finally: srv.terminate()
    falta = [f for f in FRAMES if not os.path.exists(f'{OUT}/{f:05d}.png')]
    print('Error: faltan fotogramas', len(falta)) if falta else print('vídeo ok', len(FRAMES)); sys.exit(1 if falta or any(q.exitcode for q in ps) else 0)
