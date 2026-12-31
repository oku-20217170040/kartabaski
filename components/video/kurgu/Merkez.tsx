'use client';
/* eslint-disable @next/next/no-img-element */

// Kurgu masasına giriş: sıfırdan, otomatik ya da şablonla başlanır; yarım kalan taslaklar burada durur.
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { IPlus, ITemplates, ITrash, IWand } from '@/components/tasarim/ikonlar';
import type { VideoMug } from '@/lib/actions-video';
import { emptyProject, lengthOf } from '@/lib/video/kurgu/proje';
import type { Project } from '@/lib/video/kurgu/proje';
import { Draft, deleteProject, listProjects, sweep } from './depo';
import Masa from './MasaLazy';
import type { MasaProps, PanelId } from './Masa';
import './kurgu.css';

interface Open { first: Project; start?: PanelId; phone?: string; order?: string }
export default function Merkez({ mugs, onSaved, lists, ask }: { mugs: VideoMug[]; onSaved?: () => void; lists?: MasaProps['lists']; /** Silmeden önce sorar. */ ask: (name: string) => Promise<boolean> }) {
  const [drafts, setDrafts] = useState<Draft[]>([]); const [open, setOpen] = useState<Open | null>(null);
  const load = useCallback(() => { listProjects().then(setDrafts, () => setDrafts([])); }, []);
  useEffect(() => { load(); void sweep().catch(() => undefined); }, [load]);
  const begin = (start?: PanelId) => setOpen({ first: emptyProject('9:16'), start });
  const remove = async (d: Draft) => { if (!(await ask(d.project.name || 'Adsız taslak'))) return; await deleteProject(d.project.id); load(); };
  const defaultSlug = (mugs.find((m) => m.model === 'latte') ?? mugs[0])?.slug;
  return (
    <section className="card adm-card-pad kur-hub" aria-label="Kurgu masası">
      <div className="kur-hub-go">
        {defaultSlug ? (
          <Link href={`/tasarla/${defaultSlug}?video=1&oto=1`}><IWand size={30} /> Otomatik kur</Link>
        ) : (
          <button type="button" onClick={() => begin('oto')}><IWand size={30} /> Otomatik kur</button>
        )}
        <button type="button" onClick={() => begin('sablon')}><ITemplates size={30} /> Şablondan başla</button>
        <button type="button" onClick={() => begin()}><IPlus size={30} /> Boş video</button>
      </div>
      {drafts.length > 0 && (
        <>
          <h2 className="adm-card-title">Taslaklar</h2>
          <ul className="kur-drafts">
            {drafts.map((d) => (
              <li key={d.project.id}>
                <button type="button" onClick={() => setOpen({ first: d.project })}>{d.thumb ? <img src={d.thumb} alt="" /> : <i />}<b>{d.project.name || 'Adsız taslak'}</b><small>{Math.round(lengthOf(d.project))} sn · {new Date(d.project.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</small></button>
                <button type="button" className="vid-remove" onClick={() => void remove(d)} aria-label={`${d.project.name || 'Adsız taslak'} taslağını sil`}><ITrash size={18} /></button>
              </li>
            ))}
          </ul>
          <p className="adm-card-sub">Taslaklar yalnız bu cihazda durur.</p>
        </>
      )}
      {open && <Masa {...open} mugs={mugs} lists={lists} onSaved={onSaved} onClose={() => { setOpen(null); load(); }} />}
    </section>
  );
}
