'use client';

/**
 * Şablon vitrini görsellerini üretir. Yayındaki siteye girmez; yalnız yerel bir kopyada çalıştırılır:
 *   1. Bu dosya `app/vitrin-uret/page.tsx`, `kaydet.ts` ise `app/api/vitrin-uret/route.ts` olarak kopyalanır.
 *   2. Geliştirme sunucusunda /vitrin-uret açılır ve konsolda `await window.__uret()` çalıştırılır.
 *   3. Çıkan `public/sablonlar/` ve `lib/vitrin-sablon.json` depoya geri alınır.
 *   Vitrin görselleri kupasızdır (yalnız tasarım).
 *   4. Sosyal medya görselleri (kupa üzerinde) için `await window.__sosyal()`: `public/sosyal/` ve `lib/sosyal-sablon.json`.
 */
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import MugPreview from '@/components/MugPreview';
import type { Assets } from '@/lib/tasarim/ciz';
import type { Layer } from '@/lib/tasarim/model';
import { sampleSources } from '@/lib/tasarim/sablon/ornek-foto';
import { TEMPLATES, TEMPLATE_GROUPS, Template, photoSlots, previewLayers, templatesIn } from '@/lib/tasarim/sablonlar';
import { AssetStore } from '@/lib/tasarim/varliklar';
import { loadFont, plain } from '@/lib/tasarim/yazi-tipleri';
import { drawPrint } from '@/lib/mug-print';
import { VITRIN_MUGS } from '@/lib/vitrin';

/** Grup başına görsel sayısı; mevsimlik grupta hepsi alınır. */
const PER_GROUP = 12;
const ALL_OF = ['Kış', 'Teşekkür'];
/** Vitrin görselinin boyu: ön yüzün baskı alanı ve çevresinde beyaz pay. */
const FLAT = { w: 560, h: 440 };
/** Sosyal medya görseli kare ve büyüktür. */
const SOCIAL = 1080;
/** Paylaşım sırasına girecek karışık başlıklar (kış ve teşekkür ayrıca bütünüyle girer). */
const SOCIAL_GROUPS = ['Trend ve meme', 'Telefon ekranı', 'Oyun dünyası', 'Fiş ve etiket', 'Retro ve poster', 'Grafik ve gösterge', 'Doğum günü', 'Sevgili ve çift', 'Öğretmen', 'Anneler', 'Babalar', 'Kahve ve çay'];
const SOCIAL_PER_GROUP = 4;
const sources = sampleSources(0);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const slug = (s: string) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Gruptaki farklı görünümler kapsansın diye eşit aralıklarla seçilir; fotoğrafsızlar önce. */
function pick(group: string): Template[] {
  const all = templatesIn(group);
  if (ALL_OF.includes(group)) return all;
  const bare = all.filter((t) => !photoSlots(t));
  const pool = bare.length >= PER_GROUP ? bare : all;
  const count = Math.min(PER_GROUP, pool.length);
  return Array.from({ length: count }, (_, i) => pool[Math.floor((i * pool.length) / count)]);
}

