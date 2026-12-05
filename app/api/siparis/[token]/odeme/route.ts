import { NextRequest, NextResponse } from 'next/server';
import { DuplicateReceipt, reportPayment } from '@/lib/odeme-sunucu';
import { MAX_RECEIPT_BYTES, SenderSchema, paymentView } from '@/lib/odeme';
import { ORDER_TOKEN_RE } from '@/lib/siparis-types';
import { notifyDuplicateReceipt, notifyPayment } from '@/lib/bot';
import { failure, tooLarge, tooMany } from '../../respond';

export const dynamic = 'force-dynamic';

/** "Ödemeyi yaptım": gönderen adı + dekont (PDF ya da fotoğraf). */
export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const blocked = tooMany(req, 'siparis-odeme', 12, 60 * 60 * 1000) ?? tooLarge(req, MAX_RECEIPT_BYTES + 64 * 1024);
  if (blocked) return blocked;
  if (!ORDER_TOKEN_RE.test(params.token)) return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    const sender = SenderSchema.safeParse(form?.get('sender') ?? '');
    if (!sender.success) return NextResponse.json({ error: sender.error.issues[0]?.message ?? 'Gönderen adını yazın.' }, { status: 400 });
    if (!(file instanceof Blob) || file.size === 0) return NextResponse.json({ error: 'Dekontu yükleyin.' }, { status: 400 });
    const result = await reportPayment(params.token, sender.data, file);
    await notifyPayment(result.order, result.report);
    return NextResponse.json({ verdict: result.verdict, tone: result.tone, text: result.text, whatsapp: result.whatsapp, payment: paymentView(result.order) });
  } catch (error) {
    if (error instanceof DuplicateReceipt) await notifyDuplicateReceipt(error.order);
    return failure(error);
  }
}
