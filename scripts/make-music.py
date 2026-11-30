# Original composition: a 30-second, 16-bar clockwork waltz in D minor.
# Circular mixing preserves the decay across the loop seam. No external samples.
import math, wave, struct
from array import array
from pathlib import Path
RATE = 22050
BEAT = 60 / 96
BAR = BEAT * 3
LENGTH = BAR * 16
samples = array('f', [0]) * int(RATE * LENGTH)
def note(start, midi, length, gain, bass=False):
    frequency = 440 * 2 ** ((midi - 69) / 12)
    first = int(start * RATE)
    for i in range(int(length * RATE)):
        t = i / RATE
        envelope = min(1, t / (0.04 if bass else 0.009)) * math.exp(-t * (2.1 if bass else 3.5))
        envelope *= min(1, max(0, length - t) / 0.06)
        phase = 2 * math.pi * frequency * t
        value = math.sin(phase) + (0.15 if bass else 0.32) * math.sin(phase * 2) + (0 if bass else 0.08) * math.sin(phase * 3.003)
        samples[(first + i) % len(samples)] += value * envelope * gain
chords = [(50,62,65,69), (46,62,65,70), (43,62,67,70), (45,61,64,69)]
melody = [(74,69),(72,70),(69,67),(73,69),(77,74),(76,70),(74,67),(73,69),
          (74,77),(70,74),(67,70),(69,73),(77,76),(74,70),(67,65),(73,69)]
for bar in range(16):
    bass, a, b, c = chords[bar % 4]
    start = bar * BAR
    note(start, bass, 1.8, 0.12, True)
    for j, pitch in enumerate([a,b,c,b,c,b]): note(start + j * BEAT / 2, pitch, 1.25, 0.075)
    note(start + BEAT / 2, melody[bar][0], 1.7, 0.13)
    note(start + BEAT * 2, melody[bar][1], 1.4, 0.10)
peak = max(abs(x) for x in samples)
path = Path('assets/Audio/clockwork-waltz.wav')
with wave.open(str(path), 'wb') as out:
    out.setparams((1,2,RATE,0,'NONE','not compressed'))
    out.writeframes(b''.join(struct.pack('<h', int(x / peak * 24000)) for x in samples))
print('Original Clockwork Waltz: 30s loop, 96 BPM, 16 bars, mono PCM,', path.stat().st_size, 'bytes')
