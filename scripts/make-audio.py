# coding: utf-8
# Original placeholder sound design: struck inharmonic partials, no external assets.
import math, wave, struct, random
from pathlib import Path
random.seed(7)
RATE = 22050
out = Path('assets/Audio'); out.mkdir(parents=True, exist_ok=True)
def write(name, duration, tone):
    samples = [tone(i / RATE) for i in range(int(RATE * duration))]
    peak = max(abs(x) for x in samples) or 1
    with wave.open(str(out / (name + '.wav')), 'wb') as f:
        f.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        f.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x / peak)) * 24000)) for x in samples))
def bell(t, base):
    attack = min(1, t / 0.006)
    return attack * sum(math.sin(2 * math.pi * base * ratio * t) * amp * math.exp(-t * decay) for ratio, amp, decay in [(1, 1, 1.1), (2.01, .45, 1.8), (2.76, .28, 2.6), (4.07, .14, 3.8)])
write('strike', 2.0, lambda t: bell(t, 92) * .7 + (random.random() - .5) * math.exp(-t * 38) * .5)
write('chain', .8, lambda t: bell(t, 620) * math.exp(-t * 4) + (random.random() - .5) * math.exp(-t * 20) * .6)
write('final', 5.5, lambda t: bell(t, 220) + (bell(t - .7, 330) * .35 if t > .7 else 0) + (bell(t - 1.4, 440) * .25 if t > 1.4 else 0))
print('Created 3 original placeholder sound effects')