export default function Page() {
  const [job, setJob] = useState<{ mug: number; layers: Layer[]; assets: Assets } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let store: AssetStore | null = null;
    /** Yazı tipleri ve süsler inene kadar bekler. */
    const prepare = async (t: Template) => {
      store ??= new AssetStore(() => {});
      const layers = previewLayers([], t);
      await Promise.all(layers.map((l) => (
        l.kind === 'text' || (l.kind === 'pattern' && l.text) ? loadFont(l.font, l.bold, l.kind === 'text' ? l.italic : false).catch(() => {}) : null
      )));
      for (let n = 0; n < 200; n += 1) {
        store.assets(sources);
        if (layers.map((l) => store!.status(l, sources)).every((x) => x.settled)) break;
        await sleep(25);
      }
      return { layers, assets: store.assets(sources) };
    };

    /** Vitrin görseli kupasızdır: tasarım, ön yüzün baskı alanı oranında beyaz zemine çizilir. */
    const flat = async (t: Template) => {
      const { layers, assets } = await prepare(t);
      const mug = VITRIN_MUGS[0];
      // Ön yüzün oranı `MugPreview` ile aynıdır (yarıçap × 2,1 genişlik).
      const ratio = ((mug.bodyRight - mug.bodyLeft) * mug.width * 1.05) / ((mug.printBottom - mug.printTop) * mug.height);
      const canvas = document.createElement('canvas');
      canvas.width = FLAT.w;
      canvas.height = FLAT.h;
      const w = Math.min(FLAT.w * 0.92, FLAT.h * 0.92 * ratio);
      const print = document.createElement('canvas');
      print.width = Math.round(w * 2);
      print.height = Math.round((w * 2) / ratio);
      drawPrint(print, { text: '', font: 'duz', photo: null, layers, assets });
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(print, (canvas.width - w) / 2, (canvas.height - w / ratio) / 2, w, w / ratio);
      return canvas.toDataURL('image/webp', 0.86);
    };

    /** Sosyal medya görseli: tasarım kupa fotoğrafının üstünde, kare. */
    const shoot = async (t: Template, mug: number) => {
      const { layers, assets } = await prepare(t);
      flushSync(() => setJob({ mug, layers, assets }));
      // Kupa fotoğrafı yüklenip baskı çizilene kadar beklenir. (`img.decode` arka planda asılı kalabiliyor.)
      let photo: HTMLImageElement | null = null;
      for (let n = 0; n < 400; n += 1) {
        await sleep(15);
        photo = stage.current!.querySelector('img');
        if (photo?.complete && photo.naturalWidth && photo.src.includes(VITRIN_MUGS[mug].file)) break;
      }
      const print = stage.current!.querySelector('canvas')!;
      const canvas = document.createElement('canvas');
      canvas.width = SOCIAL;
      canvas.height = SOCIAL;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width * 0.9;
      const h = (w * VITRIN_MUGS[mug].height) / VITRIN_MUGS[mug].width;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(photo!, x, y, w, h);
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(print, x, y, w, h);
      return canvas.toDataURL('image/jpeg', 0.86);
    };

    Object.assign(window, {
      __sosyal: async () => {
        const yeni = ALL_OF.flatMap((g) => templatesIn(g).filter((t) => !photoSlots(t)));
        const diger = SOCIAL_GROUPS.flatMap((g) => pick(g).filter((t) => !photoSlots(t)).slice(0, SOCIAL_PER_GROUP));
        const list = [];
        const all = [...yeni, ...diger];
        for (let n = 0; n < all.length; n += 1) {
          const t = all[n];
          const data = await shoot(t, n % VITRIN_MUGS.length);
          await fetch('/api/vitrin-uret', { method: 'POST', body: JSON.stringify({ social: `${t.id}.jpg`, data }) });
          list.push({ id: t.id, ad: t.ad, grup: t.grup, slug: slug(t.grup) });
        }
        await fetch('/api/vitrin-uret', { method: 'POST', body: JSON.stringify({ socialList: list }) });
        return list.length;
      },
      __uret: async (from = 0, to = TEMPLATE_GROUPS.length) => {
        let made = 0;
        for (let g = from; g < Math.min(to, TEMPLATE_GROUPS.length); g += 1) {
          const group = TEMPLATE_GROUPS[g];
          const items = [];
          const chosen = pick(group.ad);
          for (let n = 0; n < chosen.length; n += 1) {
            const t = chosen[n];
            await fetch('/api/vitrin-uret', { method: 'POST', body: JSON.stringify({ file: `${t.id}.webp`, data: await flat(t) }) });
            items.push({ id: t.id, ad: t.ad, foto: photoSlots(t) > 0, ...FLAT });
            made += 1;
          }
          await fetch('/api/vitrin-uret', {
            method: 'POST',
            body: JSON.stringify({ order: g, group: { ad: group.ad, slug: slug(group.ad), ikon: group.ikon, toplam: templatesIn(group.ad).length, ornekler: items } }),
          });
        }
        return { made, total: TEMPLATES.length };
      },
    });
  }, []);

  return (
    <main style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fff', display: 'grid', placeItems: 'center' }}>
      <div ref={stage} style={{ width: 504 }}>
        {job && <MugPreview mug={VITRIN_MUGS[job.mug]} text="" font="duz" photo={null} layers={job.layers} assets={job.assets} />}
      </div>
    </main>
  );
}
