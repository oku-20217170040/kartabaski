import katalog from '@/lib/tasarim/yazi-tipleri.json';
import { TEMPLATES } from '@/lib/video/sablonlar';
import { TRACKS } from '@/lib/video/muzikler';
import { steadyRhythm } from '@/lib/video/ritim';
import { mp3Seconds } from '@/lib/video/mp3-kes';
import { EFFECT_IDS, FILTERS, JOIN_IDS, TEXT_PRESETS, TEXT_STYLES } from '@/lib/video/kurgu/katalog';
import { projectFromPlan } from '@/lib/video/kurgu/cevir';
import { findSongs, songList, songOrder } from '@/lib/video/kurgu/muzik';
import { AUTO_STYLES, AutoInput, AutoStyle, Memory, autoProject, cutTimes, fresh, lightFor } from '@/lib/video/kurgu/oto-kurgu';
import { pulseOf } from '@/lib/video/kurgu/sesler';
import {
  Project, emptyProject, fitToBeats, followMusic, insertClips, isProject, lengthOf, makeClip, makeSound, makeText, mediaOf, moveClip,
  removeItem, rowsOf, setSpeed, snap, splitAt, startsOf, trimClip, trimItem,
} from '@/lib/video/kurgu/proje';

const seeded = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const film = (len: number, total = 20) => makeClip({ kind: 'video', media: `m${len}`, len, total });
const sample = (): Project => ({
  ...emptyProject(), clips: [film(3), film(4), film(5)],
  layers: [makeText('bir', 0.5, 2), makeText('iki', 3.5, 2), makeText('üç', 8, 2)],
  sounds: [makeSound({ track: 'x', name: 'Müzik', at: 0, len: 12, total: 60 })],
});

describe('kurgu masası: zaman çizelgesi', () => {
  test('klip araya girince sonraki yazılar kayar, müzik yerinde kalır', () => {
    const p = insertClips(sample(), [film(2)], 1);
    expect(startsOf(p.clips)).toEqual([0, 3, 5, 9]);
    expect(p.layers.map((l) => l.at)).toEqual([0.5, 5.5, 10]);
    expect(p.sounds[0].at).toBe(0);
  });
  test('bölmek süreyi ve kaynağı değiştirmez', () => {
    const p = splitAt(sample(), 4, null);
    expect(p.clips.map((c) => c.len)).toEqual([3, 1, 3, 5]);
    expect(p.clips[2].in).toBe(1);
    expect(lengthOf(p)).toBe(12);
    expect(new Set(p.clips.map((c) => c.id)).size).toBe(4);
    expect(splitAt(sample(), 3, null).clips).toHaveLength(3);
  });
  test('hızlı klibin bölünen parçası kaynakta doğru yerden başlar', () => {
    const base = sample(); const p = setSpeed(base, base.clips[0].id, 2);
    expect(p.clips[0].len).toBe(1.5);
    expect(splitAt(p, 1, null).clips[1].in).toBe(2);
  });
  test('kırpma kaynaktan taşmaz', () => {
    const p = { ...emptyProject(), clips: [film(3, 5)] }; const { id } = p.clips[0];
    expect(trimClip(p, id, 'sag', 10).clips[0].len).toBe(5);
    expect(trimClip(p, id, 'sol', -2).clips[0].in).toBe(0);
    expect(trimClip(p, id, 'sol', 1).clips[0]).toMatchObject({ in: 1, len: 2 });
    expect(trimClip(p, id, 'sag', -50).clips[0].len).toBeGreaterThan(0);
  });
  test('klip taşınınca üstündeki yazı da taşınır', () => {
    const base = sample(); const p = moveClip(base, base.clips[0].id, 2);
    expect(p.clips.map((c) => c.len)).toEqual([4, 5, 3]);
    expect(p.layers.map((l) => l.at)).toEqual([9.5, 0.5, 5]);
  });
  test('silinen klibin yazısı da gider, sonrakiler geri kayar', () => {
    const base = sample(); const p = removeItem(base, base.clips[0].id);
    expect(p.layers.map((l) => [l.text?.text, l.at])).toEqual([['iki', 0.5], ['üç', 5]]);
  });
  test('sona kadar çalan müzik videoyla uzar, kısalır; elle kısaltılan olduğu gibi kalır', () => {
    const base = sample(); const longer = insertClips(base, [film(6)]);
    expect(followMusic(base, longer).sounds[0].len).toBe(18);
    expect(followMusic(base, removeItem(base, base.clips[2].id)).sounds[0].len).toBe(7);
    const cut = trimItem(base, base.sounds[0].id, 'sag', -4);
    expect(followMusic(cut, insertClips(cut, [film(6)])).sounds[0].len).toBe(8);
  });
  test('müziğe uydurunca kesimler vuruşa oturur', () => {
    const beats = Array.from({ length: 40 }, (_, i) => i * 0.47); const p = fitToBeats(sample(), beats, beats.filter((_, i) => i % 4 === 0));
    startsOf(p.clips).slice(1).forEach((t) => expect(Math.min(...beats.map((b) => Math.abs(b - t)))).toBeLessThan(0.01));
  });
  test('klip kısalınca onunla biten yazı da kısalır', () => {
    const base = { ...sample(), layers: [makeText('bir', 0.05, 2.95), makeText('iki', 3.05, 3.9)] };
    const p = trimClip(base, base.clips[0].id, 'sag', -1);
    expect(p.layers.map((l) => [l.at, l.len])).toEqual([[0.05, 1.95], [2.05, 3.9]]);
  });
  test('üst üste binen öğeler ayrı satırda, tutunma en yakın noktaya', () => {
    expect(rowsOf([{ at: 0, len: 2 }, { at: 2, len: 1 }, { at: 1, len: 2 }]).map((r) => r.length)).toEqual([2, 1]);
    expect(snap(2.05, [0, 2, 4], 0.1)).toBe(2);
    expect(snap(2.5, [0, 2, 4], 0.1)).toBeNull();
  });
  test('taslak kaydı ve kullandığı dosyalar okunur', () => {
    const p = sample();
    expect(isProject(JSON.parse(JSON.stringify(p)))).toBe(true);
    expect(isProject({ v: 1 })).toBe(false);
    expect(mediaOf(p)).toEqual(['m3', 'm4', 'm5']);
  });
});

