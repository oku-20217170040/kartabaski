'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import VideoStudyosu from '@/components/video/VideoLazy';
import { IconVideo } from '@/components/admin/icons';
import Mug3D from '@/components/mug3d/Mug3DLazy';
import type { Mug3DHandle } from '@/components/mug3d/Mug3D';
import { PROOF_BACKGROUND, PROOF_SCALE, addToProof, brandProof, proofFileName } from '@/lib/onizleme-gorseli';
import { MUG_MODELS, mugModelFor, mugPalette } from '@/lib/mug3d';
import { lineHref } from '@/lib/configurator-lines';
import { isGiftId } from '@/lib/hediyelik';
import { OrderLine, lineSides, orderImageUrl, orderPdfUrl } from '@/lib/siparis-types';
import type { SideId } from '@/lib/design-sides';
import { displayTitle } from '@/lib/format';
import PrintSide from './PrintSide';
import { useOrderDesign } from './useOrderDesign';

interface Props {
  token: string;
  code: string;
  index: number;
  item: OrderLine;
  /** Hazırlanan videoyu göndermek için müşterinin telefonu. */
  phone?: string;
}

/** Hazır hediyelik kalemi: basılacak bir şey yok, pakete konur. */
export default function PrintCard(props: Props) {
  const { item } = props;
  if (!isGiftId(item.productId)) return <MugPrintCard {...props} />;
  return (
    <article className="card adm-card-pad">
      <h2 className="adm-card-title">{item.qty} × {item.title}</h2>
      <p className="adm-card-sub">Hazır hediyelik: baskı yok, aynı pakete koyun.{item.note ? ` Not: ${item.note}` : ''}</p>
    </article>
  );
}

