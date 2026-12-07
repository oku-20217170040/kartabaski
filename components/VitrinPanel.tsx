'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Tahta from '@/components/tasarim/Tahta';
import { SIDES, SIDE_LABELS, SideId } from '@/lib/design-sides';
import { PrintContent, PrintFont } from '@/lib/mug-print';
import { MugModel, mugPalette, printSize } from '@/lib/mug3d';
import { removeBackground } from '@/lib/remove-background';
import { isUsableImage } from '@/lib/siparis-client';
import { layersFromLegacy } from '@/lib/tasarim/donustur';
import { layerGeometry } from '@/lib/tasarim/ciz';
import { SIZE_RANGE, coverPhoto, maxSize, moveTo, normalizeAngle, resize, shownSize } from '@/lib/tasarim/hareket';
import { ICenter, IPencil, IPhoto, IRotate, ISize, ISwap, IText, ITrash, IWand } from '@/components/tasarim/ikonlar';
import { Layer, PhotoLayer, addLayer, photoLayer, removeLayer, textLayer, updateLayer } from '@/lib/tasarim/model';
import { HeroDesign, HeroSide, MAX_HERO_PHOTOS, compactDesign, compactSide, emptyDesign, sideAssets } from '@/lib/vitrin-tasarim';
import '@/components/tasarim/studyo.css';

interface Props {
  model: MugModel;
  /** Penceredeki canlı kupa. */
  mug: (front: PrintContent, back: PrintContent | undefined, side: SideId) => React.ReactNode;
  /** Daha önce yerleştirilmiş tasarım; yoksa `text` ve `incoming` ile başlanır. */
  initial: HeroDesign | null;
  /** Vitrinde yeni seçilen fotoğraf: ön yüze konur. */
  incoming: File | null;
  text: string;
  font: PrintFont;
  color: string;
  field: string;
  onField: string;
  onClose: (design: HeroDesign | null) => void;
}

/** Yeni yazının tahtada görünen örneği. */
const PLACEHOLDER = 'Yazınız';

const openImage = (file: Blob) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new window.Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('görsel açılamadı'));
  // Adres sepete eklenene kadar çizimde kullanılır; sayfadan çıkınca tarayıcı bırakır.
  img.src = URL.createObjectURL(file);
});

