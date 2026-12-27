"""Seslendirmeyi filme hazırlar: sahne kayıtlarını cümlelere böler, boşlukları keser, cümleleri sıraya dizer.
  python tools/seri/ses.py tools/seri/bolum-1   ->  ses/<id>.wav ve ses/zaman.json (her cümlenin başı ve sonu)

Kayıtlar Google AI Studio'da (Gemini TTS, "Fenrir" sesi, heyecanlı sohbet tarifi) ya da ses-colab.py ile üretilir ve ses/sahne/ içinde durur.
AI Studio'nun WAV başlığı hatalıdır, arama kayar: önce `ffmpeg -i x.wav -c:a pcm_s16le -ar 24000 y.wav`.
metin.json: "al": ["d-3", 0, 0.95] = d-3.wav içinden 0 ile 0.95. saniye arası. Kaydı olmayan cümle yedek olarak
edge-tts ile (tek düze) okunur; o zaman yalnız metin Microsoft'a gider.
"bas": cümle bu saniyeden önce başlamaz (görüntüye bağlı yerler). "tempo": 0.9 yavaş, 1.1 hızlı. "db": cümleyi yükseltir.
"""
import asyncio
import json
import os
import re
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


KAZANC = {}


def kazanc(ham_):
    """Düzey cümle cümle değil kayıt kayıt eşitlenir: heyecanlı cümle yüksek, dokunaklı cümle alçak kalır."""
    y = ham_[-1]
    if y not in KAZANC:
        c = subprocess.run(['ffmpeg', '-hide_banner', '-i', y, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
        KAZANC[y] = round(-18 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', c)[-1]), 2)
    return KAZANC[y]


KIRP = 'silenceremove=start_periods=1:start_threshold=-45dB'
t, Z = 0.0, {}
for m in M:
    w = os.path.join(S, m['id'] + '.wav')
    h = ham(m)
    f = f"highpass=f=70,{KIRP},areverse,{KIRP},areverse,atempo={m.get('tempo', 1)},volume={kazanc(h) + m.get('db', 0)}dB,alimiter=limit=0.8:level=false,afade=t=in:d=0.02,apad=pad_dur=0.06"
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *h, '-af', f, '-ar', '48000', '-ac', '1', w], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True, check=True).stdout)
    t = max(t + m.get('once', 0.1), m.get('bas', 0))
    Z[m['id']] = [round(t, 3), round(t + d, 3)]
    t += d
Z['son'] = round(t + 1.8, 2)
json.dump(Z, open(os.path.join(S, 'zaman.json'), 'w'), indent=0)
print(json.dumps(Z))
