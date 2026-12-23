'use client';

import { createContext, useContext } from 'react';
import type { SoldOut } from '@/lib/stok';

// Siteye yalnız "hangi renk tükendi" bilgisi gelir; adet bilgisi gönderilmez.

const Ctx = createContext<SoldOut>({});

export function StokProvider({ value, children }: { value: SoldOut; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Bütün tükenenler: listeyi kesmeden önce elemek için. */
export const useTumTukenen = (): SoldOut => useContext(Ctx);

/** Ürünün tükenen renk anahtarları (yoksa her rengi satışta). */
export const useTukenen = (productId: string | undefined): string[] | undefined => {
  const all = useContext(Ctx);
  return productId ? all[productId] : undefined;
};
