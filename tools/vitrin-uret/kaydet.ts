// Vitrin üreticisinin dosya yazan ucu. Yalnız yerel kopyada kullanılır (bkz. sayfa.tsx).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production') return new NextResponse(null, { status: 404 });
  const body = await req.json();
  const root = process.cwd();
  if (body.file) {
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
