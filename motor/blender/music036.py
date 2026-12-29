# 036 · Parc de la Villette · música sin efectos de sonido. uso: music036.py SALIDA.wav
# La música está hecha como el parque: tres capas independientes en re lidio a 108 pulsos. PUNTOS: kalimba y marimba, notas sueltas a distancias iguales (una folie, una nota).
# LÍNEAS: una flauta en su registro grave que no para, la galería recta (nota larga) y luego el paseo (frase que serpentea). SUPERFICIES: acordes largos de cuerda y vibráfono.
# Al principio suenan las tres un momento; después cada plano trae solo la suya; y cuando el parque las junta «sin hacerlas encajar», cada capa va en su propio compás
# (los puntos en 3, la línea en 5 y las superficies en 4): solo coinciden de vez en cuando. En el plano final caen las tres por fin en el mismo acorde.
import os, sys, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
from mg import mg
from mgaudio import samples, synth, drums, pluck, wind
OUTW = sys.argv[1]; T = json.load(open(os.path.join(HERE, 'textos036.json')))['textos']; t = [x[0] for x in T]; DUR = float(os.environ.get('MUSIC_DUR', T[-1][1])); BPM = 108.0; B = 60 / BPM
m = mg.Mix(DUR, bpm=BPM, anchor=0.0); m.group('music').level = -20
kal, mar, vib = samples.inst('kalimba'), samples.inst('marimba'), samples.inst('vibraphone')
pk = m.track('puntos', level=-23, sends={'room': -10, 'hall': -16}, pan=0.2); pm = m.track('puntos_madera', level=-25, sends={'room': -10}, pan=-0.2)
fl = m.track('linea', level=-25, sends={'room': -12, 'hall': -9}, pan=-0.08); su = m.track('superficie', level=-26, sends={'hall': -10}); vi = m.track('superficie_vib', level=-28, sends={'hall': -8}, pan=0.1)
ba = m.track('bajo', level=-20.5, sends={'room': -14}); es = m.track('pulso', level=-37, sends={'room': -10}, pan=-0.1)
g = lambda x: round(x / (B / 2)) * (B / 2)                                                                       # todo cae en la rejilla de corcheas, como las folies en la suya
AC = [(['D3', 'A3', 'E4', 'F#4'], 'D2'), (['E3', 'B3', 'F#4', 'G#4'], 'E2'), (['B2', 'F#3', 'C#4', 'D4'], 'B1'), (['G#2', 'D3', 'E4', 'B3'], 'G#1')]
PT = ['A4', 'E5', 'F#5', 'D5', 'B4', 'G#5', 'E5', 'A5', 'F#5', 'C#5', 'B4', 'E5']
def puntos(a, b, paso=1.0, v=0.55, madera=True, i0=0):                                                              # una nota por intersección
    i, x = i0, g(a)
    while x < b - 0.05:
        pk.add(kal.play(PT[i % 12], vel=v if i % 3 == 0 else v - 0.12), x)
        if madera and i % 3 != 1: pm.add(mar.play(PT[(i + 5) % 12][:-1] + '4', dur=0.35, vel=v - 0.14), x + B / 2)
        i += 1; x += paso * B
    return i
def linea(a, notas, v=0.6):                                                                                      # (pulsos, nota) seguidas, ligadas
    x, ev = g(a), []
    for d, n in notas: ev += [(x - g(a), d * B * 1.02, n, v)] if n else []; x += d * B
    fl.add(wind.wind_line([(e[0], e[1], e[2], e[3], None) for e in ev], 'flute', octave_shift=-1, seed=int(a * 10)), g(a)); return x
def sup(a, k, dur, v=0.55, bajo=True):
    n, r = AC[k % 4]; su.add(synth.pad(n, dur, vel=v, kind='strings', attack=0.35, release=0.7), g(a))
    for i, q in enumerate(n): vi.add(vib.play(q, vel=v - 0.2 - 0.03 * i), g(a) + 0.03 * i)
    if bajo: ba.add(pluck.pizz(r[:-1] + str(int(r[-1]) + 1), dur=1.2, vel=0.6, seed=k), g(a))
