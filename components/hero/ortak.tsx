'use client';

// Yeni açılış ekranlarının ortak parçaları: yazı, fotoğraf, renk, sepete ekleme ve tasarım ekranına geçiş.
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import '@fontsource-variable/shantell-sans';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightIcon, CloseIcon } from '@/components/icons';
import { CartIcon } from '@/components/cart/CartLink';
import { useCart } from '@/lib/cart-context';
import { saveFile } from '@/lib/cart-files';
import { productToCartItem } from '@/lib/cart-products';
import { isUsableImage, prepareUpload } from '@/lib/siparis-client';
import { saveHandoff } from '@/lib/tasarim/devir';
import { trackEvent } from '@/lib/analytics-client';
import type { HeroAction } from '@/lib/analytics-types';
import type { PrintContent, PrintFont } from '@/lib/mug-print';
import { KIS_NOTU } from '@/lib/kis-satiri';
import { MUG_MODELS, swatchColor } from '@/lib/mug3d';
import type { HeroKupa } from '@/lib/hero';
import { loadStudio } from './KupaTuvali';

const MAX_LEN = 40;
/** Ziyaretçi yazmadan önce kupalarda görünen örnek. */
const SAMPLE = 'Önce kahve';

export function useHeroKupa() {
  const router = useRouter();
  const cart = useCart();
  const [text, setText] = useState('');
  const [font, setFont] = useState<PrintFont>('duz');
  const [photo, setPhoto] = useState<{ file: File; image: HTMLImageElement } | null>(null);
  const [typing, setTyping] = useState(false);
  const [colors, setColors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'sepet' | 'devam' | null>(null);
  const [error, setError] = useState('');
  /** Veri tasarrufunda üç boyut ancak dokununca iner. */
  const [load, setLoad] = useState(false);
  const counted = useRef(new Set<HeroAction>());

  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const timer = setTimeout(() => setLoad(true), 400);
    return () => clearTimeout(timer);
  }, []);

  const count = (action: HeroAction) => {
    if (counted.current.has(action)) return;
    counted.current.add(action);
    trackEvent('hero', { src: action });
  };

  const written = text.trim();
  const print: PrintContent = useMemo(
    () => ({ text: text.trim() || (photo ? '' : SAMPLE), font, photo: photo?.image ?? null }),
    [text, font, photo],
  );
  const colorOf = (kupa: HeroKupa): string | undefined => colors[kupa.slug] ?? kupa.colors[0];
  const editorHref = (kupa: HeroKupa) => {
    const color = colorOf(kupa);
    return `/tasarla/${kupa.slug}${color ? `?renk=${encodeURIComponent(color)}` : ''}`;
  };

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setLoad(true);
    // Bozuk dosya sepete girmesin diye seçilirken denenir.
    if (!(await isUsableImage(file).catch(() => false))) {
      setError('Bu dosya açılamadı. JPG veya PNG bir fotoğraf deneyin.');
      return;
    }
    const image = new window.Image();
    image.onload = () => { setPhoto({ file, image }); count('foto'); };
    image.src = URL.createObjectURL(file);
  };

  const toEditor = async (kupa: HeroKupa) => {
    setBusy('devam');
    setError('');
    count('devam');
    const kept = photo ? await prepareUpload(photo.file).then(saveFile).catch(() => null) : undefined;
    saveHandoff({
      slug: kupa.slug,
      text: written,
      font,
      ...(kept ? { photo: kept } : {}),
      ...(kept === null ? { photoLost: true } : {}),
      at: Date.now(),
    });
    router.push(editorHref(kupa));
  };

  const addToCart = async (kupa: HeroKupa, field: string) => {
    setBusy('sepet');
    setError('');
    try {
      const photos = photo ? [await saveFile(await prepareUpload(photo.file))] : [];
      const color = colorOf(kupa);
      const studio = await loadStudio();
      const shot = await studio?.snapshot(kupa.model, color, { text: written, font, photo: photo?.image ?? null }, field).catch(() => null);
      cart.save(productToCartItem(kupa.product, {
        color,
        design: { photos, preview: shot ? await saveFile(shot) : undefined, text: written || undefined, font: written ? font : undefined },
      }));
      trackEvent('cart_add', { slug: kupa.slug, qty: 1 });
      count('sepet');
      router.push('/sepet');
    } catch {
      setError('Sepete eklenemedi. Tarayıcınız gizli moddaysa fotoğraf saklanamayabilir.');
      setBusy(null);
    }
  };

  return {
    text, setText, font, setFont, photo, setPhoto, typing, setTyping, load, setLoad, busy, error, count, print,
    personalised: Boolean(written || photo),
    colorOf,
    setColor: (kupa: HeroKupa, color: string) => setColors((c) => ({ ...c, [kupa.slug]: color })),
    editorHref, pickPhoto, toEditor, addToCart,
  };
}

