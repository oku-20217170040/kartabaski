'use client';

import { useCallback, useState } from 'react';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { saveAyarAction } from '@/lib/actions-paylasim';
import { trDayKey } from '@/lib/tr-time';
import { IconCalendar, IconCheck, IconCog, IconVideo } from '@/components/admin/icons';
import Havuz from './Havuz';
import Takvim from './Takvim';
import Duzenle from './Duzenle';
import Ayarlar from './Ayarlar';
import { CANLI_UYARISI, TUR, gunAdi, saat, type PanelProps } from './ortak';
import { useHatirla } from '@/lib/geri';

const SEKMELER = [
  { id: 'takvim', ad: 'Takvim', Icon: IconCalendar },
  { id: 'video', ad: 'Videolar', Icon: IconVideo },
  { id: 'gecmis', ad: 'Geçmiş', Icon: IconCheck },
  { id: 'ayarlar', ad: 'Ayarlar', Icon: IconCog },
] as const;

/** Paylaşım Paneli'nin görünümü; veriyi ve kaydetmeyi sayfa verir. */
export default function Ekran(props: PanelProps) {
  const { data, busy, run } = props;
  const [sekme, setSekme] = useHatirla<(typeof SEKMELER)[number]['id']>('paylasim', 'takvim');
  const [secili, setSecili] = useState<string | null>(null);
  const kapat = useCallback(() => setSecili(null), []);
  const { confirm, dialog } = useConfirm();
  const [havuzAcildi, setHavuzAcildi] = useState(sekme === 'video');
  const bugun = trDayKey(data.now);
  const takvim = data.items.filter((i) => trDayKey(i.at) >= bugun);
  const gecmis = data.items.filter((i) => trDayKey(i.at) < bugun && (i.status !== 'bekliyor' || Object.keys(i.targets).length)).reverse();
  const siradaki = takvim.find((i) => i.status === 'bekliyor' && i.at > data.now);
  const item = data.items.find((i) => i.key === secili);
  const durum = data.ayar.paused ? 'durdu' : data.ayar.mode;

  return (
    <div className="pl">
      {dialog}
      <div className="pl-ust" data-durum={durum}>
        <div>
          <h1>Paylaşım Paneli</h1>
          <p>
            <b>{durum === 'canli' ? 'Canlı' : durum === 'durdu' ? 'Durduruldu' : 'Önizleme'}</b>
            {durum === 'onizleme' && ' · yayın kapalı'}
            {siradaki && ` · ${durum === 'onizleme' ? 'canlıda ilk paylaşım' : 'sıradaki'}: ${TUR[siradaki.kind].toLocaleLowerCase('tr-TR')}, ${trDayKey(siradaki.at) === bugun ? 'bugün' : gunAdi(siradaki.at)} ${saat(siradaki.at)}`}
          </p>
        </div>
        {durum === 'onizleme' ? (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={async () => {
            if (await confirm({ title: 'Canlıya alınsın mı?', message: CANLI_UYARISI })) void run(() => saveAyarAction({ mode: 'canli' }), 'Canlıya alındı');
          }}>Canlıya al</button>
        ) : (
          <button type="button" className={`btn ${data.ayar.paused ? 'btn-primary' : 'btn-secondary'}`} disabled={busy}
            onClick={() => void run(() => saveAyarAction({ paused: !data.ayar.paused }), data.ayar.paused ? 'Devam ediyor' : 'Durduruldu')}>
            {data.ayar.paused ? 'Devam ettir' : 'Durdur'}
          </button>
        )}
      </div>

      <nav className="pl-sekmeler">
        {SEKMELER.map(({ id, ad, Icon }) => (
          <button key={id} type="button" aria-current={sekme === id} onClick={() => { setSekme(id); if (id === 'video') setHavuzAcildi(true); }}><Icon size={18} /> {ad}</button>
        ))}
      </nav>

      {sekme === 'takvim' && <Takvim data={data} items={takvim} onSec={setSecili} bos="Sırada paylaşım yok. Stokta fotoğraflı ürün olduğundan ve türlerin Ayarlar’da açık olduğundan emin olun." />}
      {sekme === 'gecmis' && <Takvim data={data} items={gecmis} onSec={setSecili} bos="Henüz yayın yok." />}
      {havuzAcildi && <div hidden={sekme !== 'video'}><Havuz {...props} /></div>}
      {sekme === 'ayarlar' && <Ayarlar {...props} />}

      {item && <Duzenle key={item.key} {...props} item={item} onKapat={kapat} />}
    </div>
  );
}
