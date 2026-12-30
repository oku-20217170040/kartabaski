'use client';
/* eslint-disable @next/next/no-img-element */
// "Havuzu doldur" isteği ve müzik listesi. Hepsi isteğe bağlıdır; boş bırakılan alan kendiliğinden seçilir.
import { useEffect, useMemo, useRef, useState } from 'react';
import { kapaliMuzikAction, muzikDurumAction } from '@/lib/actions-paylasim';
import { getVideoLibraryAction } from '@/lib/actions-video';
import { useToast } from '@/components/admin/Toast';
import { cloudinaryThumb, displayTitle } from '@/lib/format';
import { BOS_ISTEK, SURELER, type Istek } from '@/lib/paylasim/havuz';
import { otoParcalar, telifliMi, type Hava } from '@/lib/paylasim/muzik';
import { TRACKS, type Track } from '@/lib/video/muzikler';
import { ALL_SARKI_TRACKS } from '@/lib/video/hikayeler';
import { isDini } from '@/lib/video/dini';
import { TREND_TRACKS } from '@/lib/video/trend-muzikler';
import { trackUrl } from '@/lib/video/kayitli';
import { TEMPLATES } from '@/lib/video/sablonlar';
import type { PanelData } from '@/lib/actions-paylasim';

const trendler = new Set(TREND_TRACKS.map((t) => t.id));
/** Listede gösterilen bütün sesler, başlıklarıyla. */
export function muzikGruplari(kendi: Track[]): { ad: string; parcalar: Track[] }[] {
  return [
    { ad: 'Telifsiz (sitedeki)', parcalar: TRACKS },
    { ad: 'Yüklediklerim', parcalar: kendi },
    { ad: 'Popüler şarkılar (telifli)', parcalar: TREND_TRACKS },
    { ad: 'İlahiler ve hikâye şarkıları (yalnız elle, telifli)', parcalar: ALL_SARKI_TRACKS.filter((t) => !trendler.has(t.id)) },
  ].filter((g) => g.parcalar.length);
}

export function useMuzikler() {
  const [kendi, setKendi] = useState<Track[]>([]);
  useEffect(() => {
    getVideoLibraryAction().then((l) => setKendi(l.muzikler.map((t): Track => ({ id: t.id, ad: t.ad, tur: 'kendi', sure: t.sure, url: trackUrl(t.publicId) }))), () => {});
  }, []);
  return kendi;
}

function Secim<T extends string | number>({ ad, secenekler, deger, sec }: { ad: string; secenekler: [T, string][]; deger: T; sec: (v: T) => void }) {
  return (
    <fieldset className="pl-alan">
      <legend>{ad}</legend>
      <div className="pl-secim">
        {secenekler.map(([v, l]) => <button key={v} type="button" aria-pressed={v === deger} onClick={() => sec(v)}>{l}</button>)}
      </div>
    </fieldset>
  );
}