export type HeroState = ReturnType<typeof useHeroKupa>;

export function KisBandi() {
  return (
    <Link className="vitrin-kis" href="/kis">
      <span className="wrap">
        <b>Kış kupaları</b>
        <span>{KIS_NOTU}</span>
        <ArrowRightIcon size={18} />
      </span>
    </Link>
  );
}

/** Yazı alanı, el yazısı düğmeleri ve fotoğraf. */
export function YaziAlani({ hero }: { hero: HeroState }) {
  return (
    <div className="hro-yazi">
      <label className="sr-only" htmlFor="hro-metin">Kupaya yazılacak yazı</label>
      <span className="vitrin-input">
        <input
          id="hro-metin"
          type="text"
          value={hero.text}
          maxLength={MAX_LEN}
          placeholder="Adınız"
          onChange={(e) => { hero.setText(e.target.value); hero.setLoad(true); if (e.target.value.trim()) hero.count('yazi'); }}
          onFocus={() => hero.setTyping(true)}
          onBlur={() => hero.setTyping(false)}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          autoComplete="off"
          enterKeyHint="done"
        />
      </span>
      <div className="hro-araclar">
        <button type="button" className="vitrin-stil" aria-label="Düz yazı" title="Düz yazı" aria-pressed={hero.font === 'duz'} onClick={() => hero.setFont('duz')}>Aa</button>
        <button type="button" className="vitrin-stil is-hand" aria-label="El yazısı" title="El yazısı" aria-pressed={hero.font === 'el'} onClick={() => hero.setFont('el')}>Aa</button>
        {hero.photo ? (
          <button type="button" className="vitrin-tool" aria-label="Fotoğrafı kaldır" onClick={() => hero.setPhoto(null)}><CloseIcon size={16} /> Foto</button>
        ) : (
          <label className="vitrin-tool vitrin-file">
            <span>+ Foto</span>
            <input type="file" accept="image/*" className="sr-only" aria-label="Fotoğraf ekleyin" onChange={hero.pickPhoto} />
          </label>
        )}
      </div>
    </div>
  );
}

/** Seçili kupanın adı, fiyatı, renkleri ve düğmeleri. */
export function KupaKunyesi({ hero, kupa, field }: { hero: HeroState; kupa: HeroKupa; field: string }) {
  const color = hero.colorOf(kupa);
  const size = MUG_MODELS[kupa.model].size;
  return (
    <div className="hro-kunye">
      <p className="hro-ad">
        <Link href={`/urun/${kupa.slug}`}>{kupa.title}</Link>
        <span><b>{kupa.price}</b>{size && <small>{size.height.toLocaleString('tr-TR')} cm boy</small>}</span>
      </p>
      {kupa.colors.length > 1 && (
        <div role="radiogroup" aria-label="Renk" className="vitrin-swatches hro-renkler">
          {kupa.colors.map((name) => (
            <button key={name} type="button" role="radio" aria-checked={name === color} aria-label={name} title={name} className="vitrin-swatch" onClick={() => hero.setColor(kupa, name)}>
              <i style={{ background: swatchColor(MUG_MODELS[kupa.model], name) }} />
            </button>
          ))}
        </div>
      )}
      <p className="vitrin-error" role="alert">{hero.error}</p>
      <div className={`vitrin-ctas${hero.personalised ? ' is-two' : ''}`}>
        {hero.personalised ? (
          <>
            <button type="button" className="btn vitrin-order" onClick={() => hero.addToCart(kupa, field)} disabled={hero.busy !== null}>
              <CartIcon size={18} /> {hero.busy === 'sepet' ? 'Ekleniyor…' : 'Sepete ekle'}
            </button>
            <button type="button" className="btn vitrin-devam" onClick={() => hero.toEditor(kupa)} disabled={hero.busy !== null}>
              {hero.busy === 'devam' ? 'Açılıyor…' : 'Tasarıma devam et'}
            </button>
          </>
        ) : (
          <Link className="btn vitrin-order" href={hero.editorHref(kupa)} onClick={() => hero.count('basla')}>Tasarlamaya başlayın</Link>
        )}
      </div>
    </div>
  );
}
