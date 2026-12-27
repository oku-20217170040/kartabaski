'use client';

// "Geri dönünce aynı yerde ol": dönüşü anlama, liste seçimlerini hatırlama, açık pencereyi geri tuşuyla kapatma.
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

let donus = false;
/** Ziyaretçi şu an geri mi dönüyor (tarayıcının geri tuşu ya da sayfadaki "geri" bağlantısı). */
export const geriDonuluyor = () => donus;
export const donusIsaretle = (v: boolean) => { donus = v; };

const oku = <T,>(anahtar: string): T | undefined => {
  try { const ham = sessionStorage.getItem(anahtar); return ham === null ? undefined : (JSON.parse(ham) as T); } catch { return undefined; }
};

/** useState gibi; sayfaya geri dönüldüğünde son değeri, ilk girişte `ilk` değerini verir. */
export function useHatirla<T>(anahtar: string, ilk: T): [T, Dispatch<SetStateAction<T>>] {
  const tam = `karta:hatirla:${anahtar}`;
  const [deger, degis] = useState<T>(() => (donus ? oku<T>(tam) ?? ilk : ilk));
  useEffect(() => { try { sessionStorage.setItem(tam, JSON.stringify(deger)); } catch { /* depolama kapalı */ } }, [tam, deger]);
  return [deger, degis];
}

/* --- Tam ekran pencereler: telefonun geri tuşu sayfadan çıkmasın, pencereyi kapatsın. --- */
const acik: { kapat: () => void }[] = [];
const kat = () => (window.history.state as { kartaKat?: number } | null)?.kartaKat ?? 0;
const katEkle = () => window.history.pushState({ ...window.history.state, kartaKat: acik.length }, '');
let dinleniyor = false;

function geriTusu() {
  if (acik.length <= kat()) return;
  const ust = acik[acik.length - 1];
  ust.kapat();
  // Pencere kapanmayı reddettiyse (ör. onay istedi) geri tuşu yine onu bulsun.
  setTimeout(() => { if (acik[acik.length - 1] === ust && kat() < acik.length) katEkle(); }, 300);
}

/** `etkin` iken geri tuşu `kapat` çağırır; pencere düğmeyle kapanırsa eklenen geçmiş kaydı geri alınır. */
export function useGeriKapat(kapat: () => void, etkin = true) {
  const son = useRef(kapat);
  son.current = kapat;
  useEffect(() => {
    if (!etkin) return undefined;
    if (!dinleniyor) { window.addEventListener('popstate', geriTusu); dinleniyor = true; }
    const ben = { kapat: () => son.current() };
    acik.push(ben);
    if (kat() < acik.length) katEkle();
    return () => {
      acik.splice(acik.indexOf(ben), 1);
      // Geliştirmede etki iki kez çalışır: hemen değil, bir an sonra geri al.
      setTimeout(() => { if (kat() > acik.length) window.history.back(); }, 0);
    };
  }, [etkin]);
}
