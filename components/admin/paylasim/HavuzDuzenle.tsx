'use client';

// Havuzdaki videoyu yeniden açar: şablonlu video stüdyoda, kurgu masası videosu taslağıyla masada.
import { useEffect, useState } from 'react';
import Masa from '@/components/video/kurgu/Masa';
import { listProjects } from '@/components/video/kurgu/depo';
import VideoStudyosu from '@/components/video/VideoStudyosu';
import { getVideoPageAction, type VideoMug } from '@/lib/actions-video';
import { useToast } from '@/components/admin/Toast';
import type { PanelData } from '@/lib/actions-paylasim';
import type { HavuzVideo } from '@/lib/paylasim/havuz';
import type { Project } from '@/lib/video/kurgu/proje';
import type { MugSource } from '@/components/video/motor';
import { sablonKupasi } from './video-uret';

type Acik = { tur: 'studyo'; source: MugSource; title: string } | { tur: 'masa'; first: Project; mugs: VideoMug[] };

export default function HavuzDuzenle({ data, video, kapat, kaydedildi }: { data: PanelData; video: HavuzVideo; kapat: () => void; kaydedildi: () => void }) {
  const toast = useToast();
  const [acik, setAcik] = useState<Acik | null>(null);
  useEffect(() => {
    let iptal = false;
    const ac = async () => {
      const tarif = video.tarif;
      if (!tarif) throw new Error('Bu video düzenlenemez.');
      if (tarif.tur === 'kurgu') {
        const taslak = (await listProjects()).find((d) => d.project.id === tarif.projeId);
        if (!taslak) throw new Error('Bu videonun taslağı üretildiği cihazda duruyor; orada açın.');
        const { mugs } = await getVideoPageAction();
        return { tur: 'masa', first: taslak.project, mugs } as const;
      }
      const urun = data.urunler.find((u) => u.id === video.productId);
      if (!urun) throw new Error('Videodaki ürün artık yok.');
      const { source } = await sablonKupasi({ title: urun.title, color: video.color || (urun.colors[0] ?? ''), colors: urun.colors, sablonId: tarif.sablonId }, tarif.isim, tarif.tek);
      return { tur: 'studyo', source, title: urun.title } as const;
    };
    ac().then((a) => { if (!iptal) setAcik(a); }, (e) => { if (!iptal) { toast.error(e instanceof Error ? e.message : 'Video açılamadı.'); kapat(); } });
    return () => { iptal = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!acik) return <p className="pl-not" role="status">Video açılıyor…</p>;
  if (acik.tur === 'masa') {
    return (
      <Masa first={acik.first} mugs={acik.mugs} order={video.order} onClose={kapat}
        havuz={{ urun: video.productId, color: video.color, sablonId: video.sablonId, hook: video.hook, degistir: video.id, onDone: kaydedildi }} />
    );
  }
  const tarif = video.tarif as Extract<NonNullable<HavuzVideo['tarif']>, { tur: 'sablon' }>;
  return (
    <VideoStudyosu
      mod="yonetici" title={acik.title} source={acik.source} initial={tarif.plan} onClose={kapat}
      havuz={{ urun: video.productId, color: video.color, sablonId: tarif.sablonId, isim: tarif.isim, tek: tarif.tek, degistir: video.id, onDone: kaydedildi }}
    />
  );
}
