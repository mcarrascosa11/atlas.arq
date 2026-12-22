# 034 · La plaza que pierde sus sitios · música sin efectos de sonido. uso: music034.py SALIDA.wav
# La música cuenta lo mismo que el dibujo: empieza con cinco capas (guitarra española, bajo pizzicato, marimba con la melodía, vibráfono y maraca) a 112 pulsos en la mayor
# y con cada arreglo se cae una: 1, el vibráfono; 2, la guitarra rasgada y la maraca; 3, la marimba. En julio solo queda el bajo, suelto. Con la terraza entra una música
# de fondo agradable y plana (piano, bajo y escobillas) y, al final, la melodía del principio, muy lenta y sola, en la guitarra.
import os, sys, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
from mg import mg
from mgaudio import samples, synth, drums, pluck
OUTW = sys.argv[1]; T = json.load(open(os.path.join(HERE, 'textos034.json')))['textos']; t = [x[0] for x in T]; DUR = float(os.environ.get('MUSIC_DUR', T[-1][1])); BPM = 112.0; B = 60 / BPM; C = 4 * B
A1, A2, A3, JUL, TER, FIN = t[2] + 0.3, t[5] + 0.3, t[8] + 0.3, t[10], t[11] + 0.1, t[14]
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
mar, vib, pia = (samples.inst(n) for n in ('marimba', 'vibraphone', 'piano'))
gu = m.track('guitarra', level=-26, sends={'room': -10, 'hall': -16}, pan=-0.2); ba = m.track('bajo', level=-23, sends={'room': -12}); me = m.track('marimba', level=-23, sends={'room': -10, 'hall': -14}, pan=0.12)
vi = m.track('vibrafono', level=-29, sends={'hall': -10}, pan=0.25); sh = m.track('maraca', level=-37, sends={'room': -12}, pan=0.3); pn = m.track('piano', level=-27, sends={'room': -10, 'hall': -12}); es = m.track('escobillas', level=-40, sends={'room': -10})
#       bajo (1 y 3)   acorde guitarra                 melodía marimba (corchea, nota)                                   vibráfono
P = [(('A2', 'E2'), ['E3', 'A3', 'C#4', 'E4'], [(0, 'C#5'), (1, 'E5'), (3, 'A5'), (4, 'G#5'), (6, 'E5')], ['A4', 'C#5']),
     (('F#2', 'C#3'), ['F#3', 'A3', 'C#4', 'F#4'], [(0, 'F#5'), (1, 'E5'), (3, 'C#5'), (4, 'A4'), (6, 'C#5')], ['F#4', 'A4']),
     (('D3', 'A2'), ['D3', 'A3', 'D4', 'F#4'], [(0, 'D5'), (1, 'F#5'), (3, 'A5'), (4, 'F#5'), (6, 'D5')], ['F#4', 'A4']),
     (('E2', 'B2'), ['E3', 'G#3', 'B3', 'E4'], [(0, 'B4'), (1, 'E5'), (3, 'G#5'), (4, 'F#5'), (6, 'E5')], ['G#4', 'B4'])]
k, t0 = 0, 0.0
while t0 < JUL - 0.05:
    (b1, b2), ac, ml, vb = P[k % 4]
    for n, x in ((0, b1), (2, b2), (3.5, b2)):
        if t0 + n * B < JUL - 0.1: ba.add(pluck.pizz(x, dur=0.55, vel=0.62 if n == 0 else 0.5, seed=k * 7 + int(n)), t0 + n * B)
    for n in range(8):
        tt = t0 + n * B / 2
        if tt < A2:
            if n in (1, 3, 4, 6, 7): gu.add(pluck.strum(ac if n % 2 else ac[1:], dur=0.5, vel=0.42 if n in (3, 6) else 0.30, kind='nylon', down=n % 2 == 1, spread=0.014, seed=k * 9 + n), tt)
            sh.add(drums.shaker(vel=0.5 if n % 2 else 0.3, length=0.07), tt)
        elif tt < JUL - 0.1 and n in (0, 4) and tt < A3: gu.add(pluck.guitar(ac[0 if n == 0 else 2], dur=1.2, vel=0.30, seed=k + n), tt)     # tras el segundo arreglo, solo notas sueltas
    for n, x in ml:
        if t0 + n * B / 2 < A3: me.add(mar.play(x, vel=0.44 if n == 0 else 0.34), t0 + n * B / 2)
    for n, x in enumerate(vb):
        if t0 + (1 + 2 * n) * B < A1: vi.add(vib.play(x, vel=0.32), t0 + (1 + 2 * n) * B)
    k += 1; t0 += C
for i, x in enumerate(['A2', 'E2']): ba.add(pluck.pizz(x, dur=0.8, vel=0.42, seed=80 + i), JUL + 0.35 + 1.3 * i)          # julio: casi nada
TA = [(['A2', 'E3'], ['C#4', 'E4', 'G#4']), (['D2', 'A2'], ['C#4', 'F#4', 'A4']), (['B1', 'F#2'], ['A3', 'D4', 'F#4']), (['E2', 'B2'], ['G#3', 'D4', 'F#4'])]
k, t0 = 0, TER
while t0 < FIN - 0.1:                                                                                                        # la terraza: hilo musical
    bj, ac = TA[k % 4]
    for n, x in ((0, bj[0]), (1.5, bj[0]), (2, bj[1]), (3.5, bj[1])):
        if t0 + n * B < FIN - 0.1: ba.add(pluck.pizz(x, dur=0.6, vel=0.46, seed=200 + k * 5 + int(n)), t0 + n * B)
    for n in (0, 1.5, 3):
        if t0 + n * B < FIN - 0.1:
            for x in ac: pn.add(pia.play(x, dur=0.5, vel=0.26 if n else 0.32), t0 + n * B)
    for n in range(8):
        if t0 + n * B / 2 < FIN - 0.1: es.add(drums.shaker(vel=0.34 if n % 2 else 0.22, length=0.11), t0 + n * B / 2)
    k += 1; t0 += C
for i, (q, x) in enumerate([(0.35, 'C#4'), (1.0, 'E4'), (1.75, 'A4'), (2.6, 'G#4'), (3.35, 'E4')]):                      # la melodía del principio, sola
    if FIN + q < DUR - 0.5: gu.add(pluck.guitar(x, dur=2.4, vel=0.62, seed=300 + i), FIN + q)
ba.add(pluck.pizz('A2', dur=1.6, vel=0.34, seed=330), FIN + 0.35)
r = m.export(OUTW, lufs=-14, tp=-1); print('música', {q: r[q] for q in ('duration', 'lufs', 'true_peak')})
