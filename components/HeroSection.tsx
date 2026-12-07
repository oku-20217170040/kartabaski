'use client';

import KargoTarihi from '@/components/KargoTarihi';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import '@fontsource-variable/shantell-sans';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/types';
import MugPreview, { MugPreviewHandle } from '@/components/MugPreview';
import StilKarosu from '@/components/StilKarosu';
import { ArrowRightIcon, CloseIcon } from '@/components/icons';
import type { HeroMugHandle } from '@/components/mug3d/HeroMug3D';
import { CartIcon } from '@/components/cart/CartLink';
import { HERO_MUGS } from '@/lib/vitrin';
import { useCart } from '@/lib/cart-context';
import { saveFile } from '@/lib/cart-files';
import { productToCartItem } from '@/lib/cart-products';
import { isUsableImage, prepareUpload } from '@/lib/siparis-client';
import { usePrintPhoto } from '@/lib/use-print-photo';
import { trackEvent } from '@/lib/analytics-client';
import { saveHandoff } from '@/lib/tasarim/devir';
import type { HeroAction } from '@/lib/analytics-types';
import { layersText } from '@/lib/tasarim/model';
import { DECORATED, HeroStyle, STYLES, heroAssets, isDecorated, loadStyleFonts, styleLayers } from '@/lib/vitrin-stil';
import { KIS_NOTU } from '@/lib/kis-satiri';

/* three.js ana sayfayı bekletmesin: önce görsel görünür, üç boyut sonra açılır. */
const HeroMug3D = dynamic(() => import('@/components/mug3d/HeroMug3D'), { ssr: false });

const MAX_LEN = 40;
const SAMPLE = 'Önce kahve';

interface Props {
  lowestPrice?: number | null;
  /** Fotoğraftaki kupanın katalog kaydı (varsa). */
  mugProduct?: { slug: string; title: string; price: string; product: Product } | null;
  /** Kış mevsimi: üstteki satır ve kış stili görünür. */
  season?: boolean;
}

