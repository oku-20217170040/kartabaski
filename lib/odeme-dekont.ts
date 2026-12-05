import 'server-only';

import type { ReceiptFacts } from './odeme';

// Dekont PDF'inden metin ve iç bilgi çıkarır (unpdf / pdf.js, sunucuda; dış servise gönderilmez).

/** "D:20261205142030+03'00'" → ms */
export function parsePdfDate(raw: unknown): number | undefined {
  if (typeof raw !== 'string') return undefined;
  const m = /^D?:?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Zz+-])?(\d{2})?'?(\d{2})?/.exec(raw.trim());
  if (!m) return undefined;
  const [y, mo = '01', d = '01', h = '00', mi = '00', s = '00'] = m.slice(1, 7);
  let t = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  if (m[7] === '+' || m[7] === '-') {
    const off = (Number(m[8] ?? 0) * 60 + Number(m[9] ?? 0)) * 60_000;
    t += m[7] === '+' ? -off : off;
  }
  return Number.isFinite(t) ? t : undefined;
}

/** Ham baytlardan ek kayıt sayısı ve imza. */
export function rawPdfFacts(bytes: Buffer): Pick<ReceiptFacts, 'revisions' | 'signed'> {
  const s = bytes.toString('latin1');
  return {
    revisions: (s.match(/%%EOF/g) ?? []).length,
    signed: /\/ByteRange\s*\[/.test(s),
  };
}

export async function pdfFacts(bytes: Buffer): Promise<ReceiptFacts> {
  const raw = rawPdfFacts(bytes);
  try {
    const { getDocumentProxy, extractText, getMeta } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(bytes));
    const [{ text }, meta] = await Promise.all([
      extractText(pdf, { mergePages: true }),
      getMeta(pdf).catch(() => ({ info: {} as Record<string, unknown> })),
    ]);
    const info = (meta.info ?? {}) as Record<string, unknown>;
    return {
      kind: 'pdf',
      text: String(text ?? '').slice(0, 20_000),
      producer: typeof info.Producer === 'string' ? info.Producer : undefined,
      creator: typeof info.Creator === 'string' ? info.Creator : undefined,
      createdAt: parsePdfDate(info.CreationDate),
      modifiedAt: parsePdfDate(info.ModDate),
      ...raw,
    };
  } catch (error) {
    // Bozuk ya da şifreli PDF: okunamaz, ekip elle bakar.
    console.warn('[odeme] dekont okunamadı', error);
    return { kind: 'pdf', text: '', ...raw };
  }
}
