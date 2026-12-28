# 035 · Dos calles con los mismos vecinos · música sin efectos de sonido. uso: music035.py SALIDA.wav
# Distinta de las anteriores: swing a 132 pulsos en si bemol. El contrabajo camina a negras, como la gente por la acera; encima, vibráfono con la melodía, piano y escobillas.
# Cada arreglo vacía la calle y la música: 1, el vibráfono se va al fondo (al patio, lejos y con mucha sala); 2, se calla el piano; 3, se paran las escobillas y el contrabajo
# anda a la mitad; 4, debajo entra un colchón grave y plano (la avenida). En el resultado vuelve la banda entera dos compases, con las dos calles en pantalla,
# y en el caso real solo quedan tres notas de vibráfono, una por portal, y el contrabajo.
import os, sys, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
from mg import mg
from mgaudio import samples, synth, drums, pluck
OUTW = sys.argv[1]; T = json.load(open(os.path.join(HERE, 'textos035.json')))['textos']; t = [x[0] for x in T]; DUR = float(os.environ.get('MUSIC_DUR', T[-1][1])); BPM = 132.0; B = 60 / BPM; C = 4 * B
A1, A2, A3, A4, RES, FIN = t[3], t[5] + 0.4, t[8] + 0.2, t[11], t[12], t[13]
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
vib, pia = samples.inst('vibraphone'), samples.inst('piano')
ba = m.track('contrabajo', level=-22, sends={'room': -12}); vi = m.track('vibrafono', level=-23, sends={'room': -10, 'hall': -14}, pan=0.15); lj = m.track('vibrafono_lejos', level=-33, sends={'hall': -3}, pan=0.3)
pn = m.track('piano', level=-27, sends={'room': -10, 'hall': -18}, pan=-0.2); es = m.track('escobillas', level=-35, sends={'room': -10}, pan=0.1); co = m.track('colchon', level=-31, sends={'hall': -14})
SW = 0.64                                                                                                      # corchea con swing: la segunda cae al 64 % del pulso
#       contrabajo (negras)               piano                     melodía (pulso, nota)
P = [(['A#2', 'D3', 'F3', 'F#3'], ['D4', 'F4', 'G4'], [(0, 'F5'), (0 + SW, 'D5'), (1 + SW, 'A#4'), (2 + SW, 'D5'), (3 + SW, 'F5')]),
     (['G3', 'F3', 'D3', 'C#3'], ['B3', 'F4', 'G4'], [(1, 'G5'), (1 + SW, 'F5'), (2 + SW, 'D5'), (3 + SW, 'B4')]),
     (['C3', 'D#3', 'G3', 'F#3'], ['A#3', 'D#4', 'G4'], [(0, 'C5'), (0 + SW, 'D#5'), (1 + SW, 'G5'), (3, 'F5'), (3 + SW, 'D#5')]),
     (['F3', 'D#3', 'C3', 'A2'], ['A3', 'D#4', 'G4'], [(0 + SW, 'D5'), (1 + SW, 'C5'), (2 + SW, 'A4'), (3 + SW, 'C5')])]
def banda(t0, k, hasta, capas):
    bj, ac, ml = P[k % 4]; ok = lambda x: x < hasta - 0.06
    for n, x in enumerate(bj):
        if ok(t0 + n * B) and ('medio' not in capas or n % 2 == 0): ba.add(pluck.pizz(x, dur=0.62 if 'medio' not in capas else 0.9, vel=0.62 if n % 2 == 0 else 0.54, seed=k * 5 + n), t0 + n * B)
    if 'piano' in capas:
        for n, v in ((0 + SW, 0.32), (2, 0.26), (2 + SW + 1, 0.30)) if k % 2 else ((1, 0.28), (2 + SW, 0.34)):
            if ok(t0 + n * B):
                for x in ac: pn.add(pia.play(x, dur=0.28, vel=v), t0 + n * B)
    if 'escobillas' in capas:
        for n in range(4):
            if ok(t0 + n * B): es.add(drums.shaker(vel=0.52 if n % 2 else 0.34, length=0.16 if n % 2 == 0 else 0.09), t0 + n * B)
            if n % 2 and ok(t0 + (n + SW) * B): es.add(drums.shaker(vel=0.30, length=0.06), t0 + (n + SW) * B)
    for q, pista, v in (('vib', vi, 0.46), ('lejos', lj, 0.40)):
        if q in capas:
            for n, x in ml:
                if ok(t0 + n * B): pista.add(vib.play(x, dur=0.55, release=0.5, vel=v if n % 1 == 0 else v - 0.06), t0 + n * B)
k, t0 = 0, 0.0
while t0 < RES - 0.05:
    x = t0 + 0.3; capas = {'vib' if x < A1 else 'lejos' if x < A4 else '-'}
    if x < A2: capas.add('piano')
    if x < A3: capas.add('escobillas')
    else: capas.add('medio')
    banda(t0, k, RES, capas); k += 1; t0 += C
co.add(synth.pad(['A#1', 'F2', 'C3'], RES - A4 + 0.3, vel=0.6, kind='warm', attack=1.2, release=0.5), A4 + 0.2)          # la avenida
for j in range(3): banda(RES + j * C, j, FIN, {'vib', 'piano', 'escobillas'})                                                   # las dos calles juntas: vuelve todo
ba.add(pluck.pizz('A#2', dur=1.4, vel=0.6, seed=70), FIN + 0.1)
for i, x in enumerate(['F5', 'D5', 'A#4']): vi.add(vib.play(x, vel=0.5), FIN + 2.1 + 0.55 * i)                              # un portal, otro y otro
ba.add(pluck.pizz('A#2', dur=1.6, vel=0.5, seed=71), FIN + 2.1 + 0.55 * 2); lj.add(vib.play('C5', vel=0.3), FIN + 2.1 + 0.55 * 3)
r = m.export(OUTW, lufs=-14, tp=-1); print('música', {q: r[q] for q in ('duration', 'lufs', 'true_peak')})
