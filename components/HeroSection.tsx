'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import '@fontsource-variable/shantell-sans';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '@/types';
import MugPreview, { MugPreviewHandle, PrintFont } from '@/components/MugPreview';
import PhotoControls from '@/components/PhotoControls';
import { CartIcon } from '@/components/cart/CartLink';
import { VITRIN_MUGS } from '@/lib/vitrin';
import { useCart } from '@/lib/cart-context';
import { saveFile } from '@/lib/cart-files';
import { productToCartItem } from '@/lib/cart-products';
import { isUsableImage, prepareUpload } from '@/lib/siparis-client';
import { usePrintPhoto } from '@/lib/use-print-photo';
import { trackEvent } from '@/lib/analytics-client';
import { saveHandoff } from '@/lib/tasarim/devir';
import type { HeroAction } from '@/lib/analytics-types';

const MAX_LEN = 40;
const SAMPLE = 'Önce kahve';

interface Props {
  lowestPrice?: number | null;
  /** Fotoğraftaki kupanın katalog kaydı (varsa). */
  mugProduct?: { slug: string; title: string; price: string; product: Product } | null;
}

export default function HeroSection({ lowestPrice, mugProduct }: Props) {
  const router = useRouter();
  const cart = useCart();
  const preview = useRef<MugPreviewHandle>(null);
  const [text, setText] = useState('');
  const [colorIndex, setColorIndex] = useState(0);
  const [font, setFont] = useState<PrintFont>('duz');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<'sepet' | 'devam' | null>(null);
  const [error, setError] = useState('');
  const print = usePrintPhoto(file);
  const stage = useRef<HTMLDivElement>(null);
  const counted = useRef(new Set<HeroAction>());

  /** Vitrin sayaçları: her eylem sayfa açılışı başına bir kez. */
  const count = (action: HeroAction) => {
    if (counted.current.has(action)) return;
    counted.current.add(action);
    trackEvent('hero', { src: action });
  };

  /** Telefonda klavye açılırken kupa yazı alanının üstünde görünür kalsın. */
  const showMug = (input: HTMLInputElement) => {
    if (!window.matchMedia('(max-width: 560px)').matches) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const go = () => {
      if (document.activeElement === input) stage.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    };
    setTimeout(go, 350);
    // Klavye geç açılırsa tarayıcının kendi kaydırmasından sonra bir kez daha.
    window.visualViewport?.addEventListener('resize', () => setTimeout(go, 80), { once: true });
  };

  // Diğer renkler tıklanınca beklemesin.
  useEffect(() => {
    const timer = setTimeout(() => {
      VITRIN_MUGS.slice(1).forEach((m) => { new window.Image().src = `/vitrin/${m.file}.webp`; });
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setError('');
    // Bozuk dosya sepete girmesin diye seçilirken denenir.
    if (await isUsableImage(picked).catch(() => false)) {
      setFile(picked);
      count('foto');
    } else setError('Bu dosya açılamadı. JPG veya PNG bir fotoğraf deneyin.');
  };

  const mug = VITRIN_MUGS[colorIndex];
  const printed = text || (file ? '' : SAMPLE);
  const personalised = Boolean(text.trim() || file);

  const editorHref = mugProduct ? `/tasarla/${mugProduct.slug}?renk=${encodeURIComponent(mug.color)}` : '#urunler';

  /** Vitrinde yazılan ve eklenen, tasarım ekranına taşınır. */
  const toEditor = async () => {
    if (!mugProduct) return;
    setBusy('devam');
    setError('');
    count('devam');
    let photo: string | undefined;
    // Fotoğraf cihaza yazılamazsa (gizli mod) yazı yine taşınır, ekran fotoğrafı yeniden ister.
    if (file) photo = await prepareUpload(file).then(saveFile).catch(() => undefined);
    saveHandoff({
      slug: mugProduct.slug,
      text: text.trim(),
      font,
      ...(photo ? { photo, placement: print.placement, removeBg: print.removeBg } : {}),
      ...(file && !photo ? { photoLost: true } : {}),
      at: Date.now(),
    });
    router.push(editorHref);
  };

  const addToCart = async () => {
    if (!mugProduct) return;
    setBusy('sepet');
    setError('');
    try {
      const photos = file ? [await saveFile(await prepareUpload(file))] : [];
      const shot = await preview.current?.snapshot(mug.field);
      cart.save(productToCartItem(mugProduct.product, {
        color: mug.color,
        design: {
          photos,
          preview: shot ? await saveFile(shot) : undefined,
          text: text.trim() || undefined,
          font: text.trim() ? font : undefined,
          placement: file ? print.placement : undefined,
          removeBg: file && print.removeBg ? true : undefined,
        },
      }));
      trackEvent('cart_add', { slug: mugProduct.slug, qty: 1 });
      count('sepet');
      router.push('/sepet');
    } catch {
      setError('Sepete eklenemedi. Tarayıcınız gizli moddaysa fotoğraf saklanamayabilir.');
      setBusy(null);
    }
  };

  return (
    <section
      className="vitrin"
      aria-labelledby="vitrin-baslik"
      style={{ ['--field' as string]: mug.field, ['--on-field' as string]: mug.onField }}
    >
      <div className="wrap vitrin-grid">
        <h1 id="vitrin-baslik" className="vitrin-title">
          <span>Kupanıza</span> <span>ne yazalım?</span>
        </h1>

        <div className="vitrin-stage" ref={stage}>
          <MugPreview
            ref={preview}
            mug={mug}
            text={printed}
            font={font}
            photo={print.image}
            placement={print.placement}
            onPlacementChange={print.setPlacement}
          />
          {!file && mugProduct && (
            <p className="vitrin-caption">
              <Link href={`/urun/${mugProduct.slug}`}>{mugProduct.title}, {mugProduct.price}</Link>
            </p>
          )}
          {file && (
            <PhotoControls
              placement={print.placement}
              onChange={print.setPlacement}
              removeBg={print.removeBg}
              removing={print.removing}
              onToggleBg={print.toggleBackground}
              onRemove={() => setFile(null)}
            />
          )}
        </div>

        <div className="vitrin-form">
          <label className="vitrin-label" htmlFor="vitrin-metin">Yazın, kupanın üstünde görün</label>
          <span className="vitrin-input">
            <input
              id="vitrin-metin"
              type="text"
              value={text}
              maxLength={MAX_LEN}
              placeholder="İyi ki doğdun Elif"
              onChange={(e) => { setText(e.target.value); if (e.target.value.trim()) count('yazi'); }}
              onFocus={(e) => showMug(e.currentTarget)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              autoComplete="off"
              enterKeyHint="done"
            />
            <span className="vitrin-count" aria-hidden="true">{text.length}/{MAX_LEN}</span>
          </span>

          <div className="vitrin-tools">
            <button type="button" className="vitrin-tool" aria-pressed={font === 'duz'} onClick={() => setFont('duz')}>
              Düz yazı
            </button>
            <button type="button" className="vitrin-tool is-hand" aria-pressed={font === 'el'} onClick={() => setFont('el')}>
              El yazısı
            </button>
            <label className="vitrin-tool vitrin-file">
              {file ? 'Başka fotoğraf' : <span>Fotoğraf<span className="vitrin-uzun"> ekleyin</span></span>}
              <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
            </label>
          </div>

          <div className="vitrin-colors">
            <p id="vitrin-renk">Kulp rengi: <b>{mug.color}</b></p>
            <div role="radiogroup" aria-labelledby="vitrin-renk" className="vitrin-swatches">
              {VITRIN_MUGS.map((m, i) => (
                <button
                  key={m.file}
                  type="button"
                  role="radio"
                  aria-checked={colorIndex === i}
                  aria-label={m.color}
                  title={m.color}
                  className="vitrin-swatch"
                  onClick={() => setColorIndex(i)}
                >
                  <i style={{ background: m.handle }} />
                </button>
              ))}
            </div>
          </div>

          <p className="vitrin-error" role="alert">{error || print.error}</p>

          <div className={`vitrin-ctas${mugProduct && personalised ? ' is-two' : ''}`}>
            {mugProduct && personalised ? (
              <>
                <button type="button" className="btn vitrin-order" onClick={addToCart} disabled={busy !== null || print.removing}>
                  <CartIcon size={18} /> {busy === 'sepet' ? 'Ekleniyor…' : 'Sepete ekle'}
                </button>
                <button type="button" className="btn vitrin-devam" onClick={toEditor} disabled={busy !== null || print.removing}>
                  {busy === 'devam' ? 'Açılıyor…' : 'Tasarıma devam et'}
                </button>
              </>
            ) : (
              <Link className="btn vitrin-order" href={editorHref} onClick={() => count('basla')}>
                Tasarlamaya başlayın
              </Link>
            )}
            <div className="vitrin-alt">
              {/* Telefonda fiyat kupanın altı yerine düğmenin altında durur. */}
              {mugProduct && <Link className="text-link vitrin-fiyat" href={`/urun/${mugProduct.slug}`}>{mugProduct.title}, {mugProduct.price}</Link>}
              <Link className="text-link" href="#urunler">Bütün kupalar</Link>
            </div>
          </div>

          <p className="vitrin-facts">
            Tek adet de basıyoruz, iki yüzüne ayrı fotoğraf da. Basmadan önce nasıl duracağını gönderiyoruz, onayınızdan sonra 3 iş gününde kargoda.
            {lowestPrice ? ` Kupalar ${lowestPrice.toLocaleString('tr-TR')}₺’den başlıyor.` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
