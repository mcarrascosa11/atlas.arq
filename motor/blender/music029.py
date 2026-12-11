# 029 · Torre Cápsula Nakagin · música con instrumentos grabados (vibráfono, piano y colchón), sin efectos de sonido. uso: music029.py SALIDA.wav
# Distinta de las anteriores: re mayor a 96 pulsos con el «王道進行» (Solmaj7 – La7 – Fa#m7 – Si m7), la progresión más típica del pop japonés, por Tokio.
# Un vibráfono en corcheas que se repite como las cápsulas (piezas iguales en serie), piano grave con la octava de cada acorde y una nota aguda suelta, y un colchón suave.
# Continua, sin golpes en los cambios de plano. El último acorde (Re maj9) se toca una vez y se deja apagar: sin corte final.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '29')); BPM = 96.0; B = 60 / BPM; PASO = 4 * B
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
#        bajo (piano)       colchón                   vibráfono (corcheas)                 nota aguda (piano)
CIC = [(['G1', 'D2'], ['B2', 'D3', 'F#3'], ['B3', 'D4', 'F#4', 'A4', 'F#4', 'D4'], 'F#5'),
       (['A1', 'E2'], ['C#3', 'E3', 'G3'], ['C#4', 'E4', 'G4', 'B4', 'G4', 'E4'], 'E5'),
       (['F#1', 'C#2'], ['A2', 'C#3', 'E3'], ['A3', 'C#4', 'E4', 'A4', 'E4', 'C#4'], 'C#5'),
       (['B1', 'F#2'], ['D3', 'F#3', 'A3'], ['D4', 'F#4', 'A4', 'B4', 'A4', 'F#4'], 'D5')]
FINAL = (['D1', 'A1'], ['F#2', 'A2', 'C#3', 'E3'], ['D4', 'F#4', 'A4', 'C#5', 'E5'], 'A5')
CH = []; t = 0.0; k = 0
while t < DUR - 0.5:
    CH.append((t, CIC[k % 4] if t + PASO < DUR - 3.0 else FINAL)); t += PASO; k += 1
    if CH[-1][1] is FINAL: break
fin = lambda i: min(DUR, CH[i + 1][0] if i + 1 < len(CH) else DUR)
ULT = len(CH) - 1
piano, vib = samples.inst('piano'), samples.inst('vibraphone')
p = m.track('piano', level=-24, sends={'hall': -10})
for i, (t0, (bajo, _, _, alta)) in enumerate(CH):
    for j, x in enumerate(bajo): p.add(piano.play(x, dur=(fin(i) - t0 + 0.6) if i < ULT else B * 8, vel=0.40 if i < ULT else 0.30), t0 + 0.012 * j)
    if i % 2 == 1 or i == ULT: p.add(piano.play(alta, dur=B * 3 if i < ULT else B * 8, vel=0.20 if i < ULT else 0.18), t0 + (B * 2.5 if i < ULT else 0.9))
pad = m.track('pad', level=-30, sends={'hall': -7})
for i, (t0, (_, col, _, _)) in enumerate(CH): pad.add(synth.pad(col, (fin(i) - t0 + 1.0) if i < ULT else max(1.0, DUR - t0 - 1.2), 0.6, 'air'), t0)
vb = m.track('vib', level=-25, sends={'room': -12, 'hall': -13}, pan=-0.1)
for i, (t0, (_, _, arp, _)) in enumerate(CH):
    if i == ULT:                                                             # cierre: arpegio lento hacia arriba y se deja sonar
        for j, x in enumerate(arp): vb.add(vib.play(x, vel=0.26 - 0.03 * j), t0 + 0.25 + j * B / 2)
        continue
    t, j = t0, 0
    while t < fin(i) - 0.05: vb.add(vib.play(arp[j % len(arp)], vel=0.25 + 0.06 * (j % 4 == 0)), t); t += B / 2; j += 1
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
