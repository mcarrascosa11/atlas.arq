# 036 · la escena lee los tiempos de los textos: así, si la voz obliga a mover una frase, basta con cambiar textos036.json. uso: v036_build.py RAIZ
import json, sys
R = sys.argv[1]; T = json.load(open(f'{R}/motor/blender/textos036.json'))['textos']
t = [x[0] for x in T] + [T[-1][1]]; json.dump({'t': t}, open(f'{R}/motor/web/v036t.json', 'w')); print('v036t.json', t)
