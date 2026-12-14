import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/require-admin';
import { getGiftsOpen, listGiftsCached } from '@/lib/hediyelik-sunucu';
import { toSuggestion } from '@/lib/hediyelik';

export const dynamic = 'force-dynamic';

/** "Yanına ekleyin" önerisi. Bölüm kapalıyken yalnız yöneticiye dolu döner. */
export async function GET() {
  const open = await getGiftsOpen();
  if (!open && !(await getAdminSession())) return NextResponse.json({ gifts: [] });
  const all = await listGiftsCached().catch(() => []);
  return NextResponse.json({ gifts: all.filter((g) => g.active).map(toSuggestion) });
}
