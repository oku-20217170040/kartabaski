'use client';

// Stüdyoda ya da kurgu masasında biten videoyu paylaşım havuzuna koyar (yayınlamaz: sıraya panelden eklenir).
import { useEffect, useState } from 'react';
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { havuzKaydetAction, havuzUrunleriAction } from '@/lib/actions-paylasim';
import { displayTitle } from '@/lib/format';
import { telifliMi } from '@/lib/paylasim/muzik';
import type { Tarif } from '@/lib/paylasim/havuz';
import { ICheck, IPlus } from '@/components/tasarim/ikonlar';
import type { Recording } from './kayit';

export interface HavuzBilgi {
  /** Açık ürünün adı ya da adresi: listede kendiliğinden seçilir. */
  urun?: string;
  color?: string;
  sablonId?: string;
  isim?: string;
  tek?: boolean;
  dini?: boolean;
  hook?: string;
  muzik?: { id: string; ad: string } | null;
  /** Videoyu sonradan yeniden açmaya yarayan kayıt. */
  tarif?: () => Promise<Tarif | null>;
  /** Havuzdaki bu videonun yerine geçer. */
  degistir?: string;
  onDone?: () => void;
}

type Urun = Awaited<ReturnType<typeof havuzUrunleriAction>>[number];
const ayni = (a: string, b: string) => displayTitle(a).toLocaleLowerCase('tr') === displayTitle(b).toLocaleLowerCase('tr');

export default function HavuzaEkle({ recording, bilgi, caption, order }: { recording: Recording; bilgi: HavuzBilgi; caption?: string; order?: string }) {
  const [urunler, setUrunler] = useState<Urun[] | null>(null);
  const [urun, setUrun] = useState('');
  const [part, setPart] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    havuzUrunleriAction().then((list) => {
      setUrunler(list);
      const bul = list.find((u) => u.id === bilgi.urun || u.slug === bilgi.urun || (bilgi.urun && ayni(u.title, bilgi.urun)));
      setUrun(bul?.id ?? '');
    }, () => setError('Ürün listesi yüklenemedi.'));
  }, [bilgi.urun]);

  const ekle = async () => {
    // Havuzdaki video güncellenirken ürünü değişmez (o an stokta olmasa da).
    const secili = bilgi.degistir ? { id: bilgi.urun ?? '' } : urunler?.find((u) => u.id === urun);
    if (!secili) { setError('Videodaki ürünü seçin.'); return; }
    const uyari = [
      bilgi.muzik && telifliMi(bilgi.muzik.id) ? `"${bilgi.muzik.ad}" telifli olabilir: platform videoyu susturabilir ya da kaldırabilir.` : '',
      order ? 'Bu bir müşterinin tasarımı: sosyal medyada paylaşmak için izin aldınız mı?' : '',
      recording.height <= recording.width ? 'Video dikey değil: Reels’te kenarlarda boşluk kalır.' : '',
    ].filter(Boolean);
    if (uyari.length && !window.confirm(`${uyari.join('\n\n')}\n\nHavuza eklensin mi?`)) return;
    setError(''); setPart(0);
    try {
      const webm = recording.type === 'video/webm';
      const file = new File([recording.blob], `havuz.${webm ? 'webm' : 'mp4'}`, { type: recording.type });
      const video = await uploadVideoFile(await createVideoUploadAction(), file, setPart);
      const r = await havuzKaydetAction({
        productId: secili.id, sablonId: bilgi.sablonId ?? '', color: bilgi.color ?? '', dini: bilgi.dini, hook: bilgi.hook ?? '', video,
        muzik: bilgi.muzik ?? null, tarif: (await bilgi.tarif?.()) ?? null, caption, order, degistir: bilgi.degistir,
      });
      if (r.error) throw new Error(r.error);
      setDone(true);
      bilgi.onDone?.();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Video havuza eklenemedi.');
    } finally { setPart(null); }
  };

  if (done) return <p className="std-sub" role="status"><ICheck size={20} /> Paylaşım havuzunda. Sıraya Paylaşım Paneli’nin Videolar sekmesinden eklersiniz.</p>;
  return (
    <div className="vid-field">
      {!bilgi.degistir && <label className="vid-havuz-urun">
        <span>Videodaki ürün</span>
        <select value={urun} onChange={(e) => setUrun(e.target.value)} disabled={!urunler}>
          <option value="">{urunler ? 'Seçin' : 'Yükleniyor…'}</option>
          {urunler?.map((u) => <option key={u.id} value={u.id}>{displayTitle(u.title)}</option>)}
        </select>
      </label>}
      {part !== null ? <p className="std-sub" role="status">Havuza ekleniyor… %{part}</p> : (
        <button type="button" className="btn btn-primary btn-block" onClick={() => void ekle()} disabled={!urunler}><IPlus size={20} /> {bilgi.degistir ? 'Havuzdaki videoyu güncelle' : 'Paylaşım havuzuna ekle'}</button>
      )}
      {error && <p className="std-error" role="alert">{error}</p>}
    </div>
  );
}
