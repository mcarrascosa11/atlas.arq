# 032 · ¿Cuánto de la Sagrada Família llegó a ver Gaudí? · música con instrumentos grabados (marimba, piano y colchón), sin efectos de sonido.
# uso: music032.py SALIDA.wav   (MUSIC_DUR en segundos; por defecto 50)
# Pulso de marimba en corcheas a 96 pulsos, en la menor (Lam – Fa – Do – Sol), que acompaña la historia sin golpes en los cambios de plano.
# En el s. 30 (la obra sigue y crece hasta los 172,5 m) entran el bajo de piano y un colchón más abierto y la armonía sube (Fa – Sol – Lam – Do).
# En el s. 43 (la pregunta final) todo se queda en un acorde suspendido (Fa con novena y sin tercera) que se deja apagar: la pregunta queda abierta.
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'))
from mg import mg
from mgaudio import samples, synth
OUTW = sys.argv[1]; DUR = float(os.environ.get('MUSIC_DUR', '50')); BPM = 96.0; B = 60 / BPM; COMPAS = 4 * B
SUBE, FINAL = 30.0, 43.0
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
#        bajo     arpegio de marimba (corcheas)                     colchón
A = [('A1', ['A3', 'C4', 'E4', 'C4', 'A3', 'E4', 'C4', 'E4'], ['A2', 'E3', 'C4']),      # Lam
     ('F1', ['F3', 'A3', 'C4', 'A3', 'F3', 'C4', 'A3', 'C4'], ['F2', 'C3', 'A3']),      # Fa
     ('C2', ['E3', 'G3', 'C4', 'G3', 'E3', 'C4', 'G3', 'C4'], ['C3', 'G3', 'E4']),      # Do
     ('G1', ['D3', 'G3', 'B3', 'G3', 'D3', 'B3', 'G3', 'B3'], ['G2', 'D3', 'B3'])]      # Sol
Bp = [('F1', ['F3', 'A3', 'C4', 'E4', 'C4', 'A3', 'C4', 'E4'], ['F2', 'C3', 'A3', 'E4']),   # Fa maj7
      ('G1', ['G3', 'B3', 'D4', 'G4', 'D4', 'B3', 'D4', 'G4'], ['G2', 'D3', 'B3', 'D4']),   # Sol
      ('A1', ['A3', 'C4', 'E4', 'A4', 'E4', 'C4', 'E4', 'A4'], ['A2', 'E3', 'C4', 'E4']),   # Lam
      ('C2', ['G3', 'C4', 'E4', 'G4', 'E4', 'C4', 'E4', 'G4'], ['C3', 'G3', 'E4', 'G4'])]   # Do
FIN = ('F1', ['F3', 'C4', 'G4', 'C5'], ['F2', 'C3', 'G3', 'C4'])                         # Fa sus2: sin resolver
mar, piano = samples.inst('marimba'), samples.inst('piano')
mk = m.track('marimba', level=-25, sends={'room': -12, 'hall': -12}, pan=-0.08)
bj = m.track('bajo', level=-25, sends={'hall': -12})
pd = m.track('pad', level=-32, sends={'hall': -7})
t, i, j = 0.0, 0, 0; ACOR = []
while t < FINAL - 0.01:
    if t < SUBE - 0.01: ch = A[i % 4]; i += 1
    else: ch = Bp[j % 4]; j += 1
    ACOR.append((t, ch)); t += COMPAS
    if t < SUBE < t + COMPAS * 0.5: t = SUBE
    if t > FINAL - COMPAS * 0.5: break
for k, (t0, (b, arp, col)) in enumerate(ACOR):
    fin = ACOR[k + 1][0] if k + 1 < len(ACOR) else FINAL
    sube = t0 >= SUBE - 0.01
    for n, x in enumerate(arp):
        tt = t0 + n * B / 2
        if tt >= fin - 0.02: break
        mk.add(mar.play(x, vel=(0.30 if n % 2 == 0 else 0.22) + (0.05 if sube else 0)), tt)
    if sube or k % 2 == 0: bj.add(piano.play(b, dur=COMPAS * (0.9 if sube else 1.8), vel=0.30 if sube else 0.24), t0)
    pd.add(synth.pad(col, fin - t0 + 0.8, 0.9 if not sube else 0.6, 'air'), t0)
b, arp, col = FIN; t0 = FINAL
bj.add(piano.play(b, dur=B * 12, vel=0.30), t0)
for q, x in enumerate(arp): mk.add(mar.play(x, vel=0.24), t0 + 0.25 + 0.12 * q)
pd.add(synth.pad(col, max(1.0, DUR - t0 - 0.8), 0.8, 'air'), t0)
res = m.export(OUTW, lufs=-14, tp=-1); print('música', {k: res[k] for k in ('duration', 'lufs', 'true_peak')})
