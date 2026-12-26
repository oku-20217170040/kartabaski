"""Seslendirme: her cümle kendi hızı (r) ve perdesiyle (p) okunur; tek düze okunmasın diye. Yalnız metin Microsoft'a gider.
  python tools/seri/ses.py tools/seri/bolum-1   ->  ses/<id>.mp3 ve ses/zaman.json (her cümlenin başı ve sonu)
"""
import asyncio
import json
import os
import subprocess
import sys

import edge_tts

B = sys.argv[1]
S = os.path.join(B, 'ses')
os.makedirs(S, exist_ok=True)
M = json.load(open(os.path.join(B, 'metin.json'), encoding='utf-8'))


async def oku():
    dur = asyncio.Semaphore(4)

    async def tek(m):
        async with dur:
            await edge_tts.Communicate(m['s'], 'tr-TR-AhmetNeural', rate=m.get('r', '+0%'), pitch=m.get('p', '+0Hz')).save(os.path.join(S, m['id'] + '.mp3'))
    await asyncio.gather(*map(tek, M))


asyncio.run(oku())
KIRP = 'silenceremove=start_periods=1:start_threshold=-45dB'
t, Z = 0.0, {}
for m in M:
    w = os.path.join(S, m['id'] + '.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(S, m['id'] + '.mp3'), '-af', f'{KIRP},areverse,{KIRP},areverse,apad=pad_dur=0.06', '-ar', '48000', '-ac', '1', w], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True, check=True).stdout)
    t += m.get('once', 0.4)
    Z[m['id']] = [round(t, 3), round(t + d, 3)]
    t += d
Z['son'] = round(t + 1.8, 2)
json.dump(Z, open(os.path.join(S, 'zaman.json'), 'w'), indent=0)
print(json.dumps(Z))
