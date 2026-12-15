# 030 · Pruitt-Igoe · música con instrumentos grabados (piano y colchón), sin efectos de sonido. uso: music030.py SALIDA.wav
# Distinta de las anteriores: blues menor lento de piano (do menor, 72 pulsos), por San Luis: bajo de piano que camina a negras,
# acordes de la mano derecha en contratiempo, suaves, y una nota de blues (mi bemol / fa sostenido) que asoma de vez en cuando; colchón grave debajo.
# Sin batería ni golpes en los cambios de plano. El último acorde (do menor con novena) se toca una vez y se deja apagar: sin corte final.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '29')); BPM = 72.0; B = 60 / BPM; PASO = 4 * B
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
#        bajo que camina (4 negras)          acorde (mano derecha)            colchón
CIC = [(['C2', 'G2', 'A#2', 'G2'], ['D#3', 'G3', 'A#3', 'D4'], ['C3', 'G3']),        # Cm9
       (['F2', 'C3', 'D#3', 'C3'], ['G#3', 'C4', 'D#4', 'G4'], ['F2', 'C3']),        # Fm9
       (['C2', 'G2', 'A#2', 'G2'], ['D#3', 'G3', 'A#3', 'D4'], ['C3', 'G3']),        # Cm9
       (['G#1', 'D#2', 'G2', 'D#2'], ['C3', 'D#3', 'G3', 'A#3'], ['G#2', 'D#3']),    # Ab7
       (['G1', 'D2', 'F2', 'B1'], ['F3', 'G#3', 'B3', 'D4'], ['G2', 'D3'])]          # G7(b9)
FINAL = (['C2', 'G2'], ['D#3', 'G3', 'A#3', 'D4'], ['C3', 'G3'])
AZUL = {1: 'F#4', 3: 'D#5'}                                                         # notas de blues sueltas (por compás del ciclo)
CH = []; t = 0.0; k = 0
while t < DUR - 0.5:
    CH.append((t, k % 5, CIC[k % 5] if t + PASO < DUR - 3.2 else FINAL)); t += PASO; k += 1
    if CH[-1][2] is FINAL: break
fin = lambda i: min(DUR, CH[i + 1][0] if i + 1 < len(CH) else DUR)
ULT = len(CH) - 1
piano = samples.inst('piano')
bj = m.track('bajo', level=-23, sends={'hall': -12})
md = m.track('acordes', level=-27, sends={'room': -10, 'hall': -11}, pan=0.08)
for i, (t0, kk, (bajo, ac, _)) in enumerate(CH):
    if i == ULT:                                                                      # cierre: bajo y acorde juntos, una vez, y se dejan sonar
        for j, x in enumerate(bajo): bj.add(piano.play(x, dur=B * 8, vel=0.34), t0 + 0.012 * j)
        for j, x in enumerate(ac): md.add(piano.play(x, dur=B * 8, vel=0.22), t0 + 0.35 + 0.03 * j)
        continue
    for j, x in enumerate(bajo): bj.add(piano.play(x, dur=B * 0.95, vel=0.36 - 0.04 * (j % 2)), t0 + j * B)
    for b in (1.5, 3.5):                                                              # acordes en contratiempo, cortos y suaves
        for j, x in enumerate(ac): md.add(piano.play(x, dur=B * 0.7, vel=0.17 + 0.03 * (b == 1.5)), t0 + b * B + 0.01 * j)
    if kk in AZUL and i % 2 == 1: md.add(piano.play(AZUL[kk], dur=B * 1.5, vel=0.18), t0 + 2.5 * B)
pad = m.track('pad', level=-31, sends={'hall': -7})
for i, (t0, _, (_, _, col)) in enumerate(CH): pad.add(synth.pad(col, (fin(i) - t0 + 1.0) if i < ULT else max(1.0, DUR - t0 - 1.2), 0.6, 'air'), t0)
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