/** Vitrinde fotoğraf yerleştirme penceresi: iki yüzün düz baskı alanı ve yanında canlı kupa. */
export default function VitrinPanel({ model, mug, initial, incoming, text, font, color, field, onField, onClose }: Props) {
  const SHEET = useMemo(() => printSize(model), [model]);
  const [design, setDesign] = useState<HeroDesign>(() => {
    if (initial) return initial;
    const start = emptyDesign();
    if (text.trim()) start.front.layers = layersFromLegacy({ text: text.trim(), font, photos: [] });
    return start;
  });
  const [side, setSide] = useState<SideId>('front');
  const [selected, setSelected] = useState<string | null>(null);
  const [cutting, setCutting] = useState(false);
  const [error, setError] = useState('');
  const [fonts, setFonts] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const current = design[side];

  const change = (id: SideId, next: (s: HeroSide) => HeroSide) => setDesign((d) => ({ ...d, [id]: next(d[id]) }));
  const setLayers = (id: SideId, next: (l: Layer[]) => Layer[]) => change(id, (s) => ({ ...s, layers: next(s.layers) }));

  const addPhoto = async (file: File, id: SideId) => {
    setError('');
    if (compactSide(design.front).photos.length + compactSide(design.back).photos.length >= MAX_HERO_PHOTOS) {
      setError(`En fazla ${MAX_HERO_PHOTOS} fotoğraf eklenebilir.`);
      return;
    }
    try {
      if (!(await isUsableImage(file))) throw new Error('açılamadı');
      const image = await openImage(file);
      const layerId = photoLayer(0).id;
      change(id, (s) => {
        // Hazır yazı varsa fotoğraf üstte, yazı altta başlar.
        const written = s.layers.find((l) => l.kind === 'text');
        const first = !s.photos.length && !s.layers.some((l) => l.kind === 'photo');
        const layers: Layer[] = written?.kind === 'text' && first
          ? layersFromLegacy({ text: written.text, font: written.font as PrintFont, photos: ['yeni'] }).map((l) => (l.kind === 'photo' ? { ...l, id: layerId, n: s.photos.length } : l))
          : addLayer(s.layers, photoLayer(s.photos.length, { id: layerId }));
        return { photos: [...s.photos, { file, image }], layers };
      });
      setSelected(layerId);
    } catch {
      setError('Bu dosya açılamadı. JPG veya PNG bir fotoğraf deneyin.');
    }
  };

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (incoming) addPhoto(incoming, 'front');
    box.current?.focus();
    // Yalnız pencere açılırken.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // El yazısı indikten sonra bir kez daha çizilir.
  useEffect(() => {
    document.fonts.load("700 48px 'Shantell Sans Variable'").then(() => setFonts((n) => n + 1), () => {});
  }, []);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = before; };
  }, []);

  // Yazı tipi inince yeni nesne: tuval ve fincan yeniden çizilir.
  /* eslint-disable react-hooks/exhaustive-deps */
  const frontAssets = useMemo(() => sideAssets(design.front), [design.front.photos, fonts]);
  const backAssets = useMemo(() => sideAssets(design.back), [design.back.photos, fonts]);
  /* eslint-enable react-hooks/exhaustive-deps */
  const assets = side === 'front' ? frontAssets : backAssets;

  const [measure] = useState(() => document.createElement('canvas').getContext('2d'));
  const geometry = useMemo(
    () => (measure ? layerGeometry(measure, current.layers, SHEET, assets) : []),
    [measure, current.layers, assets, SHEET],
  );

  const front: PrintContent = useMemo(() => ({ text: '', font: 'duz', photo: null, layers: design.front.layers, assets: frontAssets }), [design.front.layers, frontAssets]);
  const back: PrintContent | undefined = useMemo(
    () => (design.back.layers.length ? { text: '', font: 'duz', photo: null, layers: design.back.layers, assets: backAssets } : undefined),
    [design.back.layers, backAssets],
  );

  const chosen = current.layers.find((l) => l.id === selected);
  const photo = chosen?.kind === 'photo' ? chosen : undefined;
  const written = chosen?.kind === 'text' ? chosen : undefined;

  const toggleCut = async () => {
    if (!photo) return;
    const id = side;
    const source = current.photos[photo.n];
    setError('');
    if (photo.cut) { setLayers(id, (l) => updateLayer(l, photo.id, { cut: false })); return; }
    try {
      if (!source.cut) {
        setCutting(true);
        const cut = await removeBackground(source.image);
        change(id, (s) => ({ ...s, photos: s.photos.map((p) => (p.file === source.file ? { ...p, cut } : p)) }));
      }
      setLayers(id, (l) => updateLayer(l, photo.id, { cut: true }));
    } catch {
      setError('Arka plan silinemedi. Siparişte belirtirseniz biz sileriz.');
    } finally {
      setCutting(false);
    }
  };

  /** Seçili fotoğrafın yerine yenisi: yeri ve boyu kalır. */
  const swapPhoto = async (file: File, target: PhotoLayer) => {
    setError('');
    try {
      if (!(await isUsableImage(file))) throw new Error('açılamadı');
      const image = await openImage(file);
      change(side, (s) => ({
        photos: s.photos.map((p, n) => (n === target.n ? { file, image } : p)),
        layers: updateLayer(s.layers, target.id, { cut: false }),
      }));
    } catch {
      setError('Bu dosya açılamadı. JPG veya PNG bir fotoğraf deneyin.');
    }
  };

  const addText = () => {
    const layer = textLayer({ text: PLACEHOLDER, s: 0.16, y: current.layers.length ? 0.84 : 0.5, mw: 0.8 });
    setLayers(side, (l) => addLayer(l, layer));
    setSelected(layer.id);
  };

  // Hiç değiştirilmeyen örnek yazı basılmaz.
  const real = (s: HeroSide): HeroSide => ({ ...s, layers: s.layers.filter((l) => l.kind !== 'text' || l.text.trim() !== PLACEHOLDER) });
  const close = () => onClose(compactDesign({ front: real(design.front), back: real(design.back) }));
  const latest = useRef(close);
  latest.current = close;
  // Telefonun geri tuşu sayfadan çıkmak yerine pencereyi kapatır.
  const pushed = useRef(false);
  useEffect(() => {
    if (!pushed.current) {
      pushed.current = true;
      window.history.pushState({ ...window.history.state, vitrinPanel: true }, '');
    }
    const back = () => latest.current();
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const leave = () => { if (window.history.state?.vitrinPanel) window.history.back(); else close(); };

  // Seçili öğe düğmelerle de büyütülür ve döndürülür: taşan fotoğrafın tutamakları ekran dışında kalabilir.
  const shape = chosen ? geometry.find((g) => g.id === chosen.id) : undefined;
  const patch = (next: Partial<Layer>) => { if (chosen) setLayers(side, (l) => updateLayer(l, chosen.id, next)); };
  const scale = (factor: number) => { if (chosen) patch(resize(chosen, shape, SHEET, shownSize(chosen, shape) * factor)); };
  const remove = (id: string) => { setLayers(side, (l) => removeLayer(l, id)); setSelected(null); };
  const pickSide = (id: SideId) => { setSide(id); setSelected(null); };

  return (
    <div
      ref={box}
      className="vp"
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğrafı yerleştirin"
      tabIndex={-1}
      style={{ ['--field' as string]: field, ['--on-field' as string]: onField }}
      onKeyDown={(e) => { if (e.key === 'Escape' && !e.defaultPrevented) leave(); }}
    >
      <div className="vp-kutu">
        <div className="vp-bas">
          <div className="vp-yuzler" role="group" aria-label="Yüz">
            {SIDES.map((id) => (
              <button key={id} type="button" aria-pressed={side === id} onClick={() => pickSide(id)}>
                {SIDE_LABELS[id]}
                {id === 'back' && !design.back.layers.length && <small>aynı fiyat</small>}
              </button>
            ))}
          </div>
          <button type="button" className="btn vp-tamam" onClick={leave} disabled={cutting}>Tamam</button>
        </div>

        <div className="vp-govde">
          <div className="vp-fincan">
            {mug(front, back, side)}
          </div>
          <div className="vp-tahta" style={{ ['--ratio' as string]: SHEET.width / SHEET.height }}>
            <Tahta
              sheet={SHEET}
              background={mugPalette(model, color).body}
              layers={current.layers}
              assets={assets}
              geometry={geometry}
              selected={selected}
              onSelect={setSelected}
              onChange={(id, patch) => setLayers(side, (l) => updateLayer(l, id, patch))}
              onRemove={remove}
              label={`${SIDE_LABELS[side]} baskı alanı`}
            />
          </div>
        </div>

        {written && (
          <div className="vp-yazi">
            <input
              type="text"
              aria-label="Yazı"
              value={written.text === PLACEHOLDER ? '' : written.text.replace(/\n/g, ' ')}
              placeholder="Yazınız"
              maxLength={40}
              onChange={(e) => setLayers(side, (l) => updateLayer(l, written.id, { text: e.target.value }))}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            />
            <button type="button" aria-pressed={written.font === 'el'} onClick={() => setLayers(side, (l) => updateLayer(l, written.id, { font: written.font === 'el' ? 'duz' : 'el' }))}>
              <IPencil size={18} /> El yazısı
            </button>
          </div>
        )}

        {chosen ? (
          <>
            <div className="vp-boy">
              <button type="button" aria-label="Küçült" onClick={() => scale(1 / 1.12)}>−</button>
              <input
                type="range"
                aria-label="Boyut"
                min={SIZE_RANGE[chosen.kind].min}
                max={chosen.kind === 'photo' ? Math.max(3, chosen.s) : maxSize(chosen, shape, SHEET)}
                step={0.01}
                value={shownSize(chosen, shape)}
                onChange={(e) => patch(resize(chosen, shape, SHEET, Number(e.target.value)))}
              />
              <button type="button" aria-label="Büyüt" onClick={() => scale(1.12)}>+</button>
            </div>
            <div className="vp-secili" role="group" aria-label="Seçili öğe">
              {chosen.kind === 'photo' && (
                <>
                  <button type="button" onClick={() => { if (shape) patch(coverPhoto(shape, SHEET)); }}><ISize size={22} />Alanı kapla</button>
                  <label>
                    <ISwap size={22} />Değiştir
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) swapPhoto(f, chosen); }} />
                  </label>
                  <button type="button" aria-pressed={Boolean(chosen.cut)} disabled={cutting} onClick={toggleCut}>
                    <IWand size={22} />{cutting ? 'Siliniyor…' : chosen.cut ? 'Fonu geri al' : 'Fonu sil'}
                  </button>
                </>
              )}
              <button type="button" onClick={() => patch({ r: normalizeAngle(chosen.r + 15) })}><IRotate size={22} />Döndür</button>
              <button type="button" onClick={() => { if (shape) patch(moveTo(chosen, shape, SHEET, SHEET.width / 2, SHEET.height / 2, false).patch); }}><ICenter size={22} />Ortala</button>
              <button type="button" className="is-sil" onClick={() => remove(chosen.id)}><ITrash size={22} />Sil</button>
            </div>
          </>
        ) : (
          <p className="vp-ipucu">
            {current.layers.length ? 'Düzenlemek için fotoğrafa ya da yazıya dokunun.' : `${SIDE_LABELS[side]} boş. Fotoğraf ya da yazı ekleyin.`}
          </p>
        )}
        {chosen?.kind === 'photo' && <p className="vp-ipucu is-parmak">Parmağınızla sürükleyin, iki parmakla büyütün.</p>}
        <p className="vp-hata" role="alert">{error}</p>

        <div className="vp-alt">
          <label className="vp-dugme">
            <IPhoto size={22} /> Fotoğraf ekle
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) addPhoto(f, side); }}
            />
          </label>
          <button type="button" className="vp-dugme" onClick={addText}><IText size={22} /> Yazı ekle</button>
        </div>
      </div>
    </div>
  );
}