# arranque: las tres láminas flotando, cada una con lo suyo
sup(0.0, 0, 3.2, 0.5); puntos(0.0, t[1], 1.0, 0.46, False); linea(2 * B, [(1.5, 'A5'), (.5, 'G#5'), (1, 'E5'), (1, 'F#5')], 0.5)
i = puntos(t[1], t[2], 0.5, 0.58)                                                                                # plano 1: se encienden las folies, solo puntos
for j in range(int((t[3] - t[2]) / B)):                                                                          # el cubo: ostinato grave de marimba, un golpe por recorte
    x = g(t[2]) + j * B; pm.add(mar.play(['D3', 'A3', 'E3', 'A3'][j % 4], dur=0.4, vel=0.62), x); pk.add(kal.play(PT[(j * 5) % 12], vel=0.4), x + B / 2)
    if j % 2 == 0: ba.add(pluck.pizz(['D2', 'E2', 'B1', 'G#2'][(j // 2) % 4], dur=0.8, vel=0.55, seed=j), x)
i = puntos(t[3], t[4], 0.5, 0.54, True, i)
for j in range(3): ba.add(pluck.pizz(['D2', 'A2', 'B1'][j], dur=1.0, vel=0.55, seed=12 + j), g(t[3]) + 1.5 * j * B)
x = linea(t[4], [(1.5, 'A5'), (1, 'E5'), (.5, 'F#5'), (.5, 'G#5'), (.5, 'A5'), (.5, 'B5'), (.5, 'G#5'), (.5, 'E5')])                    # plano 2: la galería recta y el paseo que serpentea
for j in range(int((t[5] - t[4]) / (2 * B)) + 1):
    if g(t[4]) + 2 * j * B < t[5] - 0.2: ba.add(pluck.pizz(['B2', 'E3', 'D3'][j % 3], dur=0.9, vel=0.5, seed=20 + j), g(t[4]) + 2 * j * B)
sup(t[5] + 0.3, 1, 1.3, 0.62); sup(t[5] + 0.3 + 2.5 * B, 0, 1.7, 0.62)                                                                    # plano 3: un acorde, el círculo; otro, el triángulo
# las tres a la vez, cada una en su compás
FIN = g(t[9]); n0 = g(t[6])
k, x = 0, n0
while x < FIN - B:
    sup(x, k, min(4 * B, FIN - x), 0.5)
    for q in (1.5, 2.5): ba.add(pluck.pizz(AC[k % 4][1][:-1] + '2', dur=0.7, vel=0.5, seed=40 + k), x + q * B)
    k += 1; x += 4 * B
puntos(n0 + B, FIN, 0.75, 0.5, True, 2)
F5 = [[(1.5, 'A5'), (.5, 'B5'), (1, 'G#5'), (1, 'E5'), (1, 'F#5')], [(1, 'C#6'), (1, 'B5'), (.5, 'A5'), (.5, 'G#5'), (2, 'E5')], [(.5, 'F#5'), (.5, 'G#5'), (1, 'A5'), (1, 'B5'), (2, 'D6')]]
x, k = n0 + 2 * B, 0
while x + 5 * B < FIN + 0.1: x = linea(x, F5[k % 3], 0.56); k += 1
for j in range(int((FIN - n0) / B)): es.add(drums.shaker(vel=0.5 if j % 2 else 0.32, length=0.12), n0 + j * B); es.add(drums.shaker(vel=0.24, length=0.06), n0 + (j + .5) * B)
# en planta: coinciden
sup(FIN, 0, 2.6, 0.58); puntos(FIN, FIN + 4 * B, 1.0, 0.5, False); linea(FIN, [(2, 'A5'), (1, 'F#5'), (1, 'G#5')], 0.52)
Z = FIN + 4 * B; sup(Z, 0, max(1.2, DUR - Z - 0.5), 0.55); pk.add(kal.play('A5', vel=0.6), Z); pm.add(mar.play('D4', vel=0.55), Z); fl.add(wind.wind_line([(0, min(1.4, DUR - Z - 0.5), 'E5', 0.5, None)], 'flute', octave_shift=-1, seed=9), Z)
r = m.export(OUTW, lufs=-14, tp=-1); print('música', {q: r[q] for q in ('duration', 'lufs', 'true_peak')})
