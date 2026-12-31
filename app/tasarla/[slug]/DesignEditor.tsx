'use client';

import { useTukenen } from '@/components/StokProvider';
import { colorSoldOut, productSoldOut, stockLabel } from '@/lib/stok';
import { useRouter } from 'next/navigation';
import '@fontsource-variable/shantell-sans';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '@/types';
import MugPreview, { MugPreviewHandle } from '@/components/MugPreview';
import Mug3D from '@/components/mug3d/Mug3DLazy';
import type { Mug3DHandle } from '@/components/mug3d/Mug3D';
import Tahta from '@/components/tasarim/Tahta';
import AracCubugu from '@/components/tasarim/AracCubugu';
import Pencere from '@/components/tasarim/Pencere';
import { Menu, MenuItem, Panel, UstCubuk, YuzSecici } from '@/components/tasarim/Studyo';
import AracPaneli from '@/components/tasarim/panel/AracPaneli';
import SusPaneli from '@/components/tasarim/panel/SusPaneli';
import { DesenPaneli, YaziPaneli } from '@/components/tasarim/panel/Galeriler';
import SablonPaneli from '@/components/tasarim/panel/SablonPaneli';
import { FotoPaneli, KatmanListesi, KupaPaneli } from '@/components/tasarim/panel/KupaFotoKatman';
import {
  ICart, IClear, IClose, ICopy, IDownload, ILayers, IMug, IPattern, IPhoto, IPlus, IRedo, ISticker, ITemplates, IText, IUndo, IVideo,
  ILock, IShare,
} from '@/components/tasarim/ikonlar';
import { TAB_TITLES, TOOL_TITLES, Tab, Tool } from '@/components/tasarim/turler';
import { MUG_MODELS, SNAPSHOT_BACKGROUND, mugModelFor, mugPalette, printSize, swatchColor } from '@/lib/mug3d';
import { drawPrint } from '@/lib/mug-print';
import { SIDES, SIDE_LABELS, SideId } from '@/lib/design-sides';
import { useCart } from '@/lib/cart-context';
import AdetFiyatlari from '@/components/AdetFiyatlari';
import { nudge, tiersFor, unitPriceAt } from '@/lib/indirim';
import TesvikKutusu from '@/components/TesvikKutusu';
import KargoTarihi from '@/components/KargoTarihi';
import { newId, saveFile } from '@/lib/cart-files';
import { cartImageSrc, productToCartItem } from '@/lib/cart-products';
import { MAX_CART_ITEMS, MAX_QTY, NOTE_MAX, clampQty, copyLine } from '@/lib/cart';
import TasarimSeti from '@/components/tasarim/TasarimSeti';
import type { CartItem } from '@/lib/cart-types';
import { isUsableImage } from '@/lib/siparis-client';
import { MAX_LINE_PHOTOS } from '@/lib/siparis-types';
import { VITRIN_MUGS, VITRIN_PRODUCT_SLUG } from '@/lib/vitrin';
import { displayTitle, formatPriceRange } from '@/lib/format';
import { getPriceMin, getSlug, getTitle } from '@/lib/product-utils';
import { lineHref } from '@/lib/configurator-lines';
import type { DesignSide } from '@/lib/cart-types';
import VideoStudyosu from '@/components/video/VideoLazy';
import Masa from '@/components/video/kurgu/MasaLazy';
import { takeDesign } from '@/components/video/kurgu/tasarim-al';
import { emptyProject, type Project } from '@/lib/video/kurgu/proje';
import { mugClip } from '@/lib/video/kurgu/oto-kurgu';
import { PALETTES } from '@/lib/video/sablonlar';
import type { VideoMug } from '@/lib/actions-video';
import { trackEvent } from '@/lib/analytics-client';
import { useMediaQuery } from '@/lib/use-media-query';
import { Side, applyReady, copySide, emptySide, insertPhotoLayer, isEmptySide, placePhoto, removePhoto, setReady } from '@/lib/tasarim/belge';
import { ReadyTemplate, layersForTemplate, readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import { useAuth } from '@/lib/auth-context';
import { saveLayoutTemplateAction } from '@/lib/actions';
import { cloudinaryUrl } from '@/lib/format';
import { hitLayer, Geometry } from '@/lib/tasarim/ciz';
import { PatternStyle, TextStyle, patternFrom } from '@/lib/tasarim/hazir-parcalar';
import { moveTo } from '@/lib/tasarim/hareket';
import { arrange } from '@/lib/tasarim/kolaj';
import {
  Layer, MAX_LAYERS, ShapeSet, addLayer, duplicateLayer, layersText, moveLayer, printableLayers, removeLayer,
  shapeLayer, textLayer, updateLayer, wantsCut,
} from '@/lib/tasarim/model';
import { Template, applyTemplate, slotBox, templateById } from '@/lib/tasarim/sablonlar';
import { handoffSide, saveHandoff, takeHandoff } from '@/lib/tasarim/devir';
import type { MugChoice } from '@/lib/hero-kupalar';
import { clearSavedDesign, loadSavedDesign, storeDesign, DraftSide } from '@/lib/tasarim/taslak';
import { openShare, shareDesign } from '@/lib/tasarim/paylas-istemci';
import { useDoc } from '@/lib/tasarim/use-belge';
import { useSide } from '@/lib/tasarim/use-yuz';
import '@/components/cart/cart.css';
import '@/components/tasarim/studyo.css';

interface Props {
  product: Product;
  /** Geçilebilecek diğer kupalar (bu kupa dahil). */
  mugs?: MugChoice[];
  initialColor?: string;
  /** Sepetteki satır düzenleniyorsa anahtarı. */
  lineKey?: string;
  /** Yönetim panelinden eklenen hazır tasarımlar. */
  designs?: ReadyTemplate[];
  /** Son günlerde en çok seçilen şablonların kimlikleri. */
  popular?: string[];
  /** Vitrinden gelinen şablon (?sablon=). */
  startTemplate?: string;
  /** Vitrinden gelinen başlık (?grup=). */
  startGroup?: string;
  /** Paylaşım bağlantısıyla açıldıysa kodu: tasarım kilitli gösterilir. */
  shareToken?: string;
  /** Yönetim panelinden video için açıldı: sepet yerine video stüdyosuna gider, sepete dokunmaz. */
  forVideo?: boolean;
  /** Otomatik kur akışından açıldı: "Devam" deyince bu bardak tasarımıyla doğrudan Otomatik kur açılır. */
  forAuto?: boolean;
  videoMugs?: VideoMug[];
}

interface Grab { side: SideId; layer: Layer; g: Geometry; x: number; y: number; tag: string }

const same = (a: string, b: string) => a.toLocaleLowerCase('tr-TR') === b.toLocaleLowerCase('tr-TR');
/** Yeni yazı ve süsler üst üste binmesin diye sırayla bu yerlere konur. */
const TEXT_SPOTS = [0.5, 0.8, 0.2, 0.65, 0.35];
const SHAPE_SPOTS: [number, number][] = [[0.14, 0.3], [0.86, 0.3], [0.14, 0.72], [0.86, 0.72], [0.5, 0.2], [0.5, 0.8], [0.32, 0.5], [0.68, 0.5]];

/** Cihaza kaydedilemeyen fotoğraf taslağa girmez. */
function draftSide(side: Side): DraftSide {
  let kept = side;
  for (let i = side.photos.length - 1; i >= 0; i -= 1) if (!side.photos[i].fileId) kept = removePhoto(kept, i);
  return { layers: kept.layers, photos: kept.photos.map((p) => p.fileId!), ready: kept.ready, slots: kept.slots };
}

/** Sipariş penceresindeki önizleme resmi; görseller hazır olunca bir kez alınır. */
function FinishShot({ make, ready }: { make: () => Promise<Blob | null>; ready: boolean }) {
  const [url, setUrl] = useState('');
  const maker = useRef(make);
  maker.current = make;
  useEffect(() => {
    if (!ready) return;
    let made = '';
    let alive = true;
    maker.current().then((blob) => {
      if (!blob || !alive) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    }).catch(() => {});
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [ready]);
  return (
    <div className="std-finish-shot">
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Tasarımınızın önizlemesi" />
      )}
    </div>
  );
}

