'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { havuzKaydetAction, havuzPlanAction, havuzSilAction, siraAction } from '@/lib/actions-paylasim';
import { videoPosterUrl, videoUrl } from '@/lib/social-video-utils';
import { IconPlus } from '@/components/admin/icons';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { displayTitle } from '@/lib/format';
import { BOS_ISTEK, type HavuzVideo, type Istek } from '@/lib/paylasim/havuz';
import { otoParcalar } from '@/lib/paylasim/muzik';
import type { UretimSesi } from './video-uret';
import { muzikGruplari, useMuzikler } from './HavuzIstek';
import { gunAdi, saat, type PanelProps } from './ortak';

const HavuzIstek = dynamic(() => import('./HavuzIstek'), { ssr: false });
const HavuzDuzenle = dynamic(() => import('./HavuzDuzenle'), { ssr: false });

const ISTEK_ANAHTARI = 'karta:havuz-istek';

function Kutu({ data, busy, run, v, duzenle }: PanelProps & { v: HavuzVideo; duzenle: () => void }) {
  const [oynat, setOynat] = useState(false);
  const { confirm, dialog } = useConfirm();
  const item = data.items.find((i) => i.key === `v|${v.id}` && i.status !== 'iptal');
  const urun = data.urunler.find((u) => u.id === v.productId);
  const sirala = async () => {
    const uyari = [
      v.muzik?.telifli ? `"${v.muzik.ad}" telifli olabilir: platform videoyu susturabilir ya da kaldırabilir.` : '',
      v.order ? 'Bu bir müşterinin tasarımı: paylaşmak için izin aldığınızdan emin olun.' : '',
    ].filter(Boolean).join(' ');
    if (uyari && !(await confirm({ title: 'Sıraya eklensin mi?', message: uyari, confirmLabel: 'Sıraya ekle' }))) return;
    void run(() => siraAction(v.id), 'Sıraya eklendi');
  };
  return (
    <article className="pl-video">
      {dialog}
      {oynat ? (
        <video src={videoUrl(v.video.publicId)} poster={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 400)} controls autoPlay playsInline />
      ) : (
        <button type="button" className="pl-video-kapak" aria-label="Videoyu oynat" onClick={() => setOynat(true)}>
          <img src={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 400)} alt="" loading="lazy" />
          <i>{Math.round(v.video.duration)} sn</i>
        </button>
      )}
      <strong>{v.hook || (urun && displayTitle(urun.title))}</strong>
      <span>{urun ? displayTitle(urun.title) : 'Ürün'}{urun && !urun.inStock ? ' · stokta yok' : ''}</span>
      <span>{v.muzik ? v.muzik.ad : 'Sessiz'}{v.muzik?.telifli && <b className="pl-rozet">telifli</b>}</span>
      {item && item.status !== 'bekliyor' ? (
        <span><b>Gönderilemedi.</b> Geçmiş sekmesinden bakın.</span>
      ) : item ? (
        <span><b>Sırada:</b> {gunAdi(item.at)} {saat(item.at)}</span>
      ) : (
        <button type="button" className="btn btn-primary" disabled={busy || !urun?.inStock} onClick={() => void sirala()}>Sıraya ekle</button>
      )}
      <div className="pl-video-alt">
        {v.tarif && <button type="button" className="btn btn-secondary" disabled={busy} onClick={duzenle}>Düzenle</button>}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={async () => {
          if (await confirm({ title: 'Video silinsin mi?', message: 'Havuzdan ve sıradan kalkar.', confirmLabel: 'Sil', danger: true })) void run(() => havuzSilAction(v.id), 'Silindi');
        }}>Sil</button>
      </div>
    </article>
  );
}

/** Seçimlerin kısa özeti: istek kapalıyken neyle üretileceği görünür. */
function ozet(istek: Istek, data: PanelProps['data'], parcaAdi: string) {
  return [
    `${istek.adet} video`,
    istek.urunler.length ? `${istek.urunler.length} ürün` : '',
    istek.renk, istek.grup, istek.hava,
    istek.saniye ? `${istek.saniye} sn` : '',
    istek.tek ? 'tek yüz baskı' : 'iki yüz baskı',
    istek.isim, istek.yazi ? 'kendi cümleniz' : '',
    istek.muzik === 'oto' ? '' : istek.muzik === 'sessiz' ? 'sessiz' : istek.muzik === 'cihaz' ? 'cihazdan müzik' : parcaAdi,
  ].filter(Boolean).join(' · ');
}

