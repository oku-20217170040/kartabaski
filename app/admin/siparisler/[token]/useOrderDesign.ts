'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PrintContent } from '@/lib/mug-print';
import { READY_PLACEMENT } from '@/lib/mug3d';
import { type OrderLine, lineSides, orderPdfUrl, uploadsComplete } from '@/lib/siparis-types';
import { trimmedImage } from '@/lib/use-ready-print';
import { useSideContent } from './useSideContent';

const PDF_WIDTH = 1800;
/** Bundan uzun süren yüklemede görseli elle seçme yolu açılır. */
const STUCK_MS = 25_000;
/** Bundan geniş sayfa kupayı saran baskıdır: sol yarısı öne, sağ yarısı arkaya gelir. */
const WRAP_RATIO = 1.9;

const load = (blob: Blob) => new Promise<HTMLImageElement>((ok, no) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => no(new Error('görsel açılamadı'));
  img.src = URL.createObjectURL(blob);
});

async function halves(img: HTMLImageElement): Promise<HTMLImageElement[]> {
  if (img.naturalWidth / img.naturalHeight < WRAP_RATIO) return [await trimmedImage(img)];
  return Promise.all([0, 1].map(async (n) => {
    const c = document.createElement('canvas');
    c.width = Math.floor(img.naturalWidth / 2); c.height = img.naturalHeight;
    c.getContext('2d')!.drawImage(img, -n * c.width, 0);
    const blob = await new Promise<Blob | null>((ok) => { c.toBlob(ok); });
    if (!blob) throw new Error('görsel açılamadı');
    return trimmedImage(await load(blob));
  }));
}

/** Müşterinin PDF baskı dosyasının ilk iki yüzü; dosya tarayıcıda açılır, başka yere gönderilmez. */
async function pdfImages(token: string, ids: string[]): Promise<HTMLImageElement[]> {
  const { getDocumentProxy, renderPageAsImage } = await import('unpdf');
  const out: HTMLImageElement[] = [];
  for (const id of ids) {
    const res = await fetch(orderPdfUrl(token, id));
    if (!res.ok) throw new Error('PDF indirilemedi');
    const pdf = await getDocumentProxy(new Uint8Array(await res.arrayBuffer()));
    for (let n = 1; n <= pdf.numPages && out.length < 2; n += 1) {
      const png = await renderPageAsImage(pdf, n, { width: PDF_WIDTH });
      out.push(...await halves(await load(new Blob([png as Uint8Array<ArrayBuffer>], { type: 'image/png' }))));
    }
    if (out.length >= 2) break;
  }
  return out.slice(0, 2);
}

const asContent = (photo: HTMLImageElement): PrintContent => ({ text: '', font: 'duz', photo, placement: READY_PLACEMENT });

/**
 * Sipariş satırının videoya girecek tasarımı: müşterinin ekranda yaptığı; yoksa PDF dosyası;
 * o da yoksa yöneticinin seçtiği görsel. PDF yalnız `wanted` olunca indirilir.
 */
export function useOrderDesign(token: string, item: OrderLine | null, wanted: boolean) {
  const sides = item ? lineSides(item) : [];
  const front = useSideContent(token, sides[0] ?? null);
  const back = useSideContent(token, sides[1] ?? null);
  /** Fotoğrafı silinmiş (ya da hiç yüklenmemiş) tasarım eksik çizilirdi. */
  const gone = Boolean(item) && !uploadsComplete(item!);
  const drawn = !gone && (front.hasContent || back.hasContent);
  const failed = drawn && (front.failed || (Boolean(sides[1]) && back.failed));
  const waiting = drawn && !failed && (front.loading || (Boolean(sides[1]) && back.loading));
  const pdfs = item?.pdfs ?? [];
  const pdfKey = pdfs.join('|');
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [stuck, setStuck] = useState(false);
  /** Geç açılan görsel, bu arada seçilen başka siparişe düşmesin. */
  const visit = useRef(0);

  useEffect(() => { visit.current += 1; setImages([]); setError(''); setBusy(false); }, [token, item]);
  useEffect(() => {
    setStuck(false);
    if (!waiting) return;
    const t = window.setTimeout(() => setStuck(true), STUCK_MS);
    return () => window.clearTimeout(t);
  }, [waiting, token, item, tries]);
  useEffect(() => {
    if (!wanted || drawn || !pdfKey) return;
    let alive = true;
    setBusy(true);
    pdfImages(token, pdfKey.split('|'))
      .then((list) => { if (alive) setImages(list); }, () => { if (alive) setError('PDF burada açılamadı. Tasarımın görselini kendiniz seçin.'); })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
  }, [wanted, drawn, token, item, pdfKey, tries]);

  /** Ön (ve varsa ikinci dosya arka) yüz için görsel. */
  const pick = useCallback(async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    visit.current += 1;
    const mine = visit.current;
    try {
      const list = await Promise.all(Array.from(files).slice(0, 2).map(load));
      if (visit.current === mine) setImages(list);
    } catch { if (visit.current === mine) setError('Bu görsel açılamadı. JPG ya da PNG deneyin.'); }
  }, []);

  const retry = () => { setError(''); setStuck(false); setTries((n) => n + 1); front.retry(); back.retry(); };

  const own = images.length > 0;
  const broken = failed || (waiting && stuck);
  return {
    front: own ? asContent(images[0]) : front.content,
    back: own ? (images[1] ? asContent(images[1]) : null) : sides[1] ? back.content : null,
    /** Çizilecek bir şey var. */
    has: own || (drawn && !broken),
    loading: own ? false : busy || (waiting && !stuck),
    fromPdf: pdfs.length > 0 && !drawn,
    error: error || (own ? '' : broken ? 'Müşterinin fotoğrafı yüklenemedi. Yeniden deneyin ya da görselini kendiniz seçin.' : gone ? 'Bu siparişin fotoğrafları artık yok. Tasarımın görselini kendiniz seçin.' : ''),
    /** Yeniden denemek işe yarayabilir. */
    canRetry: !own && (broken || (Boolean(error) && !drawn && Boolean(pdfKey))),
    retry, pick, sides: [front, back] as const,
  };
}