// Depolama kapalı tarayıcıda bildirim yalnız yeniden görünür.
const slowSeen = () => { try { return Boolean(sessionStorage.getItem('yavas-3b')); } catch { return false; } };
const hideSlow = () => { try { sessionStorage.setItem('yavas-3b', '1'); } catch { /* saklanamazsa önemli değil */ } };

export default function DesignEditor({ product, mugs = [], initialColor, lineKey, designs = [], popular = [], startTemplate, startGroup, shareToken, forVideo = false, forAuto = false, videoMugs = [] }: Props) {
  const router = useRouter();
  const cart = useCart();
  const slug = getSlug(product);
  /** Video tasarımı, aynı cihazda yarım kalan sipariş tasarımının üzerine yazmaz. */
  const draftKey = forVideo ? `video:${slug}` : slug;
  const title = displayTitle(getTitle(product));
  const colors = (product.colors ?? []).map((c) => c.name);
  // Vitrinden gelen renk katalogda yoksa da seçenek olarak görünür.
  const mugColors = slug === VITRIN_PRODUCT_SLUG ? VITRIN_MUGS.map((m) => m.color) : [];

  const gone = useTukenen(product.id);
  const [color, setColor] = useState(initialColor || colors.find((c) => !colorSoldOut(gone, c)) || colors[0] || mugColors[0] || '');
  const [qty, setQty] = useState(1);
  const [twoSided, setTwoSided] = useState(false);
  const [side, setSide] = useState<SideId>('front');
  /** Üç boyutlu kupanın döndüğü yüz: kupadan tutarken değişmez, yoksa parmağın altından kayar. */
  const [view, setView] = useState<SideId>('front');
  const [needsDesign, setNeedsDesign] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  /** Açık menü sekmesi ve seçili öğenin açık aracı. */
  const [tab, setTab] = useState<Tab | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [finish, setFinish] = useState(false);
  /** Paylaşılan tasarım: kilidi açılana kadar yalnız bakılır, cihazdaki taslağa yazılmaz. */
  const [locked, setLocked] = useState(Boolean(shareToken));
  const [shareLink, setShareLink] = useState('');
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  /** Şablonlarda görünecek isim. */
  const [templateName, setTemplateName] = useState('');
  /** Her yüze son uygulanan şablon: sepete eklenince sayılır. */
  const used = useRef<Partial<Record<SideId, string>>>({});
  const desktop = useMediaQuery('(min-width: 900px)') === true;
  const [restored, setRestored] = useState(false);
  /** Kayıtlı tasarım yüklenmeden üzerine yazılmasın. */
  const [hydrated, setHydrated] = useState(false);
  const preview = useRef<MugPreviewHandle>(null);
  const view3d = useRef<Mug3DHandle>(null);
  const grab = useRef<Grab | null>(null);
  const loaded = useRef(false);
  const finished = useRef(false);
  /** Ekrandaki tasarımın sepet satırı; yoksa henüz kaydedilmemiş yeni tasarım. */
  const [key, setKey] = useState(lineKey);
  const [setOpen, setSetOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [notice, setNotice] = useState('');
  /** Kayıtlar sırayla yapılır: geç biten eski kayıt yenisini ezmesin. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  /** Satırın son kaydedilen hâli: değişmediyse yeniden yazılmaz. */
  const saved = useRef<{ key: string; sig: string } | null>(null);

  const options = Array.from(new Set([...colors, ...(color && !colors.some((c) => same(c, color)) ? [color] : [])]));
  const [flat, setFlat] = useState(false);
  /** Tarayıcının grafik hızlandırması kapalı: kupa ağır döner, nasıl açılacağı gösterilir. */
  const [slow, setSlow] = useState<'' | 'haber' | 'yardim'>('');
  const model = flat ? null : mugModelFor(getTitle(product));
  // Üç boyut yoksa (eski cihaz) fotoğraflı düz önizlemeye dönülür.
  const mug = !model && slug === VITRIN_PRODUCT_SLUG ? VITRIN_MUGS.find((m) => same(m.color, color)) : undefined;
  const colors3d = useMemo(() => (model ? mugPalette(model, color) : null), [model, color]);
  const printModel = mugModelFor(getTitle(product)) ?? MUG_MODELS.luks;
  const sheet = useMemo(() => printSize(printModel, 900), [printModel]);
  const boardColor = mugPalette(printModel, color).body;

  const store = useDoc();
  const front = useSide(store.doc.front, sheet, printModel);
  const back = useSide(store.doc.back, sheet, printModel);
  const renders = { front, back };
  const editing: SideId = twoSided ? side : 'front';
  const current = store.doc[editing];
  const render = renders[editing];
  const layer = current.layers.find((l) => l.id === selected);
  const other: SideId = editing === 'front' ? 'back' : 'front';
  /** Fotoğraf sınırı iki yüzün toplamıdır. */
  const room = MAX_LINE_PHOTOS - (twoSided ? store.doc[other].photos.length : 0);
  const sideName = twoSided ? SIDE_LABELS[editing] : '';
  const colorImage = product.colors?.find((c) => same(c.name, color))?.images?.[0] ?? product.images?.[0];
  const photoLayers = current.layers.filter((l) => l.kind === 'photo');
  const hasSlots = Boolean(current.slots?.length);
  const hasContent = !isEmptySide(store.doc.front) || (twoSided && !isEmptySide(store.doc.back));
  const blurry = (twoSided ? SIDES : (['front'] as SideId[])).find((id) => Array.from(renders[id].sharp.values()).includes('zayif'));
  const loading = front.loading || (twoSided && back.loading);

  /** Öğe seçilince telefonda menü paneli kapanır, araç çubuğu görünür. */
  const select = (id: string | null) => {
    setSelected(id);
    setTool(null);
    if (id && !desktop) setTab(null);
  };

  const selectSide = (id: SideId) => {
    setSide(id);
    setView(id);
    select(null);
  };

  const pickTab = (next: Tab) => {
    setTool(null);
    setTab((now) => (now === next && !desktop ? null : next));
  };

  /** Sepetteki bir satırı ekrana getirir. */
  const loadLine = async (line: CartItem) => {
    const d = line.design;
    setColor(line.color ?? '');
    setQty(line.qty);
    setNote(line.note ?? '');
    setNeedsDesign(Boolean(d?.needsDesign));
    setTwoSided(Boolean(d?.back));
    await store.restore(d ?? { photos: [] }, d?.back);
  };

  // Sepetten "Düzenle" ya da yarım kalan tasarım: biri yüklenir.
  useEffect(() => {
    if (!cart.ready || loaded.current) return;
    loaded.current = true;
    const load = async () => {
      if (shareToken) {
        const shared = await openShare(shareToken);
        if (!initialColor && shared.color) setColor(shared.color);
        setTwoSided(shared.twoSided);
        await store.restore(shared.front, shared.back);
        return;
      }
      if (lineKey) {
        const line = cart.items.find((i) => i.key === lineKey);
        if (line) await loadLine(line);
        else setKey(undefined);
        return;
      }
      const saved = loadSavedDesign(draftKey);
      if (saved) {
        if (!initialColor && saved.color) setColor(saved.color);
        setQty(clampQty(saved.qty));
        setNote(saved.note.slice(0, NOTE_MAX));
        setNeedsDesign(saved.needsDesign);
        setTwoSided(saved.twoSided);
        await store.restore(saved.front, saved.back);
      }
      const wanted = startTemplate ? templateById(startTemplate) : undefined;
      if (wanted) {
        // Yarım kalan tasarım varsa "geri al" ona döner.
        store.change('front', (s) => ({ ...s, ready: undefined, ...applyTemplate(s.layers, wanted, s.photos.length, '') }));
        used.current.front = wanted.id;
        trackEvent('tpl_pick', { slug: wanted.id });
        // Sayfa yenilenince şablon, yapılan değişikliklerin üstüne yeniden basılmasın.
        const url = new URL(window.location.href);
        url.searchParams.delete('sablon');
        window.history.replaceState(window.history.state, '', url);
      }
      // Ana sayfa vitrininde yazılan ve eklenen, ön yüzün tasarımı olur.
      const handed = wanted ? null : takeHandoff(slug);
      if (handed) {
        await store.put('front', handoffSide(handed));
        if (handed.sides) {
          if (handed.sides.back) await store.put('back', handed.sides.back);
          setTwoSided(Boolean(handed.sides.back));
        }
        if (handed.moved) {
          setQty(clampQty(handed.moved.qty));
          setNote(handed.moved.note.slice(0, NOTE_MAX));
          setNeedsDesign(handed.moved.needsDesign);
          setNotice(`Tasarımınız ${title} üzerinde.${handed.moved.inCart ? ' Önceki kupanız sepette duruyor.' : ''}`);
          if (window.matchMedia('(min-width: 900px)').matches) setTab('kupa');
        }
        if (handed.photoLost) setError('Fotoğraf taşınamadı. “Fotoğraf” bölümünden yeniden ekleyin.');
      } else if (!wanted && saved) setRestored(true);
    };
    load().catch((e) => setError(shareToken && e instanceof Error ? e.message : 'Kayıtlı tasarım yüklenemedi.')).finally(() => setHydrated(true));
    // Bir kez yüklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.ready]);

  // Yarım kalan tasarım cihazda saklanır (sepet satırı düzenlenirken saklanmaz).
  useEffect(() => {
    if (!hydrated || key || locked || finished.current) return;
    const timer = setTimeout(() => {
      if (finished.current) return;
      if (isEmptySide(store.doc.front) && isEmptySide(store.doc.back) && !note.trim()) { clearSavedDesign(draftKey); return; }
      storeDesign(draftKey, {
        at: Date.now(), color, qty, twoSided, needsDesign, note,
        front: draftSide(store.doc.front), back: draftSide(store.doc.back),
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [hydrated, key, locked, draftKey, store.doc, color, qty, twoSided, needsDesign, note]);

  // Geri al / yinele kısayolları; yazı kutusunda tarayıcınınki çalışır.
  const { undo, redo } = store;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as HTMLElement).closest('input, textarea, dialog')) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (key === 'y' || (key === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const full = current.layers.length >= MAX_LAYERS;
  const add = (next: Layer, open?: Tool) => {
    if (full && next.kind !== 'pattern') { setError(`En fazla ${MAX_LAYERS} öğe eklenebilir.`); return; }
    store.setLayers(editing, (list) => addLayer(list, next));
    setSelected(next.id);
    setTool(open ?? null);
    if (!desktop || open) setTab(null);
    setError('');
  };

  /** Hazır stille ya da düz yazı ekler ve yazma panelini açar. */
  const addText = (style: TextStyle) => {
    const texts = current.layers.filter((l) => l.kind === 'text').length;
    const withPhoto = photoLayers.length > 0;
    add(textLayer({
      ...style.patch,
      text: style.text,
      y: withPhoto && !texts ? 0.82 : TEXT_SPOTS[texts % TEXT_SPOTS.length],
      s: withPhoto || texts ? 0.15 : 0.22,
    }), 'metin');
  };

  const addShape = (set: ShapeSet, name: string) => {
    const [x, y] = SHAPE_SPOTS[current.layers.filter((l) => l.kind === 'shape').length % SHAPE_SPOTS.length];
    add(shapeLayer(set, name, { x, y, s: 0.3 }));
  };

  /** Bir yüzde tek desen olur; yenisi eskisinin yerini alır. */
  const addPattern = (style: PatternStyle) => add(patternFrom(style));

  /** Yönetim panelinden eklenen hazır tasarım: görsel yüzü kaplar, şablon uygulanır, fotoğraf eklenir. */
  const pickDesign = (design: ReadyTemplate) => {
    if (design.kind === 'sablon') {
      pickTemplate(readyAsTemplate(design), design.image ? { id: design.id, name: design.name, image: design.image } : undefined);
      return;
    }
    if (design.kind === 'foto') {
      void addReadyPhoto(design);
      return;
    }
    store.change(editing, (s) => applyReady(s, { id: design.id, name: design.name, image: design.image }));
    select(null); if (!desktop) setTab(null);
  };

  const pickTemplate = (template: Template, ready?: { id: string; name: string; image: string }) => {
    store.change(editing, (s) => ({ ...s, ready, ...applyTemplate(s.layers, template, s.photos.length, templateName) }));
    used.current[editing] = template.id;
    trackEvent('tpl_pick', { slug: template.id });
    select(null);
    if (!desktop) setTab(null);
  };

  /** Hazır fotoğraf, müşterinin kendi fotoğrafı gibi eklenir: siparişle birlikte gönderilir. */
  const addReadyPhoto = async (design: ReadyTemplate) => {
    if (current.photos.length >= room) { setError(`En fazla ${MAX_LINE_PHOTOS} fotoğraf eklenebilir.`); return; }
    setError('');
    setAdding(true);
    try {
      const res = await fetch(cloudinaryUrl(design.image, 'f_jpg,q_90,w_2400,c_limit'));
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], `${design.name || 'hazir-foto'}.jpg`, { type: blob.type || 'image/jpeg' });
      await store.addFiles(editing, [file], sheet);
      if (!desktop) setTab(null);
    } catch {
      setError('Hazır fotoğraf eklenemedi. Bağlantınızı kontrol edip yeniden deneyin.');
    } finally {
      setAdding(false);
    }
  };

  /** Yönetici: bu yüzü "Hazır tasarımlar → Şablonlar" altına kaydeder. */
  const { isAdmin } = useAuth();
  const [video, setVideo] = useState(false);
  const [autoMasa, setAutoMasa] = useState<Project | null>(null);
  const [autoBusy, setAutoBusy] = useState(false);
  const saveAsTemplate = async () => {
    const layers = layersForTemplate(current.layers, Boolean(current.ready?.image));
    if (!layers.length) { setError('Kaydetmek için önce bir tasarım yapın.'); return; }
    const name = window.prompt('Şablonun adı (müşteri görür):', '')?.trim();
    if (!name) return;
    const category = window.prompt('Kategori (ör. Ayet & Hadis, Sevgi & Aile):', 'Diğer')?.trim() || 'Diğer';
    const result = await saveLayoutTemplateAction({ name, category, layers, image: current.ready?.image });
    window.alert(result.error ?? `"${name}" kaydedildi. Birkaç dakika içinde Şablonlar → Hazır tasarımlar altında görünür.`);
  };

  const addPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!picked.length) return;
    setError('');
    setAdding(true);
    try {
      const usable = await Promise.all(picked.map((f) => isUsableImage(f, true).catch(() => false)));
      const files = picked.filter((_, i) => usable[i]);
      const rejected = picked.filter((_, i) => !usable[i]).map((f) => f.name);
      const free = Math.max(0, room - current.photos.length);
      if (rejected.length) setError(`Açılamayan dosya eklenmedi: ${rejected.join(', ')}. JPG veya PNG deneyin.`);
      else if (files.length > free) setError(`En fazla ${MAX_LINE_PHOTOS} fotoğraf eklenebilir.`);
      if (files.length && free) {
        await store.addFiles(editing, files.slice(0, free), sheet);
        if (!desktop) setTab(null);
      }
    } catch {
      setError('Fotoğraf eklenemedi. Başka bir dosya deneyin.');
    } finally {
      setAdding(false);
    }
  };

  /** Fotoğraf listesinden: katmanı varsa seçilir, yoksa baskıya eklenir. */
  const pickPhoto = (n: number) => {
    const found = current.layers.find((l) => l.kind === 'photo' && l.n === n);
    if (found) { select(found.id); return; }
    const next = placePhoto(current, n);
    store.change(editing, (s) => ({ ...s, layers: insertPhotoLayer(s.layers, next) }));
    select(next.id);
  };

  /** Öğeyi siler; fotoğraf katmanında fotoğrafın kendisi de gider. */
  const remove = (id: string) => {
    const target = current.layers.find((l) => l.id === id);
    if (!target) return;
    if (target.kind === 'photo' && target.n >= 0) store.dropPhoto(editing, target.n);
    else if (target.kind === 'photo') store.change(editing, (s) => setReady(s, undefined));
    else store.setLayers(editing, (list) => removeLayer(list, id));
    if (id === selected) select(null);
  };

  const change = (id: string, patch: Partial<Layer>, tag?: string) =>
    store.setLayers(editing, (list) => updateLayer(list, id, patch), tag);

  const clearSide = () => { store.change(editing, () => emptySide()); select(null); };

  const copyToOther = () => {
    store.change(other, () => copySide(current, MAX_LINE_PHOTOS - current.photos.length));
    selectSide(other);
  };

  const copyFromOther = () => store.change(editing, () => copySide(store.doc[other], MAX_LINE_PHOTOS - store.doc[other].photos.length));

  /** Kupanın üstündeki noktada tutulabilecek öğe. */
  const underMug = (hitSide: SideId, u: number, v: number) =>
    !twoSided && hitSide === 'back' ? null : hitLayer(renders[hitSide].geometry, u * sheet.width, v * sheet.height, sheet.width * 0.025);

  const grabFromMug = (hitSide: SideId, u: number, v: number) => {
    const x = u * sheet.width;
    const y = v * sheet.height;
    const g = underMug(hitSide, u, v);
    const target = g && store.doc[hitSide].layers.find((l) => l.id === g.id);
    if (!g || !target) return false;
    if (twoSided) setSide(hitSide);
    select(target.id);
    grab.current = { side: hitSide, layer: target, g, x, y, tag: `mug:${target.id}:${Date.now()}` };
    return true;
  };

  const dragOnMug = (u: number, v: number) => {
    const held = grab.current;
    if (!held) return;
    const { patch } = moveTo(held.layer, held.g, sheet, held.g.cx + u * sheet.width - held.x, held.g.cy + v * sheet.height - held.y);
    store.setLayers(held.side, (list) => updateLayer(list, held.layer.id, patch), held.tag);
  };

  /** Tasarımın o anki görüntüsü (indirme ve sipariş penceresi). */
  const makeShot = async (): Promise<Blob | null> => {
    const shot = model
      ? await view3d.current?.snapshot(SNAPSHOT_BACKGROUND, twoSided)
      : mug ? await preview.current?.snapshot(mug.field) : null;
    if (shot) return shot;
    const canvas = document.createElement('canvas');
    canvas.width = sheet.width * 2;
    canvas.height = sheet.height * 2;
    drawPrint(canvas, { ...render.content, base: boardColor });
    return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  };

  const download = async () => {
    setError('');
    const blob = await makeShot();
    if (!blob) { setError('Görsel hazırlanamadı.'); return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kar-ta-tasarim-${slug}.jpg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  /** Kilidi açar: tasarım bu cihazın taslağı olur, adres sıradan tasarım ekranına döner. */
  const unlock = () => {
    setLocked(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('paylasim');
    window.history.replaceState(window.history.state, '', url);
  };

  const share = async () => {
    setError('');
    setCopied(false);
    setSharing(true);
    try {
      setShareLink(await shareDesign({ slug, color, twoSided, front: store.doc.front, back: store.doc.back }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Paylaşılamadı.');
    } finally {
      setSharing(false);
    }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareLink); setCopied(true); } catch { setCopied(false); }
  };

  const startOver = () => {
    store.reset();
    clearSavedDesign(draftKey);
    select(null);
    setRestored(false);
    setNote('');
    setNeedsDesign(false);
    setTwoSided(false);
    selectSide('front');
  };

  /** Bir yüzün fotoğraflarını cihaza kaydedip sepet biçimine çevirir. */
  const saveSide = async (s: Side): Promise<DesignSide> => {
    const ids: string[] = [];
    for (const p of s.photos) ids.push(p.fileId ?? await saveFile(p.blob));
    const layers = printableLayers(s.layers);
    return { photos: ids, ready: s.ready, layers, text: layersText(layers) || undefined, removeBg: wantsCut(layers) || undefined };
  };

  /** Ekrandaki tasarımı sepete yazar: `target` verilirse o satıra, yoksa yeni satıra. */
  const persist = (target?: string): Promise<CartItem> => {
    const job = queue.current.then(async () => {
      const frontSide = await saveSide(store.doc.front);
      const backSide = twoSided && !isEmptySide(store.doc.back) ? await saveSide(store.doc.back) : undefined;
      // Düz önizleme tek yüzü gösterdiği için iki yüzlü satırda küçük resim yalnız üç boyutta alınır.
      const shot = !hasContent ? null : model
        ? await view3d.current?.snapshot(SNAPSHOT_BACKGROUND, twoSided)
        : mug && !twoSided ? await preview.current?.snapshot(mug.field) : null;
      const previewId = shot ? await saveFile(shot) : undefined;
      const item = productToCartItem(product, {
        key: target,
        qty,
        color: color || undefined,
        note,
        design: { ...frontSide, back: backSide, preview: previewId, needsDesign: needsDesign || undefined },
      });
      cart.save(item);
      if (!target) {
        clearSavedDesign(draftKey);
        trackEvent('cart_add', { slug, qty });
        for (const id of twoSided ? SIDES : (['front'] as SideId[])) {
          const template = used.current[id];
          if (template && store.doc[id].layers.length) trackEvent('tpl_cart', { slug: template });
        }
      }
      return item;
    });
    queue.current = job.catch(() => {});
    return job;
  };

  // Sepetteki satır açıkken değişiklikler kendiliğinden kaydedilir.
  const signature = JSON.stringify([color, qty, twoSided, needsDesign, note,
    ...SIDES.map((id) => [store.doc[id].layers, store.doc[id].photos.map((p) => p.uid), store.doc[id].ready?.id])]);
  const inCart = Boolean(key && cart.items.some((i) => i.key === key));
  useEffect(() => {
    if (!key || !inCart || !hydrated || switching || saving || adding || loading || finished.current) return;
    if (saved.current?.key !== key) { saved.current = { key, sig: signature }; return; }
    if (saved.current.sig === signature) return;
    const timer = setTimeout(() => {
      saved.current = { key, sig: signature };
      persist(key).catch(() => { saved.current = null; });
    }, 900);
    return () => clearTimeout(timer);
    // İmza değişince en güncel durumla kaydedilir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, inCart, hydrated, switching, saving, adding, loading, signature]);

  /** Adres açık satırı gösterir: sayfa yenilenince aynı tasarım gelir. */
  const point = (next?: string) => {
    setKey(next);
    saved.current = null;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('satir', next);
    else url.searchParams.delete('satir');
    url.searchParams.delete('sablon');
    window.history.replaceState(window.history.state, '', url);
  };

  /** Kaydedilecek bir şey var mı? */
  const hasWork = hasContent || needsDesign || Boolean(note.trim());

  /** Tasarım değiştirmeden önce ekrandakini saklar. */
  const keepCurrent = async () => {
    if (key && inCart) return persist(key);
    if (!hasWork) return undefined;
    const item = await persist();
    point(item.key);
    return item;
  };

  /** Tasarımlar arasında geçiş işlemleri: sırasında düğmeler kapalıdır. */
  const run = async (job: () => Promise<void>) => {
    setError('');
    setNotice('');
    setSwitching(true);
    try {
      await job();
    } catch {
      setError('Tasarım kaydedilemedi. Tarayıcınız gizli moddaysa fotoğraf saklanamayabilir.');
    } finally {
      setSwitching(false);
    }
  };

  const show = async (line: CartItem) => {
    select(null);
    selectSide('front');
    setRestored(false);
    used.current = {};
    await loadLine(line);
    point(line.key);
  };

  const blankDesign = () => {
    store.reset();
    setQty(1);
    setNote('');
    setNeedsDesign(false);
    setTwoSided(false);
    select(null);
    selectSide('front');
    used.current = {};
    point(undefined);
  };

  const openSet = () => {
    if (!hasWork && !cart.items.some((i) => i.productId === product.id)) {
      setFinish(false);
      setError('Önce bu kupayı tasarlayın, sonra çoğaltabilir ya da yenisini ekleyebilirsiniz.');
      return;
    }
    if (!key && hasWork && cart.items.length >= MAX_CART_ITEMS) { setError('Sepet dolu.'); return; }
    void run(async () => {
      await keepCurrent();
      setFinish(false);
      setSetOpen(true);
    });
  };

  const editDesign = (target: string) => run(async () => {
    if (target !== key) {
      await keepCurrent();
      const line = cart.items.find((i) => i.key === target);
      if (!line) return;
      await show(line);
    }
    setSetOpen(false);
  });

  const copyDesign = (source: string) => run(async () => {
    const kept = await keepCurrent();
    const line = kept?.key === source ? kept : cart.items.find((i) => i.key === source);
    if (!line) return;
    const copy = copyLine(line, `d:${newId()}`);
    cart.save(copy);
    await show(copy);
    setSetOpen(false);
    setNotice('Kopyası açıldı. Yazıyı, fotoğrafı ya da rengi değiştirin.');
  });

  const newDesign = () => run(async () => {
    await keepCurrent();
    blankDesign();
    setSetOpen(false);
    setNotice('Boş tasarım açıldı. Bitince “Sepete ekle”ye dokunun.');
  });

  const removeDesign = (target: string) => {
    if (!window.confirm('Bu tasarım sepetten silinsin mi?')) return;
    void run(async () => {
      await queue.current;
      if (target === key) {
        const rest = cart.items.find((i) => i.productId === product.id && i.key !== target);
        if (rest) await show(rest);
        else { blankDesign(); setSetOpen(false); }
      }
      cart.remove(target);
    });
  };

  /** Tasarımla birlikte başka kupaya geçer; sepetteki satır olduğu gibi kalır. */
  const [going, setGoing] = useState('');
  /** Tasarım tam yüklenmeden geçilirse sepetteki satır boş kaydedilirdi. */
  const busyMug = !hydrated || switching || saving || adding || loading;
  const changeMug = async (mugTo: MugChoice) => {
    if (busyMug || going) return;
    setError('');
    setGoing(mugTo.slug);
    try {
      if (key && inCart) await persist(key);
      const lost = [...store.doc.front.photos, ...store.doc.back.photos].some((p) => !p.fileId);
      const back = twoSided ? draftSide(store.doc.back) : undefined;
      if (hasWork) saveHandoff({
        slug: mugTo.slug, text: '', font: 'duz', sides: { front: draftSide(store.doc.front), ...(back ? { back } : {}) },
        moved: { qty, note, needsDesign, inCart: Boolean(key && inCart) }, ...(lost ? { photoLost: true } : {}), at: Date.now(),
      });
      const keep = mugTo.colors.find((c) => same(c, color));
      const query = new URLSearchParams({ ...(keep ? { renk: keep } : {}), ...(forVideo ? { video: '1' } : {}), ...(forAuto ? { oto: '1' } : {}) }).toString();
      router.push(`/tasarla/${mugTo.slug}${query && `?${query}`}`);
    } catch {
      setGoing('');
      setError('Kupa değiştirilemedi. Yeniden deneyin.');
    }
  };

  const setLineQty = (target: string, value: number) => {
    if (target === key) setQty(value);
    cart.setQty(target, value);
  };

  const submit = async () => {
    setError('');
    const blank = twoSided ? SIDES.find((id) => isEmptySide(store.doc[id])) : undefined;
    if (blank && !needsDesign) {
      selectSide(blank);
      setError(`${SIDE_LABELS[blank]} boş. Bir yazı, fotoğraf ya da süs ekleyin, ya da arka yüzü kaldırın.`);
      return;
    }
    if (!twoSided && isEmptySide(store.doc.front) && !needsDesign && !note.trim()) {
      setError('Bir yazı, fotoğraf ya da süs ekleyin, ya da “Tasarımım yok” seçin.');
      return;
    }
    if (twoSided && store.doc.front.photos.length + store.doc.back.photos.length > MAX_LINE_PHOTOS) {
      setError(`İki yüz için toplam en fazla ${MAX_LINE_PHOTOS} fotoğraf ekleyebilirsiniz.`);
      return;
    }
    if (!key && cart.items.length >= MAX_CART_ITEMS) { setError(`Sepette en fazla ${MAX_CART_ITEMS} tasarım olabilir.`); return; }
    setSaving(true);
    try {
      await persist(key);
      finished.current = true;
      router.push('/sepet');
    } catch {
      finished.current = false;
      setError('Sepete eklenemedi. Tarayıcınız gizli moddaysa fotoğraf saklanamayabilir.');
      setSaving(false);
    }
  };

  const names = options.length ? options : mugColors;
  // Videoda tükenen renk de gösterilebilir.
  const swatches = names.map((name) => ({ name, hex: swatchColor(printModel, name), soldOut: !forVideo && colorSoldOut(gone, name) }));
  const soldOut = colorSoldOut(gone, color) || productSoldOut(colors, gone);
  const price = `${formatPriceRange(getPriceMin(product), 0)} / adet`;
  // Adet indirimi sepetteki aynı üründen diğer satırları da sayar.
  const base = getPriceMin(product);
  const tiers = tiersFor(product);
  const productLines = cart.items.filter((i) => i.productId === product.id);
  const others = productLines.reduce((n, i) => (i.key !== key ? n + i.qty : n), 0);
  const unit = unitPriceAt(base, qty + others, tiers);
  const cartQty = cart.items.reduce((n, i) => (i.key !== key ? n + i.qty : n), qty);
  const next = nudge(base, qty + others, cartQty, tiers);

  /** Açık panel: seçili öğenin aracı ya da menü sekmesi (masaüstünde bir sekme hep açıktır). */
  const shownTool = layer && tool ? tool : null;
  useEffect(() => { if (startGroup) setTab('duzen'); }, [startGroup]);
  const shownTab: Tab | null = shownTool ? null : tab ?? (desktop ? 'duzen' : null);

  const tabPanel = shownTab === 'kupa' ? (
    <KupaPaneli
      mugs={mugs} slug={slug} onMug={(m) => void changeMug(m)} going={going} wait={busyMug}
      colors={swatches} color={color} onColor={setColor} twoSided={twoSided}
      onSides={(two) => { setTwoSided(two); if (!two) selectSide('front'); }}
      ready={current.ready} onRemoveReady={() => store.change(editing, (s) => setReady(s, undefined))}
    />
  ) : shownTab === 'duzen' ? (
    <SablonPaneli
      side={current} sources={render.sources} sheet={sheet} background={boardColor}
      name={templateName} onName={setTemplateName} onPick={pickTemplate}
      designs={designs} onDesign={pickDesign} popular={popular} startGroup={startGroup}
    />
  ) : shownTab === 'yazi' ? (
    <YaziPaneli sheet={sheet} background={boardColor} onAdd={addText} />
  ) : shownTab === 'foto' ? (
    <FotoPaneli
      photos={current.photos} layers={current.layers} room={room} busy={adding} onFiles={addPhotos} onPick={pickPhoto}
      onRemove={(n) => { store.dropPhoto(editing, n); select(null); }}
      onCollage={(kind) => store.setLayers(editing, (list) => arrange(list, kind, sheet))}
    />
  ) : shownTab === 'sus' ? (
    <SusPaneli onPick={addShape} />
  ) : shownTab === 'desen' ? (
    <DesenPaneli
      sheet={sheet} background={boardColor} current={current.layers.find((l) => l.kind === 'pattern')} onPick={addPattern}
      onClear={() => { store.setLayers(editing, (list) => list.filter((l) => l.kind !== 'pattern')); select(null); }}
    />
  ) : shownTab === 'katman' ? (
    <>
      <KatmanListesi
        layers={current.layers} sources={render.sources} selected={selected} onSelect={select} onRemove={remove}
        onOrder={(id, step) => store.setLayers(editing, (list) => moveLayer(list, id, step))}
      />
      {(current.layers.length > 0 || hasSlots) && (
        <div className="std-row">
          <button type="button" className="std-chip" onClick={clearSide}><IClear size={18} /> Hepsini sil</button>
          {twoSided && !isEmptySide(current) && (
            <button type="button" className="std-chip" onClick={copyToOther}><ICopy size={18} /> {SIDE_LABELS[other]}e kopyala</button>
          )}
        </div>
      )}
    </>
  ) : null;

  const menu: MenuItem<Tab>[] = [
    { id: 'duzen', label: 'Şablonlar', icon: <ITemplates /> },
    { id: 'yazi', label: 'Yazı', icon: <IText /> },
    { id: 'foto', label: 'Fotoğraf', icon: <IPhoto /> },
    { id: 'sus', label: 'Süsler', icon: <ISticker /> },
    { id: 'desen', label: 'Desen', icon: <IPattern /> },
    { id: 'kupa', label: 'Kupa', icon: <IMug /> },
  ];

  return (
    <div className={`std${layer && !locked ? ' has-selection' : ''}${!locked && (shownTool || shownTab) ? ' has-panel' : ''}${locked ? ' is-locked' : ''}`}>
      <UstCubuk back={forVideo ? '/admin/video' : lineHref(slug)} title={title} subtitle={forAuto ? 'Otomatik kur için tasarım' : forVideo ? 'Video için tasarım' : price}>
        {locked ? (
          <button type="button" className="std-buy" onClick={unlock} disabled={!hydrated}>
            <ILock size={20} /> <span>Kilidi aç ve düzenle</span>
          </button>
        ) : (<>
        <button type="button" className="std-icon-btn" onClick={store.undo} disabled={!store.canUndo} aria-label="Geri al" title="Geri al"><IUndo /><span>Geri al</span></button>
        <button type="button" className="std-icon-btn" onClick={store.redo} disabled={!store.canRedo} aria-label="Yinele" title="Yinele"><IRedo /><span>Yinele</span></button>
        <button type="button" className="std-icon-btn" aria-pressed={shownTab === 'katman'} onClick={() => pickTab('katman')} aria-label="Katmanlar" title="Katmanlar"><ILayers /><span>Katmanlar</span></button>
        {!forVideo && <button type="button" className="std-icon-btn" onClick={download} disabled={!hasContent || loading} aria-label="Görseli indir" title="Görseli indir"><IDownload /><span>İndir</span></button>}
        {!forVideo && <button type="button" className="std-icon-btn" onClick={share} disabled={!hasContent || loading || sharing} aria-label="Tasarımı paylaş" title="Tasarımı paylaş"><IShare /><span>Paylaş</span></button>}
        {isAdmin && (!forVideo || desktop) && (
          <button type="button" className="std-icon-btn" onClick={saveAsTemplate} disabled={!hasContent} aria-label="Şablon olarak kaydet (yönetici)" title="Şablon olarak kaydet (yönetici)"><ITemplates /></button>
        )}
        {forVideo ? (
          <button type="button" className="std-buy" disabled={!hydrated || adding || autoBusy || (hasContent && loading)} onClick={() => {
            select(null);
            if (!forAuto && !hasContent) { setError('Önce şablon seçin, yazı yazın ya da fotoğraf ekleyin.'); return; }
            if (!model) { setError('Bu cihazda üç boyutlu kupa açılamadı, video yapılamıyor. Başka bir tarayıcıda deneyin.'); return; }
            setError('');
            if (forAuto) {
              setAutoBusy(true);
              void (async () => {
                try {
                  const frontContent = !isEmptySide(store.doc.front) ? front.content : null;
                  const backContent = twoSided && !isEmptySide(store.doc.back) ? back.content : null;
                  const design = frontContent || backContent ? await takeDesign(model, frontContent, backContent, title) : null;
                  const p = emptyProject('9:16', title);
                  setAutoMasa({
                    ...p,
                    designs: design ? { [design.id]: design.value } : {},
                    clips: [mugClip({ slug, color: color ?? '', design: design?.id ?? null }, { move: 'yarim', ground: 'isik', ...PALETTES[0] }, 3, '9:16')],
                  });
                } catch {
                  setError('Tasarım Otomatik kur ekranına aktarılamadı.');
                } finally {
                  setAutoBusy(false);
                }
              })();
            } else {
              setVideo(true);
            }
          }}>
            <IVideo size={20} /> <span>{autoBusy ? 'Hazırlanıyor…' : forAuto ? 'Devam · Oto kur' : 'Videoyu yap'}</span>
          </button>
        ) : (
          <button type="button" className="std-buy" onClick={() => { setError(''); select(null); setFinish(true); }} disabled={!hydrated}>
            <ICart size={20} /> <span>{lineKey ? 'Kaydet' : 'Sepete ekle'}</span>
          </button>
        )}
        </>)}
      </UstCubuk>

      {!locked && <Menu items={menu} active={shownTab} onPick={pickTab} label="Tasarım araçları" />}

      {!locked && (shownTool || shownTab) && (
        <Panel
          title={shownTool ? TOOL_TITLES[shownTool] : TAB_TITLES[shownTab!]}
          onBack={shownTool && desktop ? () => setTool(null) : undefined}
          onClose={shownTool ? () => setTool(null) : () => setTab(null)}
        >
          {shownTool && layer ? (
            <AracPaneli
              tool={shownTool} layer={layer} geometry={render.geometry.find((g) => g.id === layer.id)} sheet={sheet}
              sources={render.sources} background={boardColor} sharp={render.sharp.get(layer.id)} cutFailed={render.cutFailed}
              onChange={(patch, tag) => change(layer.id, patch, tag && `${tag}:${layer.id}`)}
              onOrder={(step) => store.setLayers(editing, (list) => moveLayer(list, layer.id, step))}
            />
          ) : tabPanel}
        </Panel>
      )}

      {layer ? (
        <AracCubugu
          layer={layer} tool={tool} onTool={(next) => { setTab(null); setTool((now) => (now === next ? null : next)); }}
          cutting={render.cutting}
          onToggleCut={() => layer.kind === 'photo' && change(layer.id, { cut: !layer.cut || undefined })}
          onDuplicate={() => {
            const copy = duplicateLayer(current.layers, layer.id);
            if (!copy.id) return;
            store.setLayers(editing, () => copy.layers);
            select(copy.id);
          }}
          onRemove={() => remove(layer.id)}
          onDone={() => select(null)}
        />
      ) : (
        <div className="std-context is-idle">
          <p className="std-quick-name">Kupa rengi <b>{color}</b></p>
          <div className="std-quick" role="group" aria-label="Kupa rengi">
            {swatches.map((c) => (
              <button key={c.name} type="button" className={c.soldOut ? 'is-out' : undefined} disabled={c.soldOut} aria-pressed={same(c.name, color)} aria-label={`${c.name}, ${stockLabel(c.soldOut)}`} title={`${c.name}: ${stockLabel(c.soldOut)}`} onClick={() => setColor(c.name)}>
                <i style={{ background: c.hex }} />
              </button>
            ))}
          </div>
          {(current.layers.length > 0 || hasSlots) && (
            <button type="button" className="std-tool" onClick={clearSide}><IClear /><span>Temizle</span></button>
          )}
          {twoSided && !isEmptySide(current) && (
            <button type="button" className="std-tool" onClick={copyToOther}>
              <ICopy /><span>{SIDE_LABELS[other]}e kopyala</span>
            </button>
          )}
        </div>
      )}

      <div className="std-work">
        <div className="std-line">
        <YuzSecici
          two={twoSided} side={editing} filled={(id) => !isEmptySide(store.doc[id])} onSide={selectSide}
          onAdd={() => { setTwoSided(true); selectSide('back'); }}
          onRemove={() => { setTwoSided(false); selectSide('front'); }}
        />
        {!locked && !forVideo && (
          <button
            type="button" className="std-set-open" onClick={openSet} disabled={!hydrated || switching || adding || loading}
            title="Birden fazla kupa: çoğaltın ya da farklı tasarlayın"
          >
            <ICopy size={18} />
            {productLines.length > (inCart ? 1 : 0) ? `Tasarımlar (${productLines.length + (inCart ? 0 : 1)})` : 'Çoğalt'}
          </button>
        )}
        {!locked && !forVideo && model && (
          <button
            type="button" className="std-set-open" onClick={() => { select(null); setVideo(true); }} disabled={!hasContent || loading}
            title={hasContent ? 'Tasarımınızdan müzikli video yapın' : 'Önce tasarımınızı yapın'}
          >
            <IVideo size={18} /> Video
          </button>
        )}
        </div>

        <div className={`std-mug${mug ? ' is-field' : ''}`} style={mug ? { ['--field' as string]: mug.field, ['--on-field' as string]: mug.onField } : undefined}>
          <p className="std-label">Kupada görünümü</p>
          {model && colors3d ? (
            <Mug3D
              handle={view3d}
              compact
              model={model}
              colors={colors3d}
              label={`${title}${color ? `, ${color}` : ''}`}
              {...front.content}
              back={twoSided ? back.content : undefined}
              view={view}
              onView={twoSided ? selectSide : undefined}
              onUnsupported={() => setFlat(true)}
              onSoftware={() => { if (!slowSeen()) setSlow('haber'); }}
              autoSpin={locked && hydrated}
              onGrab={locked ? undefined : grabFromMug}
              canGrab={locked ? undefined : (hitSide, u, v) => Boolean(underMug(hitSide, u, v))}
              onDrag={dragOnMug}
              onDrop={() => { grab.current = null; }}
            />
          ) : mug ? (
            <MugPreview
              ref={preview} mug={mug} text="" font="duz" photo={null}
              layers={render.content.layers} assets={render.content.assets} mirrored={editing !== 'back'}
            />
          ) : colorImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="std-product" src={cartImageSrc(colorImage) ?? ''} alt={`${title}${color ? `, ${color}` : ''}`} />
          ) : null}
        </div>

        <div className="std-board" style={{ ['--ratio' as string]: String(sheet.width / sheet.height) }}>
          <p className="std-label">{sideName ? `${sideName} baskı alanı` : 'Baskı alanı'}</p>
          <Tahta
            sheet={sheet}
            background={boardColor}
            layers={current.layers}
            assets={render.assets}
            geometry={render.geometry}
            selected={selected}
            onSelect={select}
            onEdit={(id) => { if (current.layers.find((l) => l.id === id)?.kind === 'text') { setSelected(id); setTab(null); setTool('metin'); } }}
            onChange={change}
            onRemove={remove}
            label={sideName ? `${sideName} baskı alanı` : 'Baskı alanı'}
            empty={(
              <div className="tst-start" data-slot>
                <p>Nasıl başlamak istersiniz?</p>
                <div>
                  <button type="button" onClick={() => setTab('duzen')}><ITemplates /><b>Şablon seç</b></button>
                  <button type="button" onClick={() => setTab('yazi')}><IText /><b>Yazı yaz</b></button>
                  <button type="button" onClick={() => setTab('foto')}><IPhoto /><b>Fotoğraf ekle</b></button>
                </div>
              </div>
            )}
          >
            {current.slots?.map((slot, j) => {
              const box = slotBox(slot.layer, sheet);
              return (
                <label
                  key={slot.layer.id} data-slot className="tst-slot" title="Fotoğraf ekle"
                  style={{ left: `${(box.x - box.w / 2) * 100}%`, top: `${(box.y - box.h / 2) * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%`, transform: `rotate(${box.r}deg)` }}
                >
                  <IPlus size={22} />
                  <span className="sr-only">{j + 1}. fotoğraf yerine fotoğraf ekle</span>
                  <input type="file" accept="image/*" multiple className="sr-only" disabled={adding} onChange={addPhotos} />
                </label>
              );
            })}
          </Tahta>
          {twoSided && !hasSlots && isEmptySide(current) && !isEmptySide(store.doc[other]) && (
            <button type="button" className="std-copy" onClick={copyFromOther}>
              <ICopy size={18} /> {SIDE_LABELS[other]}ün aynısını koy
            </button>
          )}
        </div>

        <div className="std-toasts">
          {locked && hydrated && !error && (
            <p className="std-toast" role="status">Bu tasarım sizinle paylaşıldı. Değiştirmek için “Kilidi aç ve düzenle”ye dokunun.</p>
          )}
          {locked && !hydrated && <p className="std-toast" role="status">Paylaşılan tasarım açılıyor…</p>}
          {sharing && <p className="std-toast" role="status">Paylaşım bağlantısı hazırlanıyor…</p>}
          {restored && (
            <p className="std-toast" role="status">
              Yarım kalan tasarımınız yüklendi.
              <button type="button" onClick={startOver}>Baştan başla</button>
              <button type="button" className="std-icon-btn" onClick={() => setRestored(false)} aria-label="Bildirimi kapat"><IClose size={18} /></button>
            </p>
          )}
          {error && !finish && (
            <p className="std-toast is-error" role="alert">
              {error}
              <button type="button" className="std-icon-btn" onClick={() => setError('')} aria-label="Bildirimi kapat"><IClose size={18} /></button>
            </p>
          )}
          {slow === 'haber' && !error && (
            <p className="std-toast" role="status">
              Tarayıcınızın grafik hızlandırması kapalı, kupa ağır dönebilir.
              <button type="button" onClick={() => setSlow('yardim')}>Nasıl açılır?</button>
              <button type="button" className="std-icon-btn" onClick={() => { hideSlow(); setSlow(''); }} aria-label="Bildirimi kapat"><IClose size={18} /></button>
            </p>
          )}
          {notice && !error && (
            <p className="std-toast" role="status">
              {notice}
              <button type="button" className="std-icon-btn" onClick={() => setNotice('')} aria-label="Bildirimi kapat"><IClose size={18} /></button>
            </p>
          )}
          {adding && <p className="std-toast" role="status">Fotoğraf ekleniyor…</p>}
          {render.cutting && <p className="std-toast" role="status">Arka plan siliniyor…</p>}
          {render.photoFailed && (
            <p className="std-toast is-error" role="status">Bir fotoğraf bu tarayıcıda gösterilemiyor. Siparişe eklenir, baskıda biz yerleştiririz.</p>
          )}
          {render.failed && !render.photoFailed && (
            <p className="std-toast is-error" role="alert">
              Bir yazı tipi ya da görsel yüklenemedi.
              <button type="button" onClick={render.retry}>Yeniden dene</button>
            </p>
          )}
          {hasSlots && !adding && <p className="std-toast" role="status">Artı işaretli yerlere dokunup fotoğraf ekleyin.</p>}
        </div>
      </div>

      {slow === 'yardim' && (
        <Pencere title="Grafik hızlandırmayı açın" onClose={() => { hideSlow(); setSlow(''); }}>
          <ol className="std-steps">
            <li>Chrome’da sağ üstteki üç noktaya, sonra <b>Ayarlar</b>’a tıklayın.</li>
            <li>Soldan <b>Sistem</b>’i seçin.</li>
            <li><b>Kullanılabilir olduğunda grafik hızlandırmayı kullan</b> seçeneğini açın.</li>
            <li>Chrome’u tamamen kapatıp yeniden açın.</li>
          </ol>
          <p className="std-note">Açmadan da tasarlayabilirsiniz. Kupa yine üç boyutludur, yalnız daha ağır döner. Tasarımınız bu cihazda saklanır, tarayıcıyı kapatınca kaybolmaz.</p>
        </Pencere>
      )}

      {shareLink && (
        <Pencere title="Tasarımı paylaşın" onClose={() => setShareLink('')}>
          <p className="std-note">Bağlantıyı açan kişi tasarımı kendi cihazında dönen kupada görür. İsterse kilidi açıp üzerinde değişiklik yapabilir; sizin tasarımınız değişmez.</p>
          <input className="std-input" readOnly value={shareLink} onFocus={(e) => e.currentTarget.select()} aria-label="Paylaşım bağlantısı" />
          <div className="std-row">
            <button type="button" className="std-chip" onClick={copyLink}><ICopy size={18} /> {copied ? 'Kopyalandı' : 'Bağlantıyı kopyala'}</button>
            <a className="std-chip" href={`https://wa.me/?text=${encodeURIComponent(`Kupa tasarımıma bak: ${shareLink}`)}`} target="_blank" rel="noopener noreferrer"><IShare size={18} /> WhatsApp&apos;ta gönder</a>
          </div>
        </Pencere>
      )}

      {setOpen && (
        <Pencere title="Tasarımlarınız" onClose={() => setSetOpen(false)}>
          <TasarimSeti
            lines={productLines} current={key} base={base} tiers={tiers} count={cart.items.length} busy={switching}
            onQty={setLineQty} onEdit={editDesign} onCopy={copyDesign} onRemove={removeDesign} onBlank={newDesign}
            onCart={() => { void run(async () => { await queue.current; finished.current = true; router.push('/sepet'); }); }}
          />
        </Pencere>
      )}

      {finish && (
        <Pencere title={lineKey ? 'Değişikliği kaydedin' : 'Sepete ekleyin'} onClose={() => setFinish(false)}>
          <form className="std-finish" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
            <FinishShot make={makeShot} ready={!loading} />
            <p className="std-finish-price"><b>{title}</b> {color} · {price} · <span className={`stok-etiket${soldOut ? ' is-out' : ''}`}>{stockLabel(soldOut)}</span></p>
            {(twoSided ? SIDES : (['front'] as SideId[])).some((id) => store.doc[id].slots?.length) && (
              <p className="std-note" role="status">Boş kalan fotoğraf yeri baskıya girmez.</p>
            )}

            <div className="std-finish-row">
              <span>Bu tasarımdan adet</span>
              <div className="cart-qty" role="group" aria-label="Adet">
                <button type="button" onClick={() => setQty(clampQty(qty - 1))} disabled={qty <= 1} aria-label="Adedi azalt">−</button>
                <input type="text" inputMode="numeric" aria-label="Adet" value={qty} onChange={(e) => setQty(clampQty(Number(e.target.value.replace(/\D/g, '').slice(0, 3)) || 1))} />
                <button type="button" onClick={() => setQty(clampQty(qty + 1))} disabled={qty >= MAX_QTY} aria-label="Adedi artır">+</button>
              </div>
            </div>

            <button type="button" className="std-chip" onClick={openSet} disabled={switching || adding || loading || !hydrated}>
              <ICopy size={18} /> Farklı tasarımlı kupa da ekle
            </button>

            {base > 0 && (
              <div className="std-price">
                <AdetFiyatlari base={base} tiers={tiers} qty={qty + others} onPick={(from) => setQty(clampQty(Math.max(1, from - others)))} />
                <p className="std-total" role="status">
                  <span>{qty} × {formatPriceRange(unit, 0)}{unit < base && <s>{formatPriceRange(base, 0)}</s>}</span>
                  <b>{formatPriceRange(unit * qty, 0)}</b>
                </p>
                {next && <TesvikKutusu nudge={next} qty={qty + others} onAdd={(need) => setQty(clampQty(qty + need))} />}
                {next && <p className="kademe-not">Her kupaya ayrı tasarım yapabilirsiniz, indirim yine geçerli.</p>}
                {others > 0 && <p className="kademe-not">Sepetinizdeki diğer {others} adet de indirime sayıldı.</p>}
              </div>
            )}

            <textarea className="std-input" rows={2} maxLength={NOTE_MAX} value={note} aria-label="Not (isteğe bağlı)" placeholder="Not (isteğe bağlı): teslim tarihi, özel isteğiniz…" onChange={(e) => setNote(e.target.value)} />

            <label className="std-check">
              <input type="checkbox" checked={needsDesign} onChange={(e) => setNeedsDesign(e.target.checked)} />
              Tasarımım yok, siz hazırlayın
            </label>

            {blurry && (
              <p className="std-warn" role="status">
                {twoSided ? `${SIDE_LABELS[blurry]}deki` : 'Tasarımdaki'} bir fotoğraf bulanık basılabilir. Küçültün ya da daha büyüğünü yükleyin.
              </p>
            )}
            {error && <p className="std-error" role="alert">{error}</p>}
            <KargoTarihi days={product.deliveryDays ?? 3} />
            <button type="submit" className="btn btn-primary btn-block std-submit" disabled={soldOut || saving || adding || loading || !hydrated}>
              <ICart size={20} /> {soldOut ? 'Tükendi' : saving ? 'Ekleniyor…' : loading ? 'Tasarım hazırlanıyor…' : lineKey ? 'Değişikliği kaydet' : 'Sepete ekle'}
            </button>
          </form>
        </Pencere>
      )}
      {video && model && (
        <VideoStudyosu
          mod={isAdmin || forVideo ? 'yonetici' : 'musteri'} auto={forVideo} title={title} productId={product.id} slug={slug} onClose={() => setVideo(false)}
          source={{ model, color, colors: swatches.filter((s) => !s.soldOut).map((s) => s.name), front: front.content, back: twoSided && !isEmptySide(store.doc.back) ? back.content : null }}
        />
      )}
      {autoMasa && (
        <Masa
          first={autoMasa}
          start="oto"
          mugs={videoMugs.length ? videoMugs : [{ id: product.id, slug, title, model: printModel.id, colors: swatches.map((s) => s.name), image: product.images?.[0] ?? '', images: product.images ?? [] }]}
          onClose={() => setAutoMasa(null)}
        />
      )}
    </div>
  );
}