function MuzikListesi({ kendi }: { kendi: Track[] }) {
  const toast = useToast();
  const [kapali, setKapali] = useState<string[] | null>(null);
  const [calan, setCalan] = useState('');
  const ses = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { kapaliMuzikAction().then(setKapali, () => { setKapali([]); toast.error('Müzik ayarı okunamadı; hepsi açık gösteriliyor.'); }); }, [toast]);
  useEffect(() => () => ses.current?.pause(), []);
  const dinle = (t: Track) => {
    ses.current?.pause();
    if (calan === t.id) { setCalan(''); return; }
    const a = new Audio(t.url);
    ses.current = a;
    a.onended = () => setCalan('');
    a.play().then(() => setCalan(t.id), () => { setCalan(''); toast.error('Parça çalınamadı.'); });
  };
  const degistir = (id: string, acik: boolean) => {
    setKapali((k) => (acik ? (k ?? []).filter((x) => x !== id) : [...(k ?? []), id]));
    muzikDurumAction(id, acik).then((r) => { if (r.error) toast.error(r.error); }, () => toast.error('Kaydedilemedi.'));
  };
  if (!kapali) return <p className="pl-not">Müzikler yükleniyor…</p>;
  const oto = new Set(otoParcalar(kendi, kapali).map((t) => t.id));
  const otoAday = new Set(otoParcalar(kendi, []).map((t) => t.id));
  return (
    <>
      <p className="pl-not">İşaretli {oto.size} parça otomatik seçime girer. İşareti kaldırılan otomatikte çalmaz; yine elle seçebilirsiniz.</p>
      {muzikGruplari(kendi).map((g) => (
        <fieldset key={g.ad} className="pl-alan">
          <legend>{g.ad}</legend>
          <ul className="pl-parcalar">
            {g.parcalar.map((t) => (
              <li key={t.id}>
                <label>
                  <input type="checkbox" disabled={!otoAday.has(t.id)} checked={oto.has(t.id)} onChange={(e) => degistir(t.id, e.target.checked)} />
                  <span>{t.ad}</span>
                </label>
                <button type="button" className="btn btn-secondary btn-sm" aria-pressed={calan === t.id} onClick={() => dinle(t)}>{calan === t.id ? 'Dur' : 'Dinle'}</button>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
    </>
  );
}

export interface IstekProps { data: PanelData; istek: Istek; degis: (next: Istek) => void; dosya: File | null; dosyaSec: (f: File | null) => void; kendi: Track[] }

export default function HavuzIstek({ data, istek, degis, dosya, dosyaSec, kendi }: IstekProps) {
  const set = (parca: Partial<Istek>) => degis({ ...istek, ...parca });
  const urunler = data.urunler.filter((u) => u.inStock && u.videoOlur);
  const tek = istek.urunler.length === 1 ? urunler.find((u) => u.id === istek.urunler[0]) : undefined;
  const [liste, setListe] = useState(false);
  const gorunumler = useMemo(() => TEMPLATES.filter((t) => !isDini(t.plan) && !/^(din|hal)-/.test(t.id)), []);
  return (
    <div className="pl-istek">
      <Secim ad="Kaç video" secenekler={[1, 2, 4, 6, 8].map((n): [number, string] => [n, String(n)])} deger={istek.adet} sec={(adet) => set({ adet })} />
      <fieldset className="pl-alan">
        <legend>Ürün{istek.urunler.length ? ` (${istek.urunler.length} seçili)` : ' (seçmezseniz sırayla hepsi)'}</legend>
        <div className="pl-urunler">
          {urunler.map((u) => (
            <button key={u.id} type="button" aria-pressed={istek.urunler.includes(u.id)}
              onClick={() => set({ urunler: istek.urunler.includes(u.id) ? istek.urunler.filter((x) => x !== u.id) : [...istek.urunler, u.id], renk: '' })}>
              {u.images[0] && <img src={cloudinaryThumb(u.images[0])} alt="" loading="lazy" />}
              <span>{displayTitle(u.title)}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {tek && tek.colors.length > 1 && (
        <Secim ad="Renk" secenekler={[['', 'Fark etmez'], ...tek.colors.map((c): [string, string] => [c, c])]} deger={istek.renk} sec={(renk) => set({ renk })} />
      )}
      <Secim ad="Baskı" secenekler={[['iki', 'İki yüze'], ['tek', 'Yalnız ön yüze']]} deger={istek.tek ? 'tek' : 'iki'} sec={(v) => set({ tek: v === 'tek' })} />
      <Secim<Hava> ad="Hava" secenekler={[['', 'Fark etmez'], ['sakin', 'Sakin'], ['hareketli', 'Hareketli']]} deger={istek.hava} sec={(hava) => set({ hava })} />
      <Secim ad="Süre" secenekler={[[0, 'Otomatik'], ...SURELER.map((s): [number, string] => [s, `${s} sn`])]} deger={istek.saniye} sec={(saniye) => set({ saniye })} />
      <div className="pl-ikili">
        <label className="pl-alan"><span>Konu</span>
          <select value={istek.grup} onChange={(e) => set({ grup: e.target.value })}>
            <option value="">Fark etmez</option>
            {data.gruplar.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="pl-alan"><span>Video görünümü</span>
          <select value={istek.gorunum} onChange={(e) => set({ gorunum: e.target.value })}>
            <option value="">Otomatik</option>
            {gorunumler.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <label className="pl-alan"><span>Kupadaki isim</span>
          <input value={istek.isim} maxLength={24} placeholder="Örnek isim" onChange={(e) => set({ isim: e.target.value })} />
        </label>
        <label className="pl-alan"><span>Açılış cümlesi</span>
          <input value={istek.yazi} maxLength={60} placeholder="Otomatik" onChange={(e) => set({ yazi: e.target.value })} />
        </label>
      </div>
      <label className="pl-alan"><span>Müzik</span>
        <select value={istek.muzik} onChange={(e) => { set({ muzik: e.target.value }); if (e.target.value !== 'cihaz') dosyaSec(null); }}>
          <option value="oto">Otomatik (her videoya ayrı)</option>
          <option value="sessiz">Sessiz</option>
          <option value="cihaz">Bu cihazdan dosya</option>
          {muzikGruplari(kendi).map((g) => (
            <optgroup key={g.ad} label={g.ad}>{g.parcalar.map((t) => <option key={t.id} value={t.id}>{t.ad}</option>)}</optgroup>
          ))}
        </select>
      </label>
      {istek.muzik === 'cihaz' && (
        <label className="pl-alan"><span>{dosya ? dosya.name : 'Ses ya da video dosyası seçin (en çok 25 MB)'}</span>
          <input type="file" accept="audio/*,video/*,.mp3,.m4a,.wav" onChange={(e) => dosyaSec(e.target.files?.[0] ?? null)} />
        </label>
      )}
      {istek.muzik !== 'oto' && istek.muzik !== 'sessiz' && telifliMi(istek.muzik) && (
        <p className="pl-telif">Telifli olabilecek bir ses: platform videoyu susturabilir ya da kaldırabilir.</p>
      )}
      <div className="pl-dugmeler">
        <button type="button" className="btn btn-secondary" aria-expanded={liste} onClick={() => setListe((v) => !v)}>{liste ? 'Müzik listesini kapat' : 'Müzik listesi: aç, dinle, kapat'}</button>
        <button type="button" className="btn btn-secondary" onClick={() => { degis(BOS_ISTEK); dosyaSec(null); }}>Seçimleri temizle</button>
      </div>
      {liste && <MuzikListesi kendi={kendi} />}
    </div>
  );
}
