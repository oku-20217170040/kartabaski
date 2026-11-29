/** @jest-environment node */
import { gzipSync } from 'zlib';

process.env.YEDEK_TEST = '1';
/* eslint-disable @typescript-eslint/no-require-imports */
const { encode } = require('../../tools/sunucu/yedek.js');
const { parseBackup, decode, stable, matches } = require('../../tools/sunucu/geri-yukle.js');

class Timestamp { constructor(public seconds: number, public nanoseconds: number) {} }
class GeoPoint { constructor(public latitude: number, public longitude: number) {} }
class DocumentReference { constructor(public path: string) {} }
const types = { Timestamp, GeoPoint, ref: (p: string) => new DocumentReference(p) };

const live = {
  ad: 'Kupa', fiyat: 250, yok: null, liste: [1, { an: new Timestamp(10, 5) }], konum: new GeoPoint(1, 2),
  bag: new DocumentReference('products/a'), ham: Buffer.from('abc'), sinir: Infinity, tuhaf: { __t: 'x' },
  token: 'cok-gizli', accessToken: 'cok-gizli-2', tokenExpiresAt: 5,
};

describe('veritabanı yedeği', () => {
  it('türler yedekten aynen döner', () => {
    const saved = JSON.parse(JSON.stringify(encode(live)));
    expect(decode(saved, types, live)).toEqual(live);
  });

  it('erişim anahtarı yedeğe yazılmaz; geri yüklemede canlıdaki korunur', () => {
    const text = JSON.stringify(encode(live));
    expect(text).not.toContain('cok-gizli');
    expect(text).toContain('tokenExpiresAt');
    expect(decode(JSON.parse(text), types, { token: 'yeni' }).token).toBe('yeni');
    expect(decode(JSON.parse(text), types, undefined)).not.toHaveProperty('token');
  });

  it('karşılaştırma anahtar sırasına ve gizli alanlara bakmaz', () => {
    expect(stable({ a: 1, b: { __t: 'gizli' } })).toBe(stable({ a: 1 }));
    expect(stable({ a: 1, b: 2 })).toBe(stable({ b: 2, a: 1 }));
    expect(stable({ a: 1 })).not.toBe(stable({ a: 2 }));
  });

  it('bozuk ya da eksik dosya kabul edilmez', () => {
    const good = { v: 1, at: 'x', counts: { a: 1 }, docs: [{ p: 'a/1', d: {} }] };
    expect(parseBackup(gzipSync(JSON.stringify(good))).docs).toHaveLength(1);
    expect(() => parseBackup(gzipSync(JSON.stringify({ ...good, counts: { a: 2 } })))).toThrow('tutmuyor');
    expect(() => parseBackup(Buffer.from('bozuk'))).toThrow();
  });

  it('yol seçimi yalnız belgeyi ve altını alır', () => {
    expect(matches('posts/1', 'posts')).toBe(true);
    expect(matches('posts_old/1', 'posts')).toBe(false);
    expect(matches('posts/12', 'posts/1')).toBe(false);
  });
});
