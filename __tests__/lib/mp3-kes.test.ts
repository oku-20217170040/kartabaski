import { cutMp3 } from '@/lib/video/mp3-kes';
import { ILAHILER, ILAHI_TRACKS, ilahiPart, ilahiPlan } from '@/lib/video/ilahiler';
import { TRACKS } from '@/lib/video/muzikler';

/** 128 kbps, 44,1 kHz çerçeve: 417 bayt, 26,12 ms. Beşinci bayt sıra numarasıdır. */
const FRAME = 1152 / 44100;
const mp3 = (count: number, tag = 0) => {
  const out = new Uint8Array(tag + count * 417);
  if (tag) out.set([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, (tag - 10) >> 7, (tag - 10) & 127]);
  for (let i = 0; i < count; i += 1) out.set([0xff, 0xfb, 0x90, 0, i % 251], tag + i * 417);
  return out;
};

describe('MP3 bölümü', () => {
  it('istenen süreyi çerçeve sınırından keser', () => {
    const r = cutMp3(mp3(2000), 10, 5)!;
    expect(r.start).toBeLessThanOrEqual(10);
    expect(r.start).toBeGreaterThan(9.8);
    expect(r.start + (r.bytes.length / 417) * FRAME).toBeGreaterThanOrEqual(15);
    expect(Array.from(r.bytes.slice(0, 2))).toEqual([0xff, 0xfb]);
    expect(r.bytes[4]).toBe(Math.round(r.start / FRAME) % 251);
  });
  it('baştaki etiketi ve kapak resmini atlar', () => {
    const r = cutMp3(mp3(200, 900), 0, 1)!;
    expect(r.start).toBe(0);
    expect(Array.from(r.bytes.slice(0, 2))).toEqual([0xff, 0xfb]);
  });
  it('dosyadan uzun istek eldekini verir, bozuk dosya null döner', () => {
    expect(cutMp3(mp3(100), 1, 60)!.bytes.length).toBeLessThanOrEqual(41700);
    expect(cutMp3(mp3(100), 60, 5)).toBeNull();
    expect(cutMp3(new Uint8Array(5000), 0, 5)).toBeNull();
  });
  it('akışta her ilahinin yalnız çalan bölümü istenir', () => {
    ILAHI_TRACKS.forEach((t, i) => {
      const plan = ilahiPlan(ILAHILER[i]); const q = new URL(ilahiPart(t, plan)!, 'http://x').searchParams;
      expect(Number(q.get('bas')) + plan.seconds).toBeLessThanOrEqual(t.sure + 0.01);
      expect(Number(q.get('sure'))).toBeGreaterThan(plan.seconds);
      expect(Number(q.get('sure'))).toBeLessThanOrEqual(61);
    });
    expect(ilahiPart(TRACKS[0], ilahiPlan(ILAHILER[0]))).toBeNull();
  });
});
