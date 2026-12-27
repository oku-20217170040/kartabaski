/* eslint-disable @next/next/no-img-element */
import { cloudinaryThumb } from '@/lib/format';
import { videoPosterUrl } from '@/lib/social-video-utils';
import { trDayKey, DAY_MS } from '@/lib/tr-time';
import { PLATFORMLAR, type Paylasim } from '@/lib/paylasim/types';
import type { PanelData } from '@/lib/actions-paylasim';
import { DURUM, KANAL, TUR, gunAdi, saat } from './ortak';

export const baslik = (data: PanelData, item: Paylasim) =>
  item.kind === 'sablon'
    ? data.sablonAdlari[item.productId] ?? 'Hazır şablon'
    : data.urunler.find((u) => u.id === item.productId)?.title ?? 'Ürün';

export const kucuk = (data: PanelData, item: Paylasim) =>
  item.video ? videoPosterUrl(item.video.publicId, item.video.coverAt ?? 0, 400) : item.kind === 'sablon' ? `/${item.imageIds[0]}` : data.hikayeler[item.key] ?? cloudinaryThumb(item.imageIds[0]);

function Kart({ data, item, onSec }: { data: PanelData; item: Paylasim; onSec: (key: string) => void }) {
  const kanallar = PLATFORMLAR[item.kind].filter((p) => data.ayar.platforms[p]);
  const gecti = item.status === 'bekliyor' && item.at <= data.now;
  return (
    <button type="button" className="pl-kart" data-status={item.status} onClick={() => onSec(item.key)}>
      <span className="pl-saat">{saat(item.at)}</span>
      <span className={`pl-gorsel${item.kind === 'hikaye' || item.kind === 'video' ? ' is-dikey' : ''}`}>
        <img src={kucuk(data, item)} alt="" loading="lazy" />
        {item.imageIds.length > 1 && <b>{item.imageIds.length}</b>}
      </span>
      <span className="pl-bilgi">
        <strong>{baslik(data, item)}</strong>
        <span>{TUR[item.kind]}{item.color ? ` · ${item.color}` : ''}{item.elle ? ' · saat elle' : ''}</span>
        {(item.status !== 'bekliyor' || gecti) && (
          <em data-status={item.status}>{gecti ? 'Saati geçti' : DURUM[item.status]}</em>
        )}
        <span className="pl-kanallar" aria-label={kanallar.map((p) => KANAL[p].ad).join(', ')}>
          {kanallar.map((p) => { const Icon = KANAL[p].Icon; return <Icon key={p} size={15} />; })}
        </span>
      </span>
      <span className="pl-ok" aria-hidden="true">›</span>
    </button>
  );
}

export default function Takvim({ data, items, onSec, bos }: {
  data: PanelData; items: Paylasim[]; onSec: (key: string) => void; bos: string;
}) {
  if (!items.length) return <p className="pl-bos">{bos}</p>;
  const gunler = new Map<string, Paylasim[]>();
  for (const i of items) gunler.set(trDayKey(i.at), [...(gunler.get(trDayKey(i.at)) ?? []), i]);
  const ad = (key: string, at: number) =>
    key === trDayKey(data.now) ? 'Bugün' : key === trDayKey(data.now + DAY_MS) ? 'Yarın' : gunAdi(at);
  return (
    <div className="pl-takvim">
      {Array.from(gunler, ([key, list]) => (
        <section key={key}>
          <h2>{ad(key, list[0].at)} <small>{list.length} paylaşım</small></h2>
          {list.map((i) => <Kart key={i.key} data={data} item={i} onSec={onSec} />)}
        </section>
      ))}
    </div>
  );
}
