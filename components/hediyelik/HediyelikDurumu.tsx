'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { TRIAL_MARK } from '@/lib/hediyelik-deneme';

// Menü istemci bileşeni: bölümün açık olup olmadığı sunucudan buraya verilir.
const Ctx = createContext(false);

export function HediyelikProvider({ value, children }: { value: boolean; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Açıksa ya da bu tarayıcı denemedeyse menüde Hediyelik görünür. */
export function useHediyelikAcik(): boolean {
  const open = useContext(Ctx);
  const [trial, setTrial] = useState(false);
  useEffect(() => { setTrial(document.cookie.includes(`${TRIAL_MARK}=1`)); }, []);
  return open || trial;
}
