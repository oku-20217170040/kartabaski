"""Seslendirmeyi filme hazırlar: sahne kayıtlarını cümlelere böler, boşlukları keser, cümleleri sıraya dizer.
  python tools/seri/ses.py tools/seri/bolum-1   ->  ses/<id>.wav ve ses/zaman.json (her cümlenin başı ve sonu)

Kayıtlar ses-colab.py ile üretilir (VoxCPM2, sahne sahne, hisli okuma) ve ses/sahne/<sahne>-<n>.wav olarak durur.
metin.json: "al": ["d-3", 0, 0.95] = d-3.wav içinden 0 ile 0.95. saniye arası. Kaydı olmayan cümle yedek olarak
edge-tts ile (tek düze) okunur; o zaman yalnız metin Microsoft'a gider.
"bas": cümle bu saniyeden önce başlamaz (görüntüye bağlı yerler). "tempo": 0.9 yavaş, 1.1 hızlı.
"""
import asyncio
import json
import os
import subprocess
import sys

B = sys.argv[1]
S = os.path.join(B, 'ses')
os.makedirs(S, exist_ok=True)
M = json.load(open(os.path.join(B, 'metin.json'), encoding='utf-8'))


def ham(m):
    """Kayıt dosyası ve içinden alınacak aralık."""
    if 'al' in m:
        ad, bas, son = m['al']
        y = os.path.join(S, 'sahne', ad + '.wav')
        if os.path.exists(y):
            return ['-ss', str(bas), '-t', str(round(son - bas, 3)), '-i', y]
    import edge_tts
    y = os.path.join(S, m['id'] + '.mp3')
    print('YEDEK SES (tek düze):', m['id'])
    asyncio.run(edge_tts.Communicate(m['s'], 'tr-TR-AhmetNeural').save(y))
    return ['-i', y]


KIRP = 'silenceremove=start_periods=1:start_threshold=-45dB'
t, Z = 0.0, {}
for m in M:
    w = os.path.join(S, m['id'] + '.wav')
    f = f"highpass=f=70,{KIRP},areverse,{KIRP},areverse,atempo={m.get('tempo', 1)},loudnorm=I=-18:TP=-2:LRA=11,afade=t=in:d=0.02,apad=pad_dur=0.06"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *ham(m), '-af', f, '-ar', '48000', '-ac', '1', w], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True, check=True).stdout)
    t = max(t + m.get('once', 0.1), m.get('bas', 0))
    Z[m['id']] = [round(t, 3), round(t + d, 3)]
    t += d
Z['son'] = round(t + 1.8, 2)
json.dump(Z, open(os.path.join(S, 'zaman.json'), 'w'), indent=0)
print(json.dumps(Z))
