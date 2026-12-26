# Hikâye zeminleri: mekân fotoğrafı arkada hafif bulanıklaşır, öne kupanın duracağı ahşap masa gelir.
#   python tools/hikaye/zemin.py        public/video-zemin/*.webp -> public/video-zemin/hikaye/*.webp
# Masa, kendi "dukkan" görselimizdeki tezgâhın düzeltilmiş yüzüdür; rengi her mekânın ışığına uydurulur.
import glob, os
import numpy as np
from PIL import Image, ImageFilter
KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'video-zemin')
W, H, UFUK = 744, 1332, 0.625
def esle(hedef, kaynak):
    a = []
    for (x, y), (u, v) in zip(hedef, kaynak): a += [[x, y, 1, 0, 0, 0, -u*x, -u*y], [0, 0, 0, x, y, 1, -v*x, -v*y]]
    return np.linalg.solve(np.array(a, float), np.array(kaynak, float).reshape(8))
top = int(H*UFUK); boy = H-top
p = Image.open(f'{KOK}/dukkan.webp').convert('RGB'); k = p.width/500
src = [(20*k, 632*k), (480*k, 556*k), (492*k, 660*k), (30*k, 850*k)]
masa = p.transform((W, boy), Image.PERSPECTIVE, esle([(0, 0), (W, 0), (W, boy), (0, boy)], src), Image.BICUBIC)
m = np.asarray(masa, float)
# Uzak kenar daha bulanık, ön taraf net ve hafif koyu.
y = np.linspace(0, 1, boy)[:, None, None]
soft = np.asarray(masa.filter(ImageFilter.GaussianBlur(4)), float)
f = np.clip(1-y*2.6, 0, 1); m = (soft*f + m*(1-f)) * (1.08-0.42*y)
ortalama = m.mean((0, 1))
os.makedirs(f'{KOK}/hikaye', exist_ok=True)
for yol in sorted(glob.glob(f'{KOK}/*.webp')):
    im = Image.open(yol).convert('RGB').resize((W, H), Image.LANCZOS)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(4.5)), float)
    isik = a[int(top*.35):top].mean((0, 1))
    ton = isik/ortalama; ton = ton*0.45 + ton.mean()*0.55
    t = np.clip(m*np.clip(ton, 0.5, 1.7), 0, 255)
    # Masanın arka kenarı: ince ışık çizgisi, altında temas gölgesi yerine yumuşak geçiş.
    out = a.copy(); out[top:] = t
    out[top-3:top+2] = out[top-3:top+2]*0.4 + (t[:1]*1.25).clip(0, 255)*0.6
    kenar = np.asarray(Image.fromarray(out.astype('uint8')).filter(ImageFilter.GaussianBlur(2.2)), float)
    out[top-8:top+8] = kenar[top-8:top+8]
    out[top-46:top-3] *= np.linspace(1, 0.72, 43)[:, None, None]
    ad = os.path.basename(yol); Image.fromarray(out.clip(0, 255).astype('uint8')).save(f'{KOK}/hikaye/{ad}', quality=78)
