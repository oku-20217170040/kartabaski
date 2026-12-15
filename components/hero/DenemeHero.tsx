'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import KupaTuvali from './KupaTuvali';
import HediyeSahne from './HediyeSahne';
import type { GiftKind } from '@/components/mug3d/hediye-nesneler';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';
import { giftHref, type GiftSuggestion } from '@/lib/hediyelik';
import { pickGifts, type ShowcaseGift } from '@/lib/hediyelik-vitrin';
import { HERO_PRODUCT_SLUG } from '@/lib/vitrin';
import type { HeroKupa } from '@/lib/hero';
import type { PrintContent } from '@/lib/mug-print';

type Choice = 'kupa' | GiftKind;
const LABEL: Record<Choice, string> = { kupa: 'Kupa', kure: 'Kar küresi', mum: 'Mum', pelus: 'Peluş' };
const PRINT: PrintContent = { text: 'Adınız', font: 'duz', photo: null };

/**
 * Gizli bağlantıyı açan tarayıcıda ana sayfanın açılışı: tek sahnede kupa ve hediyelikler.
 * Çipe dokununca ortadaki nesne değişir; ziyaretçi sitenin yalnız kupa satmadığını ilk bakışta görür.
 */
/** Kupa listesi okunamazsa (veritabanı yanıt vermezse) bile açılış çalışsın: Latte modeli ve ana sayfa bağlantısı kullanılır. */
export default function DenemeHero({ kupalar }: { kupalar: HeroKupa[] }) {
  const kupa = useMemo(() => kupalar.find((k) => k.slug === HERO_PRODUCT_SLUG) ?? kupalar[0], [kupalar]);
  const [gifts, setGifts] = useState<ShowcaseGift[]>([]);
  const [choice, setChoice] = useState<Choice>('kupa');

  useEffect(() => {
    let alive = true;
    fetch('/api/hediyelik/oneri', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { gifts: [] }))
      .then((d: { gifts?: GiftSuggestion[] }) => { if (alive) setGifts(pickGifts(d.gifts ?? [])); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const chips: Choice[] = ['kupa', ...gifts.map((g) => g.kind)];
  const gift = gifts.find((g) => g.kind === choice);
  const color = kupa?.colors[0];

  return (
    <section className="dhero" aria-labelledby="dhero-baslik">
      <div className="wrap dhero-grid">
        <div className="dhero-metin">
          <h1 id="dhero-baslik" className="dhero-baslik">Kupa bastırın, yanına hediyesini seçin</h1>
          <p className="dhero-lead">Adınızı ya da fotoğrafınızı kupaya biz basarız. Hazır hediyelikleri de aynı pakette, tek kargoyla göndeririz.</p>

          <div className="dhero-ciplar" role="group" aria-label="Ürün türü">
            {chips.map((c) => (
              <button key={c} type="button" aria-pressed={choice === c} className={choice === c ? 'is-on' : undefined} onClick={() => setChoice(c)}>{LABEL[c]}</button>
            ))}
          </div>

          <div className="dhero-bilgi" aria-live="polite">
            {choice === 'kupa' || !gift ? (
              <>
                <span><b>{kupa?.title ?? 'Kişiye özel kupa'}</b>{kupa && <small>{kupa.price}</small>}</span>
                <small>Adınız, fotoğrafınız ya da hazır şablon: kupaya biz basarız.</small>
              </>
            ) : (
              <>
                <span><b>{gift.title}</b><small>{formatPriceRange(gift.price, 0)}</small></span>
                <small>Hazır gelir, baskı gerekmez. Kupanızla aynı pakette gönderilir.</small>
              </>
            )}
          </div>

          <div className="dhero-dugmeler">
            {choice === 'kupa' || !gift ? (
              <Link className="btn btn-primary" href={kupa ? `/tasarla/${kupa.slug}` : '/#urunler'}>Kupanızı tasarlayın <ArrowRightIcon size={18} /></Link>
            ) : (
              <Link className="btn btn-primary" href={giftHref(gift.id)}>Hediyeliğe bak <ArrowRightIcon size={18} /></Link>
            )}
            <Link className="btn btn-outline" href="/hediyelik">Tüm hediyelikler</Link>
          </div>
        </div>

        <div className="dhero-sahne">
          {choice === 'kupa' && kupa ? (
            <KupaTuvali model={kupa.model} color={color} print={PRINT} live load />
          ) : choice === 'kupa' ? (
            <KupaTuvali model="latte" print={PRINT} live load />
          ) : (
            gift && <HediyeSahne kind={gift.kind} fallbackImage={gift.images[0] ? cloudinaryUrl(gift.images[0], 'f_auto,q_auto,w_600') : undefined} />
          )}
        </div>
      </div>
    </section>
  );
}
