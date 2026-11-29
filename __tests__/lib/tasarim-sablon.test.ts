import { readFileSync } from 'fs';
import path from 'path';
import { addPhotos, applyReady, emptySide, isEmptySide } from '@/lib/tasarim/belge';
import { LayersSchema, MAX_LAYERS, PhotoLayer, photoLayer, textLayer } from '@/lib/tasarim/model';
import { isBasicShape } from '@/lib/tasarim/sekiller';
import {
  TEMPLATES, TEMPLATE_GROUPS, applyTemplate, namesFor, photoSlots, previewLayers, searchTemplates, slotBox, templateLayers, templatesIn,
} from '@/lib/tasarim/sablonlar';
import { isKnownFont } from '@/lib/tasarim/yazi-tipleri';

const icons = (pkg: string) => JSON.parse(readFileSync(path.join(process.cwd(), 'node_modules/@iconify-json', pkg, 'icons.json'), 'utf8')).icons as Record<string, unknown>;
const ph = icons('ph');
const fl = icons('fluent-emoji-flat');
const has = (set: string, name: string) => (set === 'kt' ? isBasicShape(name) : Boolean(set === 'ph' ? ph[`${name}-fill`] : fl[name]));
const sheet = { width: 900, height: 600 };
const photo = (uid: string) => ({ uid, blob: new Blob(), url: `blob:${uid}`, fileId: uid });
/** İki fotoğraf yeri olan bir şablon. */
const double = () => TEMPLATES.find((t) => photoSlots(t) === 2)!;

describe('şablon listesi', () => {
  it('yüzlerce şablon vardır; kimlikler benzersiz, her grup doludur', () => {
    expect(TEMPLATES.length).toBeGreaterThan(1000);
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    expect(new Set(TEMPLATE_GROUPS.map((g) => g.ad)).size).toBe(TEMPLATE_GROUPS.length);
    for (const g of TEMPLATE_GROUPS) expect([g.ad, templatesIn(g.ad).length > 5]).toEqual([g.ad, true]);
    const groups = new Set(TEMPLATE_GROUPS.map((g) => g.ad));
    expect(TEMPLATES.filter((t) => !groups.has(t.grup)).map((t) => t.grup)).toEqual([]);
    expect(TEMPLATE_GROUPS.filter((g) => !fl[g.ikon]).map((g) => g.ikon)).toEqual([]);
  });

  it('bütün katmanlar geçerlidir ve sınırın altındadır', () => {
    const bad = TEMPLATES.flatMap((t) => {
      const layers = templateLayers(t, namesFor(t, 'Muhammed Abdurrahman & Gülşah'));
      const result = LayersSchema.safeParse(layers);
      if (!result.success) return [`${t.id} ${t.ad}: ${result.error.issues[0].path.join('.')} ${result.error.issues[0].message}`];
      return layers.length > MAX_LAYERS ? [`${t.id}: ${layers.length} katman`] : [];
    });
    expect(bad).toEqual([]);
  });

  it('yazı tipleri, süsler ve şekiller pakette vardır', () => {
    const missing = new Map<string, string>();
    for (const t of TEMPLATES) {
      for (const l of t.make(namesFor(t))) {
        if ((l.kind === 'text' || (l.kind === 'pattern' && l.text)) && !isKnownFont(l.font)) missing.set(`yazı tipi ${l.font}`, t.id);
        if ((l.kind === 'shape' || l.kind === 'pattern') && l.set && l.name && !has(l.set, l.name)) missing.set(`${l.set} ${l.name}`, t.id);
      }
    }
    expect(Array.from(missing, ([what, id]) => `${what} (${id})`)).toEqual([]);
  });

  it('yer tutucular dolar; boş yazı kalmaz', () => {
    const bad = TEMPLATES.flatMap((t) => templateLayers(t, namesFor(t)).flatMap((l) => (
      (l.kind === 'text' && (!l.text.trim() || /\{[A-Za-z]+\}|undefined|NaN/.test(l.text))) ? [`${t.id}: "${l.text}"`] : []
    )));
    expect(bad).toEqual([]);
  });

  it('fotoğraf yerleri sıfırdan sırayla numaralanır', () => {
    const bad = TEMPLATES.filter((t) => {
      const order = t.make(namesFor(t)).filter((l): l is PhotoLayer => l.kind === 'photo').map((l) => l.n);
      return order.length > 8 || [...order].sort((a, b) => a - b).some((n, j) => n !== j);
    });
    expect(bad.map((t) => t.id)).toEqual([]);
  });

  it('aynı gruptaki iki şablon birbirinin kopyası değildir', () => {
    const seen = new Map<string, string>();
    const copies = TEMPLATES.flatMap((t) => {
      const key = JSON.stringify(templateLayers(t, namesFor(t)).map((l) => ({ ...l, id: '' })));
      const first = seen.get(key);
      seen.set(key, t.id);
      return first ? [`${first} = ${t.id}`] : [];
    });
    expect(copies).toEqual([]);
  });

  it('isim yazılınca şablon o isimle görünür', () => {
    const t = TEMPLATES.find((x) => x.make(namesFor(x)).some((l) => l.kind === 'text' && l.text.includes('{ad}')))!;
    expect(templateLayers(t, namesFor(t, 'Deniz & Ege')).some((l) => l.kind === 'text' && l.text.includes('Deniz'))).toBe(true);
    expect(namesFor(t, 'Deniz ve Ege')).toEqual({ ad: 'Deniz', es: 'Ege' });
    expect(namesFor({ ...t, ornek: ['Su'] }, '  ').ad).toBe('Su');
  });

  it('arama ad, grup ve yazılarda Türkçe harf ayırmadan bulur', () => {
    expect(searchTemplates('')).toHaveLength(TEMPLATES.length);
    expect(searchTemplates('OGRETMEN').length).toBeGreaterThan(10);
    expect(searchTemplates('34').some((t) => t.grup === 'Şehirler')).toBe(true);
    expect(searchTemplates('qqqqq')).toEqual([]);
  });
});

