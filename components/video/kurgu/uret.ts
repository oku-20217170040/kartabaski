// Projeyi video dosyasına çevirir; toplu yapımda sırayla çağrılır.
import type { Project } from '@/lib/video/kurgu/proje';
import { lengthOf } from '@/lib/video/kurgu/proje';
import { pulseOf } from '@/lib/video/kurgu/sesler';
import { QUALITIES, Quality, RecordError, Recording, bitrateFor, produce } from '../kayit';
import { Stage, frameSize } from './cizim';
import { Sounds, mixProject } from './karisim';
import { createFrames, createReader } from './kaynak';

export interface Kit { stage: Stage; frames: ReturnType<typeof createFrames>; sounds: Sounds }
interface Options { quality: Quality; signal: AbortSignal; onProgress: (part: number) => void }

export async function makeVideo(p: Project, kit: Kit, o: Options): Promise<Recording & { failed: string[] }> {
  const { stage, frames, sounds } = kit;
  const [{ audio, failed }] = await Promise.all([mixProject(p, sounds), frames.preload(p)]);
  const pulse = pulseOf(p, sounds.rhythmOf);
  const run = async (quality: Quality, live: boolean) => {
    const { width, height } = frameSize(p, QUALITIES[quality].side); const reader = createReader(frames);
    try {
      return await produce({
        width, height, seconds: lengthOf(p), bitrate: bitrateFor(width, height), audio, signal: o.signal, onProgress: o.onProgress, live,
        draw: async (canvas, t, exact) => {
          if (!exact) { frames.sync(p, t, true); stage.warm(p, t); stage.render(canvas, p, t, frames, pulse); return; }
          await Promise.all([stage.settle(p, t), reader.at(p, t)]);
          stage.exact(true); stage.render(canvas, p, t, reader, pulse);
        },
      });
    } finally { stage.exact(false); frames.pause(); await reader.dispose(); }
  };
  let r: Recording;
  try { r = await run(o.quality, false); } catch (e) {
    // Bazı telefonların kodlayıcısı yüksek kaliteyi kaldırmaz.
    if (o.signal.aborted || e instanceof RecordError) throw e;
    console.error('[kurgu]', e);
    try { if (o.quality === 'hizli') throw e; r = await run('hizli', false); } catch (again) {
      if (o.signal.aborted || again instanceof RecordError) throw again;
      r = await run('hizli', true);
    }
  }
  return { ...r, failed };
}

/** Kapağın indirilecek hâli. */
export async function makeCover(p: Project, { stage, frames, sounds }: Kit): Promise<Blob> {
  const { width, height } = frameSize(p, QUALITIES.yuksek.side); const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const reader = createReader(frames); const t = p.cover?.t ?? 0;
  try {
    await Promise.all([frames.preload(p), stage.settle(p, t), reader.at(p, t)]);
    stage.exact(true); stage.cover(canvas, p, reader, pulseOf(p, sounds.rhythmOf));
    return await new Promise((ok, no) => { canvas.toBlob((b) => (b ? ok(b) : no(new Error('Kapak hazırlanamadı.'))), 'image/jpeg', 0.92); });
  } finally { stage.exact(false); await reader.dispose(); }
}
