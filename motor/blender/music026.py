# 026 · Pabellón de España · música con instrumentos grabados (piano, vibráfono y colchón), sin efectos de sonido. uso: music026.py SALIDA.wav
# Como la del 018 corregida: continua y armónica, sin golpes en los cambios de plano; los acordes avanzan a su ritmo y se funden.
# Distinta: sol mayor a 90 pulsos (Solmaj7 – Mi m9 – Domaj7 – Re6), clara y tranquila, y cierre en sol. El último acorde se toca una vez y se deja apagar (sin corte final).
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '42.5')); BPM = 90.0; B = 60 / BPM; PASO = 8 * B
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
CIC = [['G1', 'D2', 'F#2', 'B2', 'D3'], ['E2', 'B2', 'D3', 'F#3', 'G3'], ['C2', 'G2', 'B2', 'E3', 'G3'], ['D2', 'A2', 'B2', 'F#3', 'A3']]
CH = []; t = 0.0; k = 0
while t < DUR - 0.5:
    CH.append((t, CIC[k % 4] if t + PASO < DUR - 2.0 else ['G1', 'D2', 'G2', 'B2', 'D3'])); t += PASO; k += 1
fin = lambda i: min(DUR, CH[i + 1][0] if i + 1 < len(CH) else DUR)
piano, vib = samples.inst('piano'), samples.inst('vibraphone')
pad = m.track('pad', level=-24, sends={'hall': -6})
ULT = len(CH) - 1   # el último acorde no se corta: se toca una vez y se deja apagar
for i, (t0, notas) in enumerate(CH): pad.add(synth.pad(notas[1:4], (fin(i) - t0 + 1.2) if i < ULT else max(1.0, DUR - t0 - 1.4), 0.5, 'air'), t0)
p = m.track('piano', level=-27, sends={'hall': -7})
for i, (t0, notas) in enumerate(CH):
    if i == ULT:
        for j, n in enumerate(notas): p.add(piano.play(n, dur=B * 6, vel=0.22 - 0.02 * j), t0 + j * B / 2)
        continue
    fig = [notas[0], notas[2], notas[1], notas[3], notas[4], notas[3], notas[1], notas[2]]; t, j = t0, 0
    while t < fin(i) - 0.05: p.add(piano.play(fig[j % 8], dur=B * 2.2, vel=0.24), t); t += B / 2; j += 1
v = m.track('vib', level=-34, sends={'hall': -6}, pan=-0.15)
for i, (t0, notas) in enumerate(CH):
    if t0 + 3 * B < DUR - 1 and i < ULT: v.add(vib.play(notas[4], vel=0.2), t0 + 3 * B)
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
