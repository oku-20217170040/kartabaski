'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { havuzKaydetAction, havuzPlanAction, havuzSilAction, siraAction } from '@/lib/actions-paylasim';
import { videoPosterUrl, videoUrl } from '@/lib/social-video-utils';
import { IconCheck, IconPlus, IconTrash, IconVideo } from '@/components/admin/icons';
import { IClose, IDown, IPlay } from '@/components/tasarim/ikonlar';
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
const SETTLE_MS = 100;

function Kutu({ data, busy, run, v, duzenle, onOpenFeed }: PanelProps & { v: HavuzVideo; duzenle: () => void; onOpenFeed: () => void }) {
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
      <button type="button" className="pl-video-kapak" aria-label="Akışta izle ve incele" onClick={onOpenFeed}>
        <img src={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 400)} alt="" loading="lazy" />
        <span className="pl-video-oynat" aria-hidden="true"><IPlay size={26} /></span>
        <i>{Math.round(v.video.duration)} sn</i>
      </button>
      <strong>{v.hook || (urun && displayTitle(urun.title))}</strong>
      <span>{urun ? displayTitle(urun.title) : 'Ürün'}{v.color ? ` · ${v.color}` : ''}{urun && !urun.inStock ? ' · stokta yok' : ''}</span>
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