export default function Havuz(props: PanelProps) {
  const { data, busy, run } = props;
  const [durum, setDurum] = useState('');
  const [hata, setHata] = useState('');
  const [telifli, setTelifli] = useState(0);
  const [acik, setAcik] = useState(false);
  const [istek, setIstek] = useState<Istek>(BOS_ISTEK);
  const [dosya, setDosya] = useState<File | null>(null);
  const [duzenlenen, setDuzenlenen] = useState<HavuzVideo | null>(null);
  const kendi = useMuzikler();
  const dur = useRef<AbortController | null>(null);
  useEffect(() => () => dur.current?.abort(), []);
  // Son istek bu cihazda hatırlanır (cihazdan seçilen dosya hariç).
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(ISTEK_ANAHTARI) ?? 'null') as Partial<Istek> | null;
      if (s) setIstek({ ...BOS_ISTEK, ...s, muzik: s.muzik === 'cihaz' ? 'oto' : s.muzik ?? 'oto', urunler: Array.isArray(s.urunler) ? s.urunler : [] });
    } catch { /* bozuk kayıt yok sayılır */ }
  }, []);
  const degis = (next: Istek) => { setIstek(next); try { localStorage.setItem(ISTEK_ANAHTARI, JSON.stringify(next)); } catch { /* depolama kapalı */ } };
  const videolar = data.havuz.filter((v) => !v.yayinAt);
  const tumParcalar = muzikGruplari(kendi).flatMap((g) => g.parcalar);

  const doldur = async () => {
    if (istek.muzik === 'cihaz' && !dosya) { setHata('Müzik dosyası seçin ya da müziği "Otomatik" yapın.'); setAcik(true); return; }
    if (dosya && dosya.size > 25 * 1024 * 1024) { setHata('Müzik dosyası 25 MB’dan küçük olmalı.'); setAcik(true); return; }
    const kontrol = new AbortController();
    dur.current = kontrol;
    setHata(''); setTelifli(0); setDurum('Ürünler seçiliyor'); setAcik(false);
    const sorunlar: string[] = [];
    try {
      const { isler, kapali } = await havuzPlanAction(istek);
      if (!isler.length) sorunlar.push('Seçtiklerinize uygun stokta ürün ya da tasarım yok.');
      let ses: UretimSesi;
      if (istek.muzik === 'sessiz') ses = { tur: 'sessiz' };
      else if (istek.muzik === 'cihaz') ses = { tur: 'cihaz', dosya: dosya! };
      else if (istek.muzik === 'oto') ses = { tur: 'oto', parcalar: otoParcalar(kendi, kapali, istek.hava) };
      else {
        const parca = tumParcalar.find((t) => t.id === istek.muzik);
        if (!parca) throw new Error('Seçtiğiniz parça artık listede yok.');
        ses = { tur: 'parca', parca };
      }
      const { videoUret } = await import('./video-uret');
      for (let i = 0; i < isler.length && !kontrol.signal.aborted; i += 1) {
        const bas = `${i + 1}/${isler.length} · ${displayTitle(isler[i].title)}`;
        try {
          const sonuc = await videoUret(isler[i], istek, ses, kontrol.signal, (ne, y) => setDurum(`${bas}: ${ne} %${y}`));
          const { productId, sablonId, color } = isler[i];
          await run(() => havuzKaydetAction({ productId, sablonId, color, ...sonuc }), 'Video havuza eklendi');
          if (sonuc.muzik?.telifli) setTelifli((n) => n + 1);
        } catch (e) {
          if (kontrol.signal.aborted) break;
          sorunlar.push(`${displayTitle(isler[i].title)}: ${e instanceof Error ? e.message : 'üretilemedi'}`);
        }
      }
    } catch (e) {
      sorunlar.push(e instanceof Error ? e.message : 'Havuz doldurulamadı.');
    }
    setHata(sorunlar.join(' · ')); setDurum('');
  };

  return (
    <div className="pl-havuz">
      <div className="pl-doldur">
        {durum ? (
          <button type="button" className="btn btn-secondary" onClick={() => dur.current?.abort()}>Durdur</button>
        ) : (
          <button type="button" className="btn btn-primary adm-btn-icon-label" disabled={busy} onClick={() => void doldur()}><IconPlus size={16} /> Havuzu doldur</button>
        )}
        <button type="button" className="btn btn-secondary" aria-expanded={acik} disabled={Boolean(durum)} onClick={() => setAcik((v) => !v)}>{acik ? 'İsteği kapat' : 'İstek ekle'}</button>
      </div>
      <p className="pl-not" role="status">
        {durum ? `${durum}. Bitene kadar bu sekmeyi açık tutun.` : `Hiçbir şey seçmeden de üretebilirsiniz. Şu an: ${ozet(istek, data, tumParcalar.find((t) => t.id === istek.muzik)?.ad ?? '')}.`}
      </p>
      {hata && <p className="pl-hata" role="alert">{hata}</p>}
      {telifli > 0 && <p className="pl-telif" role="status">{telifli} videonun müziği telifli olabilir: platform videoyu susturabilir ya da kaldırabilir. Havuzda “telifli” etiketiyle görünür.</p>}
      {acik && <HavuzIstek data={data} istek={istek} degis={degis} dosya={dosya} dosyaSec={setDosya} kendi={kendi} />}
      {videolar.length ? (
        <div className="pl-videolar">{videolar.map((v) => <Kutu key={v.id} {...props} v={v} duzenle={() => setDuzenlenen(v)} />)}</div>
      ) : <p className="pl-bos">Havuz boş.</p>}
      {duzenlenen && <HavuzDuzenle data={data} video={duzenlenen} kapat={() => setDuzenlenen(null)} kaydedildi={() => { setDuzenlenen(null); void run(async () => ({}), 'Havuzdaki video güncellendi'); }} />}
    </div>
  );
}