export default function HeroSection({ lowestPrice, mugProduct, season }: Props) {
  const router = useRouter();
  const cart = useCart();
  const preview = useRef<MugPreviewHandle>(null);
  const [text, setText] = useState('');
  const [colorIndex, setColorIndex] = useState(0);
  const [load3d, setLoad3d] = useState(false);
  const [ready3d, setReady3d] = useState(false);
  const [typing, setTyping] = useState(false);
  const mug3d = useRef<HeroMugHandle | null>(null);
  const [style, setStyle] = useState<HeroStyle>('duz');
  const [fontsReady, setFontsReady] = useState(false);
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

  // Stil yazı tipleri sayfa açıldıktan sonra iner; inince karolar ve kupa yeniden çizilir.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => { loadStyleFonts().then(() => { if (alive) setFontsReady(true); }).catch(() => {}); }, 800);
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  // Diğer renkler tıklanınca beklemesin.
  useEffect(() => {
    const timer = setTimeout(() => {
      HERO_MUGS.slice(1).forEach((m) => { new window.Image().src = `/vitrin/${m.file}.webp`; });
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Veri tasarrufunda üç boyut ancak fincana dokununca iner.
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const timer = setTimeout(() => setLoad3d(true), 500);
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

  const mug = HERO_MUGS[colorIndex];
  const printed = text || (file ? '' : SAMPLE);
  const personalised = Boolean(text.trim() || file);
  // Fotoğrafla birlikte yalnız iki düz stil: süslü düzenler tasarım ekranında kurulur.
  const decorated = !file && isDecorated(style) ? style : null;
  const font = style === 'el' ? 'el' : 'duz';
  const layers = useMemo(() => (decorated ? styleLayers(decorated, printed) : undefined), [decorated, printed]);
  // Yazı tipi inince yeni nesne: kupa yeniden çizilir.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const assets = useMemo(() => heroAssets(), [fontsReady]);
  const styles = DECORATED.filter((d) => d !== 'kis' || season);

  const pickStyle = (next: HeroStyle) => {
    setStyle(next);
    if (!isDecorated(next)) return;
    count('stil');
    loadStyleFonts().then(() => setFontsReady(true)).catch(() => {});
  };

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
      ...(decorated ? { style: decorated } : {}),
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
      const shot = await (mug3d.current ?? preview.current)?.snapshot(mug.field);
      const styled = decorated ? styleLayers(decorated, text.trim()) : undefined;
      // Süslü stilde yazı katmanlardan okunur (tasarım ekranıyla aynı).
      const written = styled ? layersText(styled) : text.trim();
      cart.save(productToCartItem(mugProduct.product, {
        color: mug.color,
        design: {
          photos,
          preview: shot ? await saveFile(shot) : undefined,
          layers: styled,
          text: written || undefined,
          font: !styled && written ? font : undefined,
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
      {season && (
        <Link className="vitrin-kis" href="/kis">
          <span className="wrap">
            <b>Kış kupaları</b>
            <span>{KIS_NOTU}</span>
            <ArrowRightIcon size={18} />
          </span>
        </Link>
      )}
      <div className="wrap vitrin-grid">
        <h1 id="vitrin-baslik" className="vitrin-title">
          <span>Kupanıza</span> <span>ne yazalım?</span>
        </h1>

        <div className="vitrin-stage" ref={stage}>
          <div className={`vitrin-fincan${ready3d ? ' is-3d-ready' : ''}`} onPointerDown={() => setLoad3d(true)}>
            <MugPreview
              ref={preview}
              mug={mug}
              text={printed}
              font={font}
              photo={print.image}
              placement={print.placement}
              layers={layers}
              assets={layers ? assets : undefined}
            />
            {load3d && (
              <HeroMug3D
                handle={mug3d}
                handleColor={mug.handle}
                label={`${mug.color} kulplu Latte Fincanı`}
                hold={typing}
                onReady={() => setReady3d(true)}
                onTouch={() => count('cevir')}
                text={printed}
                font={font}
                photo={print.image}
                placement={print.placement}
                layers={layers}
                assets={layers ? assets : undefined}
              />
            )}
          </div>
          {mugProduct && (
            <p className="vitrin-caption">
              <Link href={`/urun/${mugProduct.slug}`}>{mugProduct.title}, {mugProduct.price}</Link>
            </p>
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
              onFocus={(e) => { setTyping(true); showMug(e.currentTarget); }}
              onBlur={() => setTyping(false)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              autoComplete="off"
              enterKeyHint="done"
            />
            <span className="vitrin-count" aria-hidden="true">{text.length}/{MAX_LEN}</span>
          </span>

          <div className="vitrin-tools">
            <div className="vitrin-stiller" role="group" aria-label="Yazı stili">
              <button type="button" className="vitrin-stil" aria-label="Düz yazı" title="Düz yazı" aria-pressed={!decorated && font === 'duz'} onClick={() => pickStyle('duz')}>Aa</button>
              <button type="button" className="vitrin-stil is-hand" aria-label="El yazısı" title="El yazısı" aria-pressed={!decorated && font === 'el'} onClick={() => pickStyle('el')}>Aa</button>
              {!file && styles.map((d) => (
                <button key={d} type="button" className="vitrin-stil" aria-label={`${STYLES[d].name} stil`} title={STYLES[d].name} aria-pressed={decorated === d} onClick={() => pickStyle(d)}>
                  <StilKarosu style={d} ready={fontsReady} />
                </button>
              ))}
            </div>
            <label className="vitrin-tool vitrin-file">
              {file ? 'Değiştir' : <span>Fotoğraf<span className="vitrin-uzun"> ekleyin</span></span>}
              <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
            </label>
            {file && (
              <>
                <button type="button" className="vitrin-tool vitrin-arka" aria-pressed={print.removeBg} disabled={print.removing} onClick={print.toggleBackground}>
                  {print.removing ? 'Siliniyor…' : print.removeBg ? 'Arka plan geri' : 'Arka planı sil'}
                </button>
                <button type="button" className="vitrin-tool vitrin-kaldir" aria-label="Fotoğrafı kaldır" title="Fotoğrafı kaldır" onClick={() => setFile(null)}>
                  <CloseIcon size={18} />
                </button>
              </>
            )}
          </div>

          <div className="vitrin-colors">
            <p id="vitrin-renk">Kulp rengi: <b>{mug.color}</b></p>
            <div role="radiogroup" aria-labelledby="vitrin-renk" className="vitrin-swatches">
              {HERO_MUGS.map((m, i) => (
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
              <Link className="text-link" href="/sablonlar">Şablonlar</Link>
              <Link className="text-link" href="#urunler">Bütün kupalar</Link>
            </div>
          </div>

          <KargoTarihi className="vitrin-kargo" />

          <p className="vitrin-facts">
            Tek adet de basıyoruz, iki yüzüne ayrı fotoğraf da. Basmadan önce nasıl duracağını gönderiyoruz, onayınızdan sonra 3 iş gününde kargoda.
            {lowestPrice ? ` Kupalar ${lowestPrice.toLocaleString('tr-TR')}₺’den başlıyor.` : ''}
          </p>
        </div>
      </div>
    </section>
  );
}
