// Vitrin üreticisinin dosya yazan ucu. Yalnız yerel kopyada kullanılır (bkz. sayfa.tsx).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production') return new NextResponse(null, { status: 404 });
  const body = await req.json();
  const root = process.cwd();
  if (body.flat) {
    if (!/^[a-z0-9-]+\.webp$/.test(body.flat)) return new NextResponse(null, { status: 400 });
    mkdirSync(path.join(root, 'public', 'sablonlar', 'duz'), { recursive: true });
    writeFileSync(path.join(root, 'public', 'sablonlar', 'duz', body.flat), Buffer.from(String(body.data).split(',')[1], 'base64'));
  } else if (body.social) {
    if (!/^[a-z0-9-]+\.jpg$/.test(body.social)) return new NextResponse(null, { status: 400 });
    mkdirSync(path.join(root, 'public', 'sosyal'), { recursive: true });
    writeFileSync(path.join(root, 'public', 'sosyal', body.social), Buffer.from(String(body.data).split(',')[1], 'base64'));
  } else if (body.socialList) {
    writeFileSync(path.join(root, 'lib', 'sosyal-sablon.json'), `${JSON.stringify(body.socialList)}\n`);
  } else if (body.file) {
    if (!/^[a-z0-9-]+\.webp$/.test(body.file)) return new NextResponse(null, { status: 400 });
    mkdirSync(path.join(root, 'public', 'sablonlar'), { recursive: true });
    writeFileSync(path.join(root, 'public', 'sablonlar', body.file), Buffer.from(String(body.data).split(',')[1], 'base64'));
  } else {
    const file = path.join(root, 'lib', 'vitrin-sablon.json');
    let list: unknown[] = [];
    try { list = JSON.parse(readFileSync(file, 'utf8')); } catch { /* ilk grup */ }
    list[body.order] = body.group;
    writeFileSync(file, `${JSON.stringify(list)}\n`);
  }
  return NextResponse.json({ ok: true });
}
