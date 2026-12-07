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
import { HeroDesign, HeroSide, compactSide, sideAssets } from '@/lib/vitrin-tasarim';
import type { PrintContent } from '@/lib/mug-print';
import { trackEvent } from '@/lib/analytics-client';
import { saveHandoff } from '@/lib/tasarim/devir';
import type { HeroAction } from '@/lib/analytics-types';
import { layersText, wantsCut } from '@/lib/tasarim/model';
import { DECORATED, HeroStyle, STYLES, heroAssets, isDecorated, loadStyleFonts, styleLayers } from '@/lib/vitrin-stil';
import { KIS_NOTU } from '@/lib/kis-satiri';

/* three.js ana sayfayı bekletmesin: önce görsel görünür, üç boyut sonra açılır. */
const HeroMug3D = dynamic(() => import('@/components/mug3d/HeroMug3D'), { ssr: false });
/* Yerleştirme penceresi yalnız fotoğraf eklenince iner. */
const VitrinPanel = dynamic(() => import('@/components/VitrinPanel'), { ssr: false });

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
  /** Fotoğraflı tasarım (iki yüz); varsa vitrindeki yazı alanı yerine bu basılır. */
  const [design, setDesign] = useState<HeroDesign | null>(null);
  const [panel, setPanel] = useState<{ incoming: File | null } | null>(null);
  const [busy, setBusy] = useState<'sepet' | 'devam' | null>(null);
  const [error, setError] = useState('');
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
      setPanel({ incoming: picked });
      count('foto');
    } else setError('Bu dosya açılamadı. JPG veya PNG bir fotoğraf deneyin.');
  };

  const mug = HERO_MUGS[colorIndex];
  const printed = text || SAMPLE;
  const personalised = Boolean(text.trim() || design);
  // Fotoğraflı tasarımda süslü stil yoktur: süslü düzenler tasarım ekranında kurulur.
  const decorated = !design && isDecorated(style) ? style : null;
  const font = style === 'el' ? 'el' : 'duz';
  const layers = useMemo(() => (decorated ? styleLayers(decorated, printed) : undefined), [decorated, printed]);
  // Yazı tipi inince yeni nesne: kupa yeniden çizilir.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const assets = useMemo(() => heroAssets(), [fontsReady]);
  const styles = DECORATED.filter((d) => d !== 'kis' || season);

  const content = (side: HeroSide): PrintContent => ({ text: '', font: 'duz', photo: null, layers: side.layers, assets: sideAssets(side) });
  const front: PrintContent = useMemo(
    () => (design ? content(design.front) : { text: printed, font, photo: null, layers, assets: layers ? assets : undefined }),
    [design, printed, font, layers, assets],
  );
  const back = useMemo(() => (design?.back.layers.length ? content(design.back) : undefined), [design]);

  const pickStyle = (next: HeroStyle) => {
    setStyle(next);
    if (!isDecorated(next)) return;
    count('stil');
    loadStyleFonts().then(() => setFontsReady(true)).catch(() => {});
  };

  const editorHref = mugProduct ? `/tasarla/${mugProduct.slug}?renk=${encodeURIComponent(mug.color)}` : '#urunler';

  /** Yüzün fotoğraflarını cihaza yazar; sepet ve tasarım ekranı aynı biçimi okur. */
  const savedSide = async (side: HeroSide) => {
    const kept = compactSide(side);
    const photos: string[] = [];
    for (const p of kept.photos) photos.push(await saveFile(await prepareUpload(p.file)));
    return { photos, layers: kept.layers, text: layersText(kept.layers) || undefined, removeBg: wantsCut(kept.layers) || undefined };
  };
  const savedDesign = async (d: HeroDesign) => ({
    front: await savedSide(d.front),
    back: d.back.layers.length ? await savedSide(d.back) : undefined,
  });

  /** Vitrinde yazılan ve eklenen, tasarım ekranına taşınır. */
  const toEditor = async () => {
    if (!mugProduct) return;
    setBusy('devam');
    setError('');
    count('devam');
    // Fotoğraf cihaza yazılamazsa (gizli mod) yazı yine taşınır, ekran fotoğrafı yeniden ister.
    const sides = design ? await savedDesign(design).catch(() => null) : undefined;
    saveHandoff({
      slug: mugProduct.slug,
      text: text.trim(),
      font,
      ...(decorated ? { style: decorated } : {}),
      ...(sides ? { sides } : {}),
      ...(sides === null ? { photoLost: true } : {}),
      at: Date.now(),
    });
    router.push(editorHref);
  };

  const addToCart = async () => {
    if (!mugProduct) return;
    setBusy('sepet');
    setError('');
    try {
      const sides = design ? await savedDesign(design) : null;
      const shot = mug3d.current
        ? await mug3d.current.snapshot(mug.field, Boolean(sides?.back))
        : await preview.current?.snapshot(mug.field);
      const styled = decorated ? styleLayers(decorated, text.trim()) : undefined;
      // Süslü stilde yazı katmanlardan okunur (tasarım ekranıyla aynı).
      const written = styled ? layersText(styled) : text.trim();
      const kept = shot ? await saveFile(shot) : undefined;
      cart.save(productToCartItem(mugProduct.product, {
        color: mug.color,
        design: sides
          ? { ...sides.front, back: sides.back, preview: kept }
          : { photos: [], preview: kept, layers: styled, text: written || undefined, font: !styled && written ? font : undefined },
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
            <MugPreview ref={preview} mug={mug} mirrored {...front} />
            {load3d && (
              <HeroMug3D
                handle={mug3d}
                handleColor={mug.handle}
                label={`${mug.color} kulplu Latte Fincanı`}
                hold={typing || Boolean(panel)}
                onReady={() => setReady3d(true)}
                onTouch={() => count('cevir')}
                {...front}
                back={back}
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
          {!design && (
            <>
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
            </>
          )}

          <div className="vitrin-tools">
            {design ? (
              <>
                <button type="button" className="vitrin-tool vitrin-duzenle" onClick={() => setPanel({ incoming: null })}>
                  Tasarımı düzenle
                </button>
                <button type="button" className="vitrin-tool vitrin-kaldir" aria-label="Tasarımı kaldır" title="Tasarımı kaldır" onClick={() => setDesign(null)}>
                  <CloseIcon size={18} />
                </button>
              </>
            ) : (
              <>
                <div className="vitrin-stiller" role="group" aria-label="Yazı stili">
                  <button type="button" className="vitrin-stil" aria-label="Düz yazı" title="Düz yazı" aria-pressed={!decorated && font === 'duz'} onClick={() => pickStyle('duz')}>Aa</button>
                  <button type="button" className="vitrin-stil is-hand" aria-label="El yazısı" title="El yazısı" aria-pressed={!decorated && font === 'el'} onClick={() => pickStyle('el')}>Aa</button>
                  {styles.map((d) => (
                    <button key={d} type="button" className="vitrin-stil" aria-label={`${STYLES[d].name} stil`} title={STYLES[d].name} aria-pressed={decorated === d} onClick={() => pickStyle(d)}>
                      <StilKarosu style={d} ready={fontsReady} />
                    </button>
                  ))}
                </div>
                <label className="vitrin-tool vitrin-file">
                  <span>Fotoğraf<span className="vitrin-uzun"> ekleyin</span></span>
                  <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                </label>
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

          <p className="vitrin-error" role="alert">{error}</p>

          <div className={`vitrin-ctas${mugProduct && personalised ? ' is-two' : ''}`}>
            {mugProduct && personalised ? (
              <>
                <button type="button" className="btn vitrin-order" onClick={addToCart} disabled={busy !== null}>
                  <CartIcon size={18} /> {busy === 'sepet' ? 'Ekleniyor…' : 'Sepete ekle'}
                </button>
                <button type="button" className="btn vitrin-devam" onClick={toEditor} disabled={busy !== null}>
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
      {panel && (
        <VitrinPanel
          initial={design}
          incoming={panel.incoming}
          text={text}
          font={font}
          color={mug.color}
          handleColor={mug.handle}
          field={mug.field}
          onField={mug.onField}
          onClose={(next) => { setDesign(next); setPanel(null); }}
        />
      )}
    </section>
  );
}