describe('kurgu masası: otomatik kurma', () => {
  const beats = Array.from({ length: 80 }, (_, i) => i * 0.5); const bars = beats.filter((_, i) => i % 4 === 0);
  const input = (over: Partial<AutoInput> = {}): AutoInput => ({
    media: [], mug: { slug: 'latte', title: 'Latte Fincanı', colors: ['Mavi', 'Kırmızı', 'Yeşil'] },
    music: { id: 'a', name: 'A', total: 75, start: 0, beats, bars, calm: false }, style: 'karisik', seconds: 15, ratio: '9:16', ...over,
  } as AutoInput);
  const face = (p: Project) => JSON.stringify([p.clips.map((c) => [c.mug?.plan.scenes[0].move, c.join.kind, c.look.filter]), p.layers.map((l) => l.text?.text)]);

  test('arka arkaya basınca her video başkadır', () => {
    const memory: Memory = {}; const random = seeded(7);
    const made = Array.from({ length: 30 }, () => autoProject(input(), memory, random));
    expect(new Set(made.map(face)).size).toBe(30);
    made.slice(1).forEach((p, i) => expect(p.layers[0].text?.text).not.toBe(made[i].layers[0].text?.text));
  });
  test.each((Object.keys(AUTO_STYLES) as AutoStyle[]).flatMap((s) => [10, 15, 45].map((n) => [s, n] as const)))('%s tarzı %i saniyede tutarlı kurulur', (style, seconds) => {
    const p = autoProject(input({ style, seconds }), {}, seeded(seconds + style.length));
    expect(lengthOf(p)).toBeCloseTo(seconds, 1);
    p.clips.forEach((c) => { expect(c.len).toBeGreaterThan(0.4); expect(JOIN_IDS).toContain(c.join.kind); expect(EFFECT_IDS).toContain(c.look.effect); expect(FILTERS[c.look.filter]).toBeDefined(); });
    p.layers.forEach((l) => { expect(l.at + l.len).toBeLessThanOrEqual(lengthOf(p) + 0.01); expect(TEXT_STYLES[l.text!.style]).toBeDefined(); });
    [...p.layers].sort((a, b) => a.at - b.at).slice(1).forEach((l, i) => expect(l.at).toBeGreaterThanOrEqual(p.layers[i].at + p.layers[i].len - 0.01));
  });
  test('ilahide sarsıntı, dans ve melodili imza olmaz', () => {
    for (let n = 1; n < 12; n += 1) {
      const p = autoProject(input({ music: { ...input().music!, calm: true } }), {}, seeded(n));
      expect(p.clips.some((c) => c.kind === 'imza')).toBe(false);
      p.clips.forEach((c) => expect(['yok']).toContain(c.look.effect));
    }
  });
  test('ürün fotoğrafı kupalı videoda bir kez ve bütün görünür, üstündeki yazı zeminlidir', () => {
    for (let n = 1; n < 20; n += 1) {
      const p = autoProject(input({ seconds: 30, media: [{ id: 'f', kind: 'foto', name: 'F', total: 3, whole: true }] }), {}, seeded(n));
      const shown = p.clips.filter((c) => c.media === 'f');
      expect(shown).toHaveLength(1);
      expect(shown[0].fit).toBe('sigdir');
      const at = startsOf(p.clips)[p.clips.indexOf(shown[0])];
      p.layers.filter((l) => l.at >= at - 0.01 && l.at < at + shown[0].len - 0.01).forEach((l) => expect(Boolean(TEXT_STYLES[l.text!.style].box) || TEXT_STYLES[l.text!.style].stroke === '#121214').toBe(true));
    }
  });
  test('kupa ve müzik olmadan yalnız görsellerle de kurulur', () => {
    const p = autoProject(input({ mug: null, music: null, media: [{ id: 'v', kind: 'video', name: 'V', total: 6 }, { id: 'f', kind: 'foto', name: 'F', total: 3 }] }), {}, seeded(3));
    p.clips.filter((c) => c.kind === 'video').forEach((c) => expect(c.in + c.len * c.speed).toBeLessThanOrEqual(c.total + 0.01));
    expect(p.clips.some((c) => c.kind === 'kupa')).toBe(false);
  });
  test('gece ışığı açık zeminde ve aydınlık fotoğrafta kullanılmaz', () => {
    const random = seeded(9);
    for (let n = 0; n < 20; n += 1) {
      expect(lightFor(['studyo', 'gece'], 'duz', '#F7A8B8', random)).toBe('studyo');
      expect(lightFor(['gece', 'sicak'], 'r-masa', '#101014', random)).toBe('sicak');
    }
    expect(lightFor(['gece'], 'duz', '#0B0B12', random)).toBe('gece');
  });
  test('seçici bütün seçenekleri gezmeden başa dönmez', () => {
    const memory: Memory = {}; const list = ['a', 'b', 'c', 'd']; const random = seeded(5);
    expect(new Set(Array.from({ length: 4 }, () => fresh('x', list, memory, random))).size).toBe(4);
  });
  test('kesimler artar ve son kesim videonun sonudur', () => {
    const cuts = cutTimes(20, [1.2, 2.4], beats, bars, seeded(4));
    cuts.slice(1).forEach((c, i) => expect(c).toBeGreaterThan(cuts[i]));
    expect(cuts[cuts.length - 1]).toBe(20);
  });
});

