# 028 · El Algarrobico · música con instrumentos grabados (marimba, piano y colchón), sin efectos de sonido. uso: music028.py SALIDA.wav
# Distinta de las anteriores: cadencia andaluza en la menor (La m – Sol – Fa – Mi) a 92 pulsos, por Almería: marimba en tresillos que ondula como el mar,
# piano grave solo con la octava de cada acorde y un colchón suave. Continua, sin golpes en los cambios de plano.
# El último acorde (Mi mayor, el reposo frigio de la cadencia) se toca una vez y se deja apagar: sin corte final.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '42.5')); BPM = 92.0; B = 60 / BPM; PASO = 4 * B
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
CIC = [['A1', 'E2', 'A2', 'C3', 'E3'], ['G1', 'D2', 'G2', 'B2', 'D3'], ['F1', 'C2', 'F2', 'A2', 'C3'], ['E1', 'B1', 'E2', 'G#2', 'B2']]
FINAL = ['E1', 'B1', 'E2', 'G#2', 'B2', 'E3']
CH = []; t = 0.0; k = 0
while t < DUR - 0.5:
    CH.append((t, CIC[k % 4] if t + PASO < DUR - 3.0 else FINAL)); t += PASO; k += 1
    if CH[-1][1] is FINAL: break
fin = lambda i: min(DUR, CH[i + 1][0] if i + 1 < len(CH) else DUR)
ULT = len(CH) - 1
piano, mar = samples.inst('piano'), samples.inst('marimba')
p = m.track('piano', level=-24, sends={'hall': -10})                        # octava grave de cada acorde
for i, (t0, n) in enumerate(CH):
    for j, x in enumerate(n[:2]): p.add(piano.play(x, dur=(fin(i) - t0 + 0.6) if i < ULT else B * 8, vel=0.40 if i < ULT else 0.30), t0 + 0.012 * j)
pad = m.track('pad', level=-30, sends={'hall': -7})
for i, (t0, n) in enumerate(CH): pad.add(synth.pad(n[2:5], (fin(i) - t0 + 1.0) if i < ULT else max(1.0, DUR - t0 - 1.2), 0.6, 'air'), t0)
ma = m.track('marimba', level=-25, sends={'room': -12, 'hall': -14}, pan=0.1)   # tresillos que suben y bajan, una ola por acorde
for i, (t0, n) in enumerate(CH):
    up = [n[2], n[3], n[4], n[3]]
    if i == ULT:                                                             # cierre: arpegio lento hacia arriba y se deja sonar
        for j, x in enumerate(n[2:]): ma.add(mar.play(x, vel=0.26 - 0.03 * j), t0 + 0.3 + j * B / 2)
        continue
    t, j = t0, 0
    while t < fin(i) - 0.05: ma.add(mar.play(up[j % 4], vel=0.27 + 0.07 * (j % 3 == 0)), t); t += B / 3; j += 1
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
