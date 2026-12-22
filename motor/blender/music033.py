# 033 · Sun Rock · música con instrumentos grabados (kalimba, arpa, piano y colchón), sin efectos de sonido. uso: music033.py SALIDA.wav
# Distinta de las anteriores: kalimba y arpa a 104 pulsos sobre la escala pentatónica de sol (la de buena parte de la música popular taiwanesa),
# con una maraca muy suave que entra con los trucos. Mi menor mientras hay duda (Mim – Do), y Sol – Re – Mim – Do cuando se explica cómo funciona.
# En el s. 30,6 (las cuentas) se queda en kalimba y colchón; en el 37 vuelve el arpa y en el 41,5 (la pregunta) queda un acorde suspendido que se apaga solo.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth, drums
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '47')); BPM = 104.0; B = 60 / BPM; COMPAS = 4 * B
TRUCOS, CUENTAS, SOBRA, FINAL = 9.2, 30.6, 37.0, 41.5
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
#        bajo   kalimba (corcheas)                                      arpa (negras)                 colchón
MIm = ('E2', ['E4', 'B4', 'G4', 'B4', 'D5', 'B4', 'G4', 'B4'], ['E3', 'B3', 'E4', 'G4'], ['E3', 'B3', 'G4'])
DO = ('C2', ['E4', 'G4', 'D4', 'G4', 'E4', 'G4', 'D5', 'G4'], ['C3', 'G3', 'D4', 'E4'], ['C3', 'G3', 'E4'])
SOL = ('G1', ['D4', 'G4', 'B4', 'G4', 'D5', 'B4', 'G4', 'B4'], ['G2', 'D3', 'B3', 'D4'], ['G2', 'D3', 'B3'])
RE = ('D2', ['D4', 'A4', 'E4', 'A4', 'D5', 'A4', 'E4', 'A4'], ['D3', 'A3', 'D4', 'E4'], ['D3', 'A3', 'E4'])
kal, arpa, piano = (samples.inst(n) for n in ('kalimba', 'harp', 'piano'))
kk = m.track('kalimba', level=-24, sends={'room': -12, 'hall': -11}, pan=-0.1); hh = m.track('arpa', level=-27, sends={'hall': -9}, pan=0.15)
bj = m.track('bajo', level=-25, sends={'hall': -12}); pd = m.track('pad', level=-32, sends={'hall': -7}); sh = m.track('maraca', level=-37, sends={'room': -10}, pan=0.2)
t, i, j = 0.0, 0, 0; AC = []
while t < FINAL - 0.4 * COMPAS:
    if t < TRUCOS - 0.3 or CUENTAS - 0.6 <= t < SOBRA - 0.6: ch = (MIm, DO)[i % 2]; i += 1; j = 0
    else: ch = (SOL, RE, MIm, DO)[j % 4]; j += 1
    AC.append((t, ch)); t += COMPAS
for k, (t0, (b, ka, ha, col)) in enumerate(AC):
    fin = AC[k + 1][0] if k + 1 < len(AC) else FINAL
    lleno = TRUCOS - 0.3 <= t0 < CUENTAS - 0.6 or t0 >= SOBRA - 0.6
    for n, x in enumerate(ka):
        tt = t0 + n * B / 2
        if tt >= fin - 0.02: break
        kk.add(kal.play(x, vel=(0.34 if n % 4 == 0 else 0.24) + (0.04 if lleno else 0)), tt)
        if lleno: sh.add(drums.shaker(vel=0.5 if n % 2 else 0.32, length=0.08), tt)
    if lleno:
        for n, x in enumerate(ha):
            if t0 + n * B < fin - 0.02: hh.add(arpa.play(x, vel=0.30), t0 + n * B)
    bj.add(piano.play(b, dur=COMPAS * 0.95, vel=0.32 if lleno else 0.25), t0)
    pd.add(synth.pad(col, fin - t0 + 0.8, 0.7, 'air'), t0)
bj.add(piano.play('C2', dur=B * 9, vel=0.30), FINAL)
for q, x in enumerate(['C3', 'G3', 'D4', 'G4', 'D5']): hh.add(arpa.play(x, vel=0.28), FINAL + 0.13 * q)
for q, x in enumerate(['G4', 'D5']): kk.add(kal.play(x, vel=0.24), FINAL + 1.4 + 0.58 * q)
pd.add(synth.pad(['C3', 'G3', 'D4'], max(1.0, DUR - FINAL - 0.8), 0.8, 'air'), FINAL)
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
