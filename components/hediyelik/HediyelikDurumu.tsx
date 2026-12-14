'use client';

import { createContext, useContext } from 'react';

// Menü istemci bileşeni: bölümün açık olup olmadığı sunucudan buraya verilir.
const Ctx = createContext(false);

export function HediyelikProvider({ value, children }: { value: boolean; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHediyelikAcik = () => useContext(Ctx);
