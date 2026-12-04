'use client';

import { useEffect, useRef, useState } from 'react';
import { CloseIcon, PdfUploadArt } from '@/components/icons';
import { useCart } from '@/lib/cart-context';
import { loadFile, saveFile } from '@/lib/cart-files';
import { MAX_LINE_PDFS } from '@/lib/cart-schemas';
import type { CartItem } from '@/lib/cart-types';
import { isLowRes, measurePhoto, PRINT_GOOD_SIDE } from '@/lib/foto-kalite';
import { pdfProblem } from '@/lib/siparis-client';

/** Satırın en küçük fotoğrafı (uzun kenar, px); fotoğraf yoksa ya da ölçülemiyorsa null. */
function useSmallestPhoto(item: CartItem): number | null {
  const ids = [...(item.design?.photos ?? []), ...(item.design?.back?.photos ?? [])];
  const key = ids.join(',');
  const [side, setSide] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    if (!key) { setSide(null); return; }
    Promise.all(key.split(',').map(async (id) => {
      const blob = await loadFile(id).catch(() => null);
      return blob ? measurePhoto(blob) : null;
    })).then((sizes) => {
      const low = sizes.filter((s): s is NonNullable<typeof s> => Boolean(s)).filter(isLowRes).map((s) => Math.max(s.width, s.height));
      if (alive) setSide(low.length ? Math.min(...low) : null);
    });
    return () => { alive = false; };
  }, [key]);
  return side;
}

/** Sepet satırının altında: hazır PDF baskı dosyası ekleme ve düşük çözünürlüklü fotoğraf için "Kaliteyi artır". */
export default function SatirEkleri({ item, busy }: { item: CartItem; busy: boolean }) {
  const { patch } = useCart();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [over, setOver] = useState(false);
  const pdfs = item.pdfs ?? [];
  const small = useSmallestPhoto(item);
  const enhance = item.enhance !== false;

  const addPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await takePdf(file);
  };

  const takePdf = async (file: File) => {
    setError('');
    const problem = await pdfProblem(file);
    if (problem) { setError(problem); return; }
    setAdding(true);
    try {
      const id = await saveFile(file);
      patch(item.key, { pdfs: [...pdfs, { id, name: file.name.slice(0, 120) || 'baski.pdf' }].slice(0, MAX_LINE_PDFS) });
    } catch {
      setError('Dosya bu cihaza kaydedilemedi. Tekrar deneyin.');
    } finally {
      setAdding(false);
    }
  };

  const removePdf = (id: string) => {
    const rest = pdfs.filter((p) => p.id !== id);
    patch(item.key, { pdfs: rest.length ? rest : undefined });
  };

  return (
    <div className="cart-extras">
      {small !== null && (
        <label className="cart-quality">
          <input
            type="checkbox"
            checked={enhance}
            disabled={busy}
            onChange={(e) => patch(item.key, { enhance: e.target.checked ? undefined : false })}
          />
          <span>
            <b>Kaliteyi artır</b>
            Fotoğrafınız baskı için küçük ({small} px, önerilen en az {PRINT_GOOD_SIDE} px). İşaretliyse gönderirken büyütülüp keskinleştirilir.
          </span>
        </label>
      )}

      {pdfs.length > 0 && (
        <ul className="cart-pdfs" aria-label="PDF baskı dosyaları">
          {pdfs.map((p) => (
            <li key={p.id}>
              <span className="cart-pdf-tag">PDF</span>
              <span className="cart-pdf-name">{p.name}</span>
              <button type="button" onClick={() => removePdf(p.id)} disabled={busy} aria-label={`${p.name} dosyasını kaldır`}>
                <CloseIcon size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {pdfs.length < MAX_LINE_PDFS && (pdfs.length === 0 ? (
        <div
          className={`cart-pdf-drop${over ? ' is-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file && !busy) takePdf(file);
          }}
        >
          <PdfUploadArt size={60} />
          <div className="cart-pdf-text">
            <b>Hazır baskı dosyanız var mı?</b>
            <p>
              Tasarımınızı kendiniz ya da grafikerinizle hazırladıysanız PDF olarak ekleyin; kupanızı bu dosyaya göre basarız.
              Logo, kurumsal baskı ve hazır çizimler için en net sonuç budur.
            </p>
            <small>İsteğe bağlı · en çok {MAX_LINE_PDFS} dosya · her biri en çok 10 MB</small>
          </div>
          <button type="button" className="btn btn-outline cart-pdf-btn" onClick={() => input.current?.click()} disabled={busy || adding}>
            {adding ? 'Ekleniyor…' : 'PDF yükleyin'}
          </button>
        </div>
      ) : (
        <button type="button" className="cart-edit" onClick={() => input.current?.click()} disabled={busy || adding}>
          {adding ? 'Ekleniyor…' : 'Bir PDF daha ekleyin'}
        </button>
      ))}
      {pdfs.length < MAX_LINE_PDFS && (
        <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} onChange={addPdf} />
      )}
      {error && <div className="cart-err" role="alert">{error}</div>}
    </div>
  );
}