describe('kurgu masası: şablon, müzik ve katalog', () => {
  test('her şablon kurguya çevrilir, süresi korunur', () => {
    TEMPLATES.forEach((t) => {
      const p = projectFromPlan(t.plan, null, { slug: 's', title: 'Kupa', color: 'Mavi' });
      expect(p.clips.length).toBeGreaterThan(0);
      expect(Math.abs(lengthOf(p) - t.plan.seconds)).toBeLessThan(0.6);
    });
  });
  test('hazır yazıların yazı tipleri katalogda vardır', () => {
    const ids = new Set(JSON.stringify(katalog).match(/"[a-z0-9-]+"/g)!.map((x) => x.slice(1, -1)));
    const short = new Set(['duz', 'kalin', 'elyazisi', 'daktilo', 'zarif']);
    TEXT_PRESETS.forEach((t) => { expect(ids.has(t.font) || short.has(t.font) ? '' : t.font).toBe(''); expect(TEXT_STYLES[t.style]).toBeDefined(); });
  });
  test('klasöre konan her şarkı listeye girer ve aranır', () => {
    const list = songList([], [{ id: 'yeni-bir-sarki', sure: 200 }]);
    expect(list).toHaveLength(TRACKS.length + 1);
    expect(findSongs(list, 'YENİ şarkı', null).map((s) => s.id)).toEqual(['ilahi-ses-yeni-bir-sarki']);
    expect(findSongs(list, 'yok böyle', null)).toHaveLength(0);
  });
  test('otomatik kurma her seferinde bir müzik bulur, telifli şarkıyı kendiliğinden seçmez', () => {
    const list = songList([], [{ id: 'yeni-bir-sarki', sure: 200 }]); const memory: Memory = {}; const random = seeded(11);
    const picked = Array.from({ length: 12 }, () => songOrder(list, ['enerjik', 'retro'], memory, random));
    picked.forEach((l) => { expect(l).toHaveLength(6); expect(l.some((s) => s.telif)).toBe(false); });
    expect(new Set(picked.slice(0, 6).map((l) => l[0].id)).size).toBe(6);
  });
  test('ritim, müziğin çizelgedeki yerine göre kayar', () => {
    const p = { ...sample(), sounds: [makeSound({ track: 'x', name: 'x', at: 2, len: 10, total: 60 })] };
    const pulse = pulseOf(p, () => steadyRhythm(60));
    expect(pulse.real).toBe(true);
    expect(Math.min(...pulse.beats)).toBeGreaterThanOrEqual(2);
    expect(pulse.at(1)).toBe(0);
    expect(pulseOf(p, () => null).real).toBe(false);
  });
  test('MP3 süresi başlıktan okunur', () => {
    // 128 kbit/sn, 44.1 kHz, stereo: 417 baytlık çerçeve.
    const head = new Uint8Array(2000); for (let i = 0; i + 4 < 2000; i += 417) head.set([0xff, 0xfb, 0x90, 0x00], i);
    expect(mp3Seconds(head, 160000 * 6)).toBeCloseTo(60, 0);
    expect(mp3Seconds(new Uint8Array(100), 100)).toBe(0);
  });
});
