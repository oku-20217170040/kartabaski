'use client';

// Hazır taslaklar ve hikâyeler: seçilen kupayla çizilir, dokununca klip ve yazı olarak çizelgeye açılır.
import { useMemo, useRef, useState } from 'react';
import type { Plan, Ratio } from '@/lib/video/model';
import { TEMPLATES, TEMPLATE_GROUPS, TemplateGroup, inGroup } from '@/lib/video/sablonlar';
import { ILAHI_TEMPLATES } from '@/lib/video/ilahiler';
import { HIKAYELER, KIMLER, Kime, hikayeAra, hikayePlan, karisik } from '@/lib/video/hikayeler';
import { PlanSource, projectFromPlan } from '@/lib/video/kurgu/cevir';
import type { Project } from '@/lib/video/kurgu/proje';
import type { Pulse } from '@/lib/video/kurgu/sesler';
import type { Kit } from './uret';
import Resim from './Resim';

type Group = TemplateGroup | 'hikaye' | 'ilahi';
export interface Draft { id: string; label: string; plan: () => Plan; /** Hikâyenin seçilmiş şarkısı. */ sarki?: string }
const PAGE = 24;
export default function Sablonlar({ kit, source, pulse, ratio, version, busy, onPick }: { kit: Kit; source: PlanSource; pulse: Pulse; ratio: Ratio; version: number; busy: boolean; onPick: (d: Draft) => void }) {
  const [group, setGroup] = useState<Group>('hareketli'); const [kime, setKime] = useState<Kime | null>(null); const [count, setCount] = useState(PAGE);
  const list = useMemo<Draft[]>(() => {
    if (group === 'hikaye') return karisik(hikayeAra('', kime, null)).map((h) => ({ id: h.id, label: h.ad, plan: () => hikayePlan(h), sarki: h.sarki }));
    if (group === 'ilahi') return ILAHI_TEMPLATES.map((t) => ({ id: t.id, label: t.label, plan: () => t.plan }));
    return TEMPLATES.filter((t) => inGroup(t.id, group)).map((t) => ({ id: t.id, label: t.label, plan: () => t.plan }));
  }, [group, kime]);
  const made = useRef(new Map<string, Project>()); const key = `${source.slug}|${source.color}|${source.design?.id ?? ''}|${ratio}`;
  const projectOf = (d: Draft) => { const k = `${d.id}|${key}`; let p = made.current.get(k); if (!p) { p = projectFromPlan({ ...d.plan(), ratio }, null, source); made.current.set(k, p); } return p; };
  const [w, h] = ratio === '9:16' ? [117, 208] : ratio === '1:1' ? [132, 132] : ratio === '4:5' ? [120, 150] : [208, 117];
  return (
    <>
      <div className="std-sticky">
        <div className="std-chips kur-line" role="group" aria-label="Şablon türü">
          {([...Object.entries(TEMPLATE_GROUPS), ['hikaye', `Hikâyeler (${HIKAYELER.length})`], ['ilahi', 'İlahiler']] as [Group, string][]).map(([id, n]) => <button key={id} type="button" className="std-chip" aria-pressed={group === id} onClick={() => { setGroup(id); setCount(PAGE); }}>{n}</button>)}
        </div>
        {group === 'hikaye' && <div className="std-chips kur-line" role="group" aria-label="Kime?"><button type="button" className="std-chip" aria-pressed={!kime} onClick={() => setKime(null)}>Herkese</button>{(Object.entries(KIMLER) as [Kime, string][]).map(([id, n]) => <button key={id} type="button" className="std-chip" aria-pressed={kime === id} onClick={() => setKime(id)}>{n}</button>)}</div>}
      </div>
      <div className="kur-tiles">
        {list.slice(0, count).map((d) => (
          <button key={d.id} type="button" className="kur-tile" disabled={busy} onClick={() => onPick(d)}>
            <Resim width={w} height={h} version={`${key}-${version}`} draw={(c) => { const p = projectOf(d); kit.stage.warm(p, 1.6); kit.stage.render(c, p, Math.min(1.6, p.clips[0].len * 0.7), kit.frames, pulse); }} /><span>{d.label}</span>
          </button>
        ))}
      </div>
      {list.length > count && <button type="button" className="std-more" onClick={() => setCount((n) => n + PAGE)}>Daha fazla göster ({list.length - count})</button>}
    </>
  );
}