/** Bir sipariş kaleminin atölyede bakılacak kartı: ne, kaç adet, hangi renk, her yüze ne basılacak. */
function MugPrintCard({ token, code, index, item, phone }: Props) {
  const sides = lineSides(item);
  const [video, setVideo] = useState(false);
  const design = useOrderDesign(token, item, video);
  const [front, back] = design.sides;
  const [show3d, setShow3d] = useState(false);
  const [view, setView] = useState<SideId>('front');
  const found = mugModelFor(item.title);
  const model = found ?? MUG_MODELS.luks;
  const colors = useMemo(() => mugPalette(model, item.color), [model, item.color]);
  const handle = useRef<Mug3DHandle>(null);
  const [making, setMaking] = useState(false);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [shotError, setShotError] = useState('');
  const [added, setAdded] = useState(false);
  const twoSided = Boolean(item.back);
  const ready = !front.loading && !(twoSided && back.loading);

  // 3D kupa açılıp baskı çizilince görüntü alınır (isteğe bağlı; elle hazırlanan önizlemenin yerine geçmez).
  useEffect(() => {
    if (!making || !ready) return;
    let alive = true;
    let tries = 0;
    const attempt = async () => {
      if (!alive) return;
      const raw = await handle.current?.snapshot(PROOF_BACKGROUND, twoSided, PROOF_SCALE);
      if (!alive) return;
      if (!raw) {
        if (++tries < 40) { window.setTimeout(attempt, 250); return; }
        setShotError('Görsel oluşturulamadı. Sayfayı yenileyip tekrar deneyin.');
        setMaking(false);
        return;
      }
      const blob = await brandProof(raw).catch(() => raw);
      if (!alive) return;
      setShot((old) => { if (old) URL.revokeObjectURL(old.url); return { blob, url: URL.createObjectURL(blob) }; });
      setAdded(false);
      setMaking(false);
    };
    // Yazı tipi ve görseller kupaya işlensin diye kısa bekleme.
    const timer = window.setTimeout(attempt, 700);
    return () => { alive = false; window.clearTimeout(timer); };
  }, [making, ready, twoSided]);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  const makeProof = () => { setShotError(''); setShow3d(true); setMaking(true); };
  const fileName = proofFileName(code, index);

  return (
    <article className="card sip-card prn" aria-labelledby={`prn-${index}`}>
      <header className="prn-head">
        <div>
          <h2 id={`prn-${index}`} className="sip-h2">
            <Link href={lineHref(item.slug)}>{displayTitle(item.title)}</Link>
          </h2>
          <p className="prn-chips">
            {item.color && (
              <span className="prn-chip">
                {found && <i style={{ background: colors.handle !== colors.body ? colors.handle : colors.saucer !== colors.body ? colors.saucer : colors.band !== colors.body ? colors.band : colors.body }} aria-hidden="true" />}
                {item.color}
              </span>
            )}
            <span className={`prn-chip${item.back ? ' is-strong' : ''}`}>{item.back ? 'İki yüze baskı' : 'Tek yüz'}</span>
            {item.needsDesign && <span className="prn-chip is-warn">Tasarımı siz hazırlayacaksınız</span>}
            {(item.pdfs?.length ?? 0) > 0 && <span className="prn-chip is-strong">PDF baskı dosyası</span>}
            {item.enhance && <span className="prn-chip">Fotoğraf kalitesi artırıldı</span>}
          </p>
        </div>
        <p className="prn-qty"><b>{item.qty}</b><span>adet</span></p>
      </header>

      {found && (
        <div className="prn-video">
          <button type="button" className="btn btn-primary" onClick={() => { if (design.canRetry) design.retry(); setVideo(true); }} disabled={video && (!design.error || !design.canRetry)}>
            <IconVideo size={20} /> {video && !design.error ? (design.has || design.loading ? 'Tasarım hazırlanıyor…' : 'Görsel bekleniyor') : video && design.canRetry ? 'Yeniden dene' : 'Bu tasarımdan video yap'}
          </button>
          <small>{design.fromPdf ? 'Müşterinin PDF’i kupaya giydirilir.' : 'Müzikli video: müşteriye WhatsApp’tan gönderin ya da izniyle paylaşın.'}</small>
          {design.error && <p className="prn-note" role="alert">{design.error}</p>}
          {video && !design.has && !design.loading && (
            <label className="btn btn-secondary">
              Tasarımın görselini seç
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void design.pick(e.target.files); e.target.value = ''; }} />
            </label>
          )}
        </div>
      )}

      {item.note && <p className="prn-note"><b>Müşteri notu:</b> {item.note}</p>}

      {(item.pdfs?.length ?? 0) > 0 && (
        <div className="prn-pdfs">
          <p className="prn-note"><b>Müşterinin baskı dosyası:</b> baskıyı bu PDF&apos;e göre hazırlayın.</p>
          {item.pdfs.map((id, i) => (
            <a key={id} className="btn btn-primary btn-sm" href={orderPdfUrl(token, id)}>PDF {i + 1}&apos;i indir</a>
          ))}
        </div>
      )}

      {item.preview && (
        <a className="prn-preview" href={orderImageUrl(token, item.preview, 900)} target="_blank" rel="noopener noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={orderImageUrl(token, item.preview, 900)} alt="Müşterinin gördüğü önizleme, büyütmek için dokunun" />
          <span>Müşterinin gördüğü önizleme</span>
        </a>
      )}

      {found && (front.hasContent || back.hasContent) && (
        show3d ? (
          <div className="prn-3d">
            <Mug3D
              model={found}
              colors={colors}
              label={displayTitle(item.title)}
              handle={handle}
              {...front.content}
              back={item.back ? back.content : undefined}
              view={view}
              onView={setView}
              onUnsupported={() => setShow3d(false)}
            />
          </div>
        ) : (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShow3d(true)}>Kupada 3D göster</button>
        )
      )}

      {found && (front.hasContent || back.hasContent) && (
        <div className="prn-proof">
          <button type="button" className="btn btn-secondary btn-sm" onClick={makeProof} disabled={making}>
            {making ? 'Oluşturuluyor…' : shot ? 'Önizlemeyi yeniden oluştur' : 'Önizleme görseli oluştur'}
          </button>
          {!shot && !making && <small>İsteğe bağlı: müşterinin tasarımını kupada gösteren hazır görsel. Elle hazırladığınız görseli de gönderebilirsiniz.</small>}
          {shotError && <p className="prn-note" role="alert">{shotError}</p>}
          {shot && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot.url} alt="Oluşturulan önizleme görseli" />
              <div className="prn-proof-actions">
                <a className="btn btn-secondary btn-sm" href={shot.url} download={fileName}>İndir</a>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={added}
                  onClick={() => { addToProof(new File([shot.blob], fileName, { type: 'image/jpeg' })); setAdded(true); }}
                >
                  {added ? 'Onaya eklendi' : 'Onaya ekle'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {video && found && design.has && !design.loading && (
        <VideoStudyosu mod="yonetici" auto title={displayTitle(item.title)} phone={phone} order={token} onClose={() => setVideo(false)} source={{ model: found, color: item.color, front: design.front, back: design.back }} />
      )}

      {sides.map((side, i) => (
        <PrintSide key={side.label || 'tek'} token={token} code={code} index={index} title={item.title} side={side} data={i ? back : front} model={model} />
      ))}
    </article>
  );
}