/** Tam ekran dikey kaydırmalı video inceleme akışı: tek dokunuşla Onayla, Reddet veya Geç. */
function HavuzAkis({ data, busy, run, videolar, startId, onClose }: PanelProps & { videolar: HavuzVideo[]; startId: string | null; onClose: () => void }) {
  const [onlyPending, setOnlyPending] = useState(false);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const list = useMemo(() => {
    if (!onlyPending) return videolar;
    return videolar.filter((v) => !data.items.some((i) => i.key === `v|${v.id}` && i.status !== 'iptal'));
  }, [videolar, onlyPending, data.items]);

  const initialIdx = useMemo(() => {
    if (!startId) return 0;
    const idx = list.findIndex((v) => v.id === startId);
    return idx >= 0 ? idx : 0;
    // Yalnız ilk açılışta başlangıç indeksini hesapla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [at, setAt] = useState(initialIdx);
  const safeAt = Math.min(at, Math.max(0, list.length - 1));
  const scroller = useRef<HTMLDivElement>(null);
  const activeVideo = useRef<HTMLVideoElement>(null);
  const timer = useRef(0);

  useEffect(() => {
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; window.clearTimeout(timer.current); };
  }, []);

  useEffect(() => {
    if (initialIdx > 0 && scroller.current) {
      scroller.current.children[initialIdx]?.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
  }, [initialIdx]);

  const cur = list[safeAt] ?? null;

  useEffect(() => {
    setPaused(false);
    const el = activeVideo.current;
    if (!el) return;
    el.currentTime = 0;
    const playPromise = el.play();
    if (playPromise) {
      playPromise.catch(() => {
        el.muted = true;
        setMuted(true);
        void el.play().catch(() => undefined);
      });
    }
  }, [cur?.id]);

  const go = (n: number) => {
    const next = Math.max(0, Math.min(list.length - 1, n));
    setAt(next);
    scroller.current?.children[next]?.scrollIntoView({
      block: 'start',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(safeAt + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(safeAt - 1); }
      else if (e.key === ' ') {
        e.preventDefault();
        const el = activeVideo.current;
        if (!el) return;
        if (el.paused) { void el.play(); setPaused(false); } else { el.pause(); setPaused(true); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const settle = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = scroller.current;
      const first = el?.firstElementChild;
      if (el && first) {
        const h = first.getBoundingClientRect().height;
        if (h > 0) setAt(Math.max(0, Math.min(list.length - 1, Math.round(el.scrollTop / h))));
      }
    }, SETTLE_MS);
  };

  const item = cur ? data.items.find((i) => i.key === `v|${cur.id}` && i.status !== 'iptal') : null;
  const urun = cur ? data.urunler.find((u) => u.id === cur.productId) : null;
  const canApprove = Boolean(cur && !item && urun?.inStock && !busy);

  const onApprove = async () => {
    if (!cur || !canApprove) return;
    await run(() => siraAction(cur.id), 'Onaylandı ve sıraya eklendi');
    if (safeAt < list.length - 1) go(safeAt + 1);
  };

  const onReject = async () => {
    if (!cur || busy) return;
    await run(() => havuzSilAction(cur.id), 'Reddedildi ve havuzdan silindi');
  };

  return (
    <div className="pl-akis" role="dialog" aria-modal="true" aria-label="Video havuzu inceleme akışı">
      <header className="pl-akis-ust">
        <button type="button" className="pl-akis-btn" onClick={onClose} aria-label="Kapat"><IClose /></button>
        <span className="pl-akis-sayac">{list.length ? `${safeAt + 1} / ${list.length}` : '0 / 0'}</span>
        <div className="pl-akis-filtre" role="group" aria-label="Görünüm">
          <button type="button" aria-pressed={!onlyPending} onClick={() => { setOnlyPending(false); setAt(0); if (scroller.current) scroller.current.scrollTop = 0; }}>Tümü</button>
          <button type="button" aria-pressed={onlyPending} onClick={() => { setOnlyPending(true); setAt(0); if (scroller.current) scroller.current.scrollTop = 0; }}>Bekleyen</button>
        </div>
        <button type="button" className="pl-akis-ses" onClick={() => {
          const next = !muted;
          setMuted(next);
          if (activeVideo.current) activeVideo.current.muted = next;
        }}>{muted ? 'Sesi aç' : 'Sessiz'}</button>
      </header>

      <div ref={scroller} className="pl-akis-liste" onScroll={settle}>
        {!list.length ? (
          <div className="pl-akis-bos">
            <p>{onlyPending ? 'Onay bekleyen video kalmadı.' : 'Havuzda video kalmadı.'}</p>
            <button type="button" className="btn btn-primary" onClick={onClose}>Listeye dön</button>
          </div>
        ) : list.map((v, i) => {
          const active = i === safeAt;
          return (
            <section key={v.id} className="pl-akis-kare" aria-hidden={!active}>
              {active ? (
                <div className="pl-akis-cerceve" onClick={() => {
                  const el = activeVideo.current;
                  if (!el) return;
                  if (el.paused) { void el.play(); setPaused(false); } else { el.pause(); setPaused(true); }
                }}>
                  <video
                    ref={activeVideo}
                    src={videoUrl(v.video.publicId)}
                    poster={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 540)}
                    playsInline
                    loop
                    muted={muted}
                  />
                  {paused && <span className="pl-akis-durdu" aria-hidden="true"><IPlay size={34} /></span>}
                </div>
              ) : (
                <div className="pl-akis-cerceve">
                  <img src={videoPosterUrl(v.video.publicId, v.video.coverAt ?? 0, 540)} alt="" loading="lazy" />
                </div>
              )}
            </section>
          );
        })}
      </div>

      {cur && (
        <footer className="pl-akis-alt">
          <div className="pl-akis-bilgi">
            <div className="pl-akis-metin">
              <strong>{cur.hook || urun?.title || 'Video'}</strong>
              <small>
                {urun?.title ?? 'Ürün'}{cur.color ? ` · ${cur.color}` : ''}
                {item ? ` · Sırada: ${gunAdi(item.at)} ${saat(item.at)}` : urun && !urun.inStock ? ' · Stokta yok' : ' · Onay bekliyor'}
              </small>
            </div>
            <div className="pl-akis-oklar">
              <button type="button" className="pl-akis-btn is-up" disabled={safeAt <= 0} onClick={() => go(safeAt - 1)} aria-label="Önceki video"><IDown /></button>
              <button type="button" className="pl-akis-btn" disabled={safeAt >= list.length - 1} onClick={() => go(safeAt + 1)} aria-label="Sonraki video"><IDown /></button>
            </div>
          </div>
          <div className="pl-akis-eylem">
            <button type="button" className="btn pl-akis-red" disabled={busy} onClick={() => void onReject()}>
              <IconTrash size={17} /> Reddet
            </button>
            <button type="button" className="btn pl-akis-onay" disabled={!canApprove} onClick={() => void onApprove()}>
              <IconCheck size={17} /> {item ? 'Sırada' : 'Onayla'}
            </button>
            <button type="button" className="btn pl-akis-gec" disabled={safeAt >= list.length - 1} onClick={() => go(safeAt + 1)}>
              Geç
            </button>
          </div>
        </footer>
      )}
    </div>
  );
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
  const [feedStart, setFeedStart] = useState<string | null | false>(false);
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
  const bekleyenSayi = videolar.filter((v) => !data.items.some((i) => i.key === `v|${v.id}` && i.status !== 'iptal')).length;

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
        {videolar.length > 0 && (
          <button type="button" className="btn btn-secondary adm-btn-icon-label" onClick={() => setFeedStart(null)}>
            <IconVideo size={16} /> Akışla incele ({bekleyenSayi > 0 ? `${bekleyenSayi} bekliyor` : videolar.length})
          </button>
        )}
      </div>
      <p className="pl-not" role="status">
        {durum ? `${durum}. Bitene kadar bu sekmeyi açık tutun.` : `Hiçbir şey seçmeden de üretebilirsiniz. Şu an: ${ozet(istek, data, tumParcalar.find((t) => t.id === istek.muzik)?.ad ?? '')}.`}
      </p>
      {hata && <p className="pl-hata" role="alert">{hata}</p>}
      {telifli > 0 && <p className="pl-telif" role="status">{telifli} videonun müziği telifli olabilir: platform videoyu susturabilir ya da kaldırabilir. Havuzda “telifli” etiketiyle görünür.</p>}
      {acik && <HavuzIstek data={data} istek={istek} degis={degis} dosya={dosya} dosyaSec={setDosya} kendi={kendi} />}
      {videolar.length ? (
        <div className="pl-videolar">{videolar.map((v) => <Kutu key={v.id} {...props} v={v} duzenle={() => setDuzenlenen(v)} onOpenFeed={() => setFeedStart(v.id)} />)}</div>
      ) : <p className="pl-bos">Havuz boş.</p>}
      {duzenlenen && <HavuzDuzenle data={data} video={duzenlenen} kapat={() => setDuzenlenen(null)} kaydedildi={() => { setDuzenlenen(null); void run(async () => ({}), 'Havuzdaki video güncellendi'); }} />}
      {feedStart !== false && (
        <HavuzAkis {...props} videolar={videolar} startId={feedStart} onClose={() => setFeedStart(false)} />
      )}
    </div>
  );
}
