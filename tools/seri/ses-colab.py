"""Hisli seslendirme (Google Colab hücresi, T4 yeter): VoxCPM2, Apache-2.0, Türkçe konuşur; ses bir tariften doğar, gerçek kişi değildir.

Kullanım: Colab'da çalışma zamanını T4 GPU yapın, önce `!pip -q install voxcpm soundfile`, sonra bu dosyayı hücreye yapıştırıp SAHNELER'i yazın.
- Cümleler tek tek değil sahne sahne okunur: "Anneye mi?" gibi kısa cümle tek başına bozuk çıkıyor.
- Her sahne altı kez okunur, Whisper yazıya döker; doğru okunanları dinleyip (Neon) en hislisini seçin.
- Son cümlede duygu yetmezse yalnız onu, önüne kısa bir cümle koyarak fısıltı tarifiyle yeniden okutun; REF = beğenilen sahne kaydı.
- Hep aynı anlatıcı için saklanan tools/seri/anlatici.flac dosyasını wav'a çevirip /content/ses/ref.wav olarak yükleyin.
İnen zip bolum-N/ses/sahne/ içine açılır; cümle aralıkları metin.json "al" alanına yazılır (ffmpeg silencedetect ile bulunur), sonra ses.py.
Bitince: Çalışma zamanı > Bağlantıyı kes ve sil (açık kaldıkça kullanım hakkı harcar).
"""
import difflib
import os
import re

import librosa
import numpy as np
import soundfile as sf
import torch
from transformers import pipeline
from voxcpm import VoxCPM

SAHNELER = [
    ('d', 'tender, slow storytelling, voice full of longing, trembling, long pauses', 'Bir anne var... Yedi yıldır sofraya bir tabak fazla koyuyor... Belki gelir diye.'),
    ('ds', 'deep male voice, choked up, voice trembling, about to cry, whispering, very slow', 'Hâlâ bekliyor... Belki gelir diye.'),
]
TARIF = 'A Turkish male storyteller in his late thirties, deep warm intimate voice, emotional and heartfelt, natural pauses, speaking gently to a friend'
ORNEK = 'Bir öğrenci var. Aynı sınava üçüncü kez çalışıyor. Kimseye söylemedi... Peki, bu kupa kime gitsin? Anneye mi? Öğrenciye mi? Amcaya mı?'
REF = '/content/ses/ref.wav'

m = VoxCPM.from_pretrained('openbmb/VoxCPM2', load_denoiser=False, optimize=False)
SR = m.tts_model.sample_rate
asr = pipeline('automatic-speech-recognition', model='openai/whisper-large-v3-turbo', dtype=torch.float16, device='cuda:0')
os.makedirs('/content/ses', exist_ok=True)
os.makedirs('/content/ses2', exist_ok=True)


def oku(metin, tohum, adim, **ek):
    torch.manual_seed(tohum)
    torch.cuda.manual_seed_all(tohum)
    return m.generate(text=metin, cfg_value=2.0, inference_timesteps=adim, **ek)


def sade(s):
    return re.sub(r'[^a-zçğıöşü ]', '', s.replace('I', 'ı').replace('İ', 'i').lower()).strip()


if not os.path.exists(REF):
    sf.write(REF, oku(f'({TARIF}){ORNEK}', 2, 12), SR)
for ad, his, metin in SAHNELER:
    for n in range(1, 7):
        w = oku(f'({his}){metin}', n * 7, 14, reference_wav_path=REF)
        sf.write(f'/content/ses2/{ad}-{n}.wav', w, SR)
        x = librosa.resample(np.asarray(w, dtype=np.float32).squeeze(), orig_sr=SR, target_sr=16000)
        duyulan = asr({'raw': x, 'sampling_rate': 16000}, generate_kwargs={'language': 'turkish', 'task': 'transcribe'})['text'].strip()
        print('SONUC', ad, n, round(len(w) / SR, 2), round(difflib.SequenceMatcher(None, sade(metin), sade(duyulan)).ratio(), 2), duyulan, flush=True)
os.system('cp /content/ses/ref.wav /content/ses2/ && cd /content/ses2 && zip -q -r /content/ses2.zip .')
from google.colab import files  # noqa: E402
files.download('/content/ses2.zip')
