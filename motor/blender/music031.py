# 031 · Jardín del Turia · música con instrumentos grabados (piano, vibráfono y colchón), sin efectos de sonido. uso: music031.py SALIDA.wav
# Distinta de las anteriores: vals lento (3/4, 84 pulsos) con dos partes que siguen la historia:
#   la riada, el Plan Sur y la autopista en re menor (Rem – Sib – Solm – La), y desde los vecinos (s. 20) fa mayor (Fa – Do – Rem – Sib – Do).
# Piano de vals (bajo en la parte fuerte y acorde en las dos débiles), vibráfono suelto en la parte mayor y colchón suave debajo.
# Continua, sin golpes en los cambios de plano. El último acorde (Fa mayor con novena) se toca una vez y se deja apagar: sin corte final.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '32')); BPM = 84.0; B = 60 / BPM; PASO = 3 * B
GIRO = 20.0                                                                       # a partir de aquí, modo mayor (los vecinos y el jardín)
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
#        bajo           acorde (partes débiles)        colchón            vibráfono (nota suelta)
MEN = [('D2', ['F3', 'A3', 'D4'], ['D3', 'A3'], None),                           # Rem
       ('A#1', ['F3', 'A#3', 'D4'], ['A#2', 'F3'], None),                        # Sib
       ('G1', ['G3', 'A#3', 'D4'], ['G2', 'D3'], None),                          # Solm
       ('A1', ['E3', 'A3', 'C#4'], ['A2', 'E3'], None)]                          # La
MAY = [('F2', ['F3', 'A3', 'C4'], ['F3', 'C4'], 'A5'),                           # Fa
       ('E2', ['G3', 'C4', 'E4'], ['C3', 'G3'], 'G5'),                           # Do/Mi
       ('D2', ['F3', 'A3', 'D4'], ['D3', 'A3'], 'F5'),                           # Rem
       ('A#1', ['F3', 'A#3', 'D4'], ['A#2', 'F3'], 'D5'),                        # Sib
       ('C2', ['E3', 'G3', 'C4'], ['C3', 'G3'], 'E5')]                           # Do
FINAL = ('F1', ['F3', 'A3', 'C4', 'G4'], ['F2', 'C3', 'A3'], 'A5')
CH = []; t = 0.0; i = j = 0
while t < DUR - 0.5:
    if t + PASO >= DUR - 3.2: CH.append((t, FINAL)); break
    if t < GIRO - 0.01: CH.append((t, MEN[i % 4])); i += 1
    else: CH.append((t, MAY[j % 5])); j += 1
    t += PASO
    if t < GIRO < t + PASO * 0.5: t = GIRO                                         # el cambio de modo cae justo en el s. 20
fin = lambda k: min(DUR, CH[k + 1][0] if k + 1 < len(CH) else DUR)
ULT = len(CH) - 1
piano, vib = samples.inst('piano'), samples.inst('vibraphone')
bj = m.track('bajo', level=-23, sends={'hall': -11})
ac = m.track('acordes', level=-27, sends={'room': -10, 'hall': -11}, pan=0.06)
vb = m.track('vib', level=-27, sends={'hall': -9}, pan=-0.12)
for k, (t0, (b, c, _, v)) in enumerate(CH):
    if k == ULT:                                                                   # cierre: todo junto una vez y se deja sonar
        bj.add(piano.play(b, dur=B * 9, vel=0.32), t0)
        for q, x in enumerate(c): ac.add(piano.play(x, dur=B * 9, vel=0.2), t0 + 0.3 + 0.03 * q)
        vb.add(vib.play(v, vel=0.2), t0 + 0.9)
        continue
    bj.add(piano.play(b, dur=B * 1.6, vel=0.36), t0)
    for beat in (1, 2):
        for q, x in enumerate(c): ac.add(piano.play(x, dur=B * 0.8, vel=0.16 + 0.03 * (beat == 1)), t0 + beat * B + 0.008 * q)
    if v and k % 2 == 0: vb.add(vib.play(v, vel=0.2), t0 + 0.02)
pad = m.track('pad', level=-31, sends={'hall': -7})
for k, (t0, (_, _, col, _)) in enumerate(CH): pad.add(synth.pad(col, (fin(k) - t0 + 1.0) if k < ULT else max(1.0, DUR - t0 - 1.2), 0.6, 'air'), t0)
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