describe('şablonu uygulamak', () => {
  it('yazılar yenilenir; fotoğraf yeri yoksa müşterinin fotoğrafı kalır', () => {
    const plain = TEMPLATES.find((t) => !photoSlots(t))!;
    const mine = photoLayer(0, { id: 'foto' });
    const { layers, slots } = applyTemplate([mine, textLayer({ id: 'eski' })], plain, 1);
    expect(slots).toEqual([]);
    expect(layers).toContainEqual(mine);
    expect(layers.some((l) => l.id === 'eski')).toBe(false);
  });

  it('boş yerler bekler; eklenen fotoğraflar sırayla ve doğru katman sırasına oturur', () => {
    const t = double();
    const applied = applyTemplate([], t, 0);
    expect(applied.slots.map((s) => s.layer.n)).toEqual([0, 1]);
    expect(applied.layers.some((l) => l.kind === 'photo')).toBe(false);
    const side = addPhotos({ ...emptySide(), ...applied }, [photo('a'), photo('b')], sheet);
    expect(side.slots).toEqual([]);
    const full = templateLayers(t, namesFor(t));
    expect(side.layers.map((l) => l.kind)).toEqual(full.map((l) => l.kind));
    expect(side.layers.filter((l): l is PhotoLayer => l.kind === 'photo').map((l) => l.n)).toEqual([0, 1]);
  });

  it('hazır fotoğraflar yerlerine oturur; arka plan seçimi korunur', () => {
    const { layers, slots } = applyTemplate([photoLayer(0, { cut: true }), photoLayer(1)], double(), 2);
    expect(slots).toEqual([]);
    expect(layers.filter((l): l is PhotoLayer => l.kind === 'photo').map((l) => Boolean(l.cut))).toEqual([true, false]);
  });

  it('küçük resimde bütün yerler doludur', () => {
    expect(previewLayers([], double()).filter((l) => l.kind === 'photo')).toHaveLength(2);
  });

  it('boş yer kutuları baskı alanının içindedir', () => {
    const outside = TEMPLATES.flatMap((t) => applyTemplate([], t, 0).slots.flatMap(({ layer }) => {
      const b = slotBox(layer, sheet);
      return b.x - b.w / 2 < -0.02 || b.x + b.w / 2 > 1.02 || b.y - b.h / 2 < -0.02 || b.y + b.h / 2 > 1.02 ? [t.id] : [];
    }));
    expect(Array.from(new Set(outside))).toEqual([]);
  });
});

describe('hazır tasarım görseli', () => {
  const ready = { id: 'des1', name: 'Serçe', image: 'a/b' };

  it('yüzü kaplar; müşterinin fotoğrafı listede kalır, baskıdan çıkar', () => {
    const side = addPhotos({ ...emptySide(), layers: [textLayer({ text: 'Ali' })] }, [photo('a')], sheet);
    const next = applyReady(side, ready);
    expect(next.layers).toHaveLength(1);
    expect(next.layers[0]).toMatchObject({ kind: 'photo', n: -1, s: 1 });
    expect(next.photos).toHaveLength(1);
    expect(next.ready).toEqual(ready);
    expect(isEmptySide(next)).toBe(false);
  });

  it('ardından seçilen şablon görseli kaldırır', () => {
    const next = applyReady(emptySide(), ready);
    const plain = TEMPLATES.find((t) => !photoSlots(t))!;
    expect(applyTemplate(next.layers, plain, 0).layers.some((l) => l.kind === 'photo')).toBe(false);
  });
});
