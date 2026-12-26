/**
 * Serinin çizim dili: kesilmiş kâğıt gibi düz renkli, ışığı tek yerden gelen sahneler.
 * Kişiler yalnız el, kol, sırt ya da gölge olarak görünür; yüz hiç çizilmez.
 * Her sahne 1080 × 1920; üst 560 px altyazıya, alt 300 px uygulama düğmelerine boş kalır.
 */

export const R = {
  gece: '#131A47', gece2: '#1B2257', gece3: '#2A3480', lamba: '#FFC51B', isik: '#FFE08A',
  tahta: '#8A4B2A', tahta2: '#6E3820', tahta3: '#A65F38',
  aksam: '#B8341F', aksam2: '#D9502B', aksam3: '#F28A3C', gun: '#FFC36B', koyuk: '#5C1712',
  safak: '#0F5257', safak2: '#1E7A7A', safak3: '#F2A98C', safak4: '#FBD8B4', koyus: '#0A3338',
  ten: '#D99B73', ten2: '#BF7F58', beyaz: '#FFFFFF', kirmizi: '#CF3128', karton: '#C98F55', karton2: '#A8713B', karton3: '#E0AC72',
};

const g = (id, icerik, ek = '') => `<g id="${id}" ${ek}>${icerik}</g>`;
export const sar = (id, icerik) => `<svg id="${id}" class="sahne" viewBox="0 0 1080 1920" width="1080" height="1920">${icerik}</svg>`;

/** Üstten ya da önden görülen el: kol ucundan uzanır, parmaklar +y'nin tersine bakar. `yon` 1 sağ el, -1 sol el. */
export function el(id, { x, y, aci = 0, yon = 1, kol, kol2, boy = 900, tut = 'kenar' }) {
  const parmak = tut === 'kenar'
    // Parmaklar nesnenin altında kalır: yalnız başparmak ve boğumlar görünür.
    ? `<path d="M-74 -40 C-84 -120 -50 -150 0 -152 C54 -150 82 -120 76 -34 Z" fill="${R.ten}"/>
       <path d="M-46 -146 L-46 -96 M-8 -152 L-8 -100 M30 -148 L30 -98" stroke="${R.ten2}" stroke-width="6" stroke-linecap="round" fill="none"/>
       <path d="M-66 -50 C-112 -96 -112 -150 -86 -196 C-66 -214 -40 -196 -48 -168 C-60 -128 -36 -104 -14 -84 Z" fill="${R.ten}"/>
       <path d="M-82 -192 C-70 -206 -52 -198 -54 -178 C-66 -170 -78 -176 -82 -192 Z" fill="#F0BE9A"/>`
    // Kalem tutan el.
    : `<path d="M-78 -20 C-96 -110 -66 -172 -6 -178 C58 -178 90 -120 76 -24 Z" fill="${R.ten}"/>
       <path d="M-70 -128 C-104 -170 -96 -214 -64 -222 C-34 -224 -22 -190 -30 -150 Z" fill="${R.ten}"/>
       <path d="M-26 -160 C-46 -206 -30 -240 -2 -238 C24 -234 28 -200 18 -158 Z" fill="${R.ten}"/>
       <path d="M-34 -152 C-36 -120 -30 -100 -22 -88 M18 -160 C20 -128 22 -108 28 -96" stroke="${R.ten2}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${aci})"><g id="${id}"><g transform="scale(${yon * 1.25} 1.25)">
    <path d="M-62 -60 L-84 ${boy} L96 ${boy} L64 -60 Z" fill="${R.ten2}"/><path d="M-62 -60 L-76 60 L74 60 L64 -60 Z" fill="${R.ten}"/>
    ${parmak}
    <path d="M-92 34 C-40 14 46 14 92 34 L132 ${boy} L-132 ${boy} Z" fill="${kol}"/><path d="M-92 34 C-40 14 46 14 92 34 L96 84 C40 64 -40 64 -97 84 Z" fill="${kol2}"/>
  </g></g></g>`;
}

export const buhar = (id, x, y, n = 3, renk = '#fff') => g(id, Array.from({ length: n }, (_, i) => {
  const a = x + (i - (n - 1) / 2) * 44;
  return `<path class="buhar" d="M${a} ${y} C${a - 34} ${y - 60} ${a + 34} ${y - 110} ${a} ${y - 180}" stroke="${renk}" stroke-width="13" stroke-linecap="round" fill="none" opacity="0"/>`;
}).join(''));

/** İnce belli çay bardağı (tabağıyla), taban ortası x,y. */
export const cay = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">
  <ellipse cx="0" cy="0" rx="74" ry="18" fill="#fff"/><ellipse cx="0" cy="-3" rx="52" ry="11" fill="#E6E2EE"/>
  <path d="M-34 -6 C-46 -44 -24 -62 -28 -92 C-30 -112 -40 -124 -40 -146 L40 -146 C40 -124 30 -112 28 -92 C24 -62 46 -44 34 -6 Z" fill="#fff" opacity=".45"/>
  <path d="M-31 -10 C-41 -44 -20 -62 -24 -92 C-25 -106 -32 -116 -34 -128 L34 -128 C32 -116 25 -106 24 -92 C20 -62 41 -44 31 -10 Z" fill="#B4300F"/>
  <ellipse cx="0" cy="-128" rx="34" ry="7" fill="#DE5A24"/><path d="M-22 -116 C-14 -84 -30 -60 -24 -24" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".6"/>
</g></g>`;

export const tabak = (id, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g id="${id}">
  <ellipse cx="0" cy="16" rx="172" ry="70" fill="${R.koyuk}" opacity=".45"/><ellipse cx="0" cy="0" rx="172" ry="70" fill="#fff"/>
  <ellipse cx="0" cy="3" rx="118" ry="44" fill="#EADFDA"/><ellipse cx="0" cy="0" rx="172" ry="70" fill="none" stroke="${R.kirmizi}" stroke-width="5"/></g></g>`;

/* 1–2: gece, lambanın altındaki kupa */
export const masa = sar('sA', `
  <rect width="1080" height="1920" fill="${R.gece}"/>
  ${g('a-arka', `<rect x="90" y="620" width="380" height="430" fill="${R.gece3}" opacity=".55"/><path d="M280 620 V1050 M90 830 H470" stroke="${R.gece}" stroke-width="18"/>
    <circle cx="380" cy="710" r="34" fill="#FFF3CF"/><circle cx="394" cy="700" r="30" fill="${R.gece3}"/>
    <path d="M620 1000 H1030 V1030 H620 Z M650 1000 V830 H716 V1000 Z M730 1000 V870 H776 V1000 Z M800 1000 L838 834 L884 846 L858 1000 Z M930 1000 V900 H1004 V1000 Z" fill="${R.gece3}" opacity=".7"/>`)}
  <path id="a-huzme" d="M430 640 L650 640 L1010 1500 L70 1500 Z" fill="${R.isik}" opacity=".2"/>
  <path d="M540 0 V560" stroke="${R.gece2}" stroke-width="12"/><path d="M400 650 C410 560 470 520 540 520 C610 520 670 560 680 650 Z" fill="${R.kirmizi}"/><ellipse cx="540" cy="650" rx="140" ry="20" fill="${R.isik}"/>
  <path d="M0 1410 H1080 V1920 H0 Z" fill="${R.tahta}"/><path d="M0 1410 H1080 V1428 H0 Z" fill="${R.tahta3}"/>
  <path d="M0 1560 H1080 M0 1720 H1080 M260 1428 V1560 M790 1560 V1720 M420 1720 V1920" stroke="${R.tahta2}" stroke-width="7"/>
  <ellipse cx="540" cy="1470" rx="430" ry="62" fill="${R.isik}" opacity=".3"/>`);

/* 3: kutu ve boş adres */
export const kutuArka = sar('sC', `
  <rect width="1080" height="1920" fill="${R.gece2}"/><path d="M0 1330 H1080 V1920 H0 Z" fill="${R.tahta}"/><path d="M0 1330 H1080 V1348 H0 Z" fill="${R.tahta3}"/>
  <path d="M0 1700 H1080 M330 1348 V1700 M820 1700 V1920" stroke="${R.tahta2}" stroke-width="7"/>
  <circle cx="540" cy="1000" r="520" fill="${R.lamba}" opacity=".12"/><circle cx="540" cy="1000" r="370" fill="${R.lamba}" opacity=".12"/>
  <path d="M240 1000 L330 930 H750 L840 1000 Z" fill="${R.karton2}"/>`);
export const kutuOn = sar('sC2', `
  ${g('c-kapak', `<path d="M240 1000 L110 900 L180 840 L330 930 Z" fill="${R.karton3}"/><path d="M840 1000 L970 900 L900 840 L750 930 Z" fill="${R.karton3}"/>`)}
  <path d="M240 1000 H840 V1530 H240 Z" fill="${R.karton}"/><path d="M240 1000 H840 V1022 H240 Z" fill="${R.karton3}"/>
  <path d="M500 1000 H580 V1110 H500 Z" fill="#EFD9B4"/><path d="M240 1530 H840 L870 1560 H210 Z" fill="${R.tahta2}" opacity=".6"/>
  <g transform="rotate(-2 540 1300)"><rect x="330" y="1160" width="420" height="270" rx="10" fill="#fff"/><path d="M330 1170 a10 10 0 0 1 10 -10 H740 a10 10 0 0 1 10 10 V1206 H330 Z" fill="${R.kirmizi}"/>
    <path class="c-satir" d="M370 1270 H710 M370 1326 H710 M370 1382 H580" stroke="#B9BEDC" stroke-width="7" stroke-dasharray="4 18" stroke-linecap="round"/></g>
  <g transform="translate(618 1392)"><g id="c-el"><path d="M-128 -138 L-26 -330" stroke="${R.gece}" stroke-width="24" stroke-linecap="round" transform="translate(70 40)"/><path d="M-72 -76 L-58 -98" stroke="${R.isik}" stroke-width="12" stroke-linecap="round"/>
    ${el('c-el2', { x: 50, y: 110, aci: -24, kol: R.gece3, kol2: '#3D49A3', tut: 'kalem' })}</g></g>`);

/* 4: sofra, boş sandalye, anne elleri */
export const sofra = sar('sD', `
  <rect width="1080" height="1920" fill="${R.aksam}"/>
  ${g('d-arka', `<rect x="250" y="560" width="580" height="470" fill="${R.gun}"/><circle id="d-gunes" cx="640" cy="850" r="92" fill="#FFF0C2"/>
    <path d="M250 930 C360 880 470 950 590 910 C700 874 770 910 830 890 V1030 H250 Z" fill="${R.aksam2}"/><path d="M540 560 V1030 M250 790 H830" stroke="${R.koyuk}" stroke-width="16"/><rect x="250" y="560" width="580" height="470" fill="none" stroke="${R.koyuk}" stroke-width="22"/>
    <path id="d-perde" d="M210 530 H400 C380 690 330 800 236 900 L210 1060 Z" fill="#F7D9B5"/><path id="d-perde2" d="M870 530 H680 C700 690 750 800 844 900 L870 1060 Z" fill="#F7D9B5"/><path d="M180 526 H900" stroke="${R.koyuk}" stroke-width="16" stroke-linecap="round"/>`)}
  ${g('d-sandalye', `<path d="M400 1230 V900 C400 860 430 846 540 846 C650 846 680 860 680 900 V1230 Z" fill="${R.koyuk}"/><path d="M448 1200 V924 M508 1200 V906 M572 1200 V906 M632 1200 V924" stroke="${R.aksam}" stroke-width="22" stroke-linecap="round"/>`)}
  <path d="M60 1180 H1020 L1180 1920 H-100 Z" fill="#F6E6D2"/><path d="M60 1180 H1020 L1026 1206 H54 Z" fill="#fff"/>
  <path d="M250 1206 L90 1920 M830 1206 L990 1920" stroke="${R.aksam2}" stroke-width="12" opacity=".5"/>
  ${tabak('d-t1', 196, 1420, 0.86)}${tabak('d-t2', 884, 1420, 0.86)}
  <ellipse cx="540" cy="1296" rx="150" ry="52" fill="none" stroke="${R.aksam}" stroke-width="7" stroke-dasharray="6 20" stroke-linecap="round" id="d-bos"/>
  <g id="d-tasi">${tabak('d-t3', 540, 1296, 0.9)}<g>${el('d-e1', { x: 318, y: 1420, aci: 20, yon: -1, kol: '#7E8F5A', kol2: '#96A86E' })}${el('d-e2', { x: 762, y: 1420, aci: -20, kol: '#7E8F5A', kol2: '#96A86E' })}</g></g>`);

/* 5: öğrenci, sırtı dönük, gece */
export const ogrenci = sar('sE', `
  <rect width="1080" height="1920" fill="${R.gece3}"/>
  ${g('e-arka', `<rect x="110" y="560" width="400" height="480" fill="${R.gece}"/><path d="M310 560 V1040 M110 800 H510" stroke="#4450A8" stroke-width="16"/><rect x="110" y="560" width="400" height="480" fill="none" stroke="#4450A8" stroke-width="20"/>
    <circle cx="410" cy="660" r="38" fill="#FFF3CF"/><circle class="yildiz" cx="190" cy="640" r="6" fill="#fff"/><circle class="yildiz" cx="250" cy="730" r="5" fill="#fff"/><circle class="yildiz" cx="180" cy="900" r="5" fill="#fff"/><circle class="yildiz" cx="440" cy="880" r="6" fill="#fff"/><path d="M130 1040 V950 H180 V910 H240 V980 H300 V1040 Z M330 1040 V930 H400 V970 H490 V1040 Z" fill="${R.gece2}"/>
    <g transform="translate(600 580)"><rect width="370" height="330" fill="#fff"/><rect width="370" height="60" fill="${R.kirmizi}"/>
      ${Array.from({ length: 15 }, (_, i) => `<path class="e-carpi" d="M${38 + (i % 5) * 66} ${92 + Math.floor(i / 5) * 76} l34 34 m0 -34 l-34 34" stroke="${i === 14 ? '#fff' : R.gece2}" stroke-width="8" stroke-linecap="round"/>`).join('')}<circle cx="319" cy="261" r="28" fill="none" stroke="${R.kirmizi}" stroke-width="9"/></g>`)}
  <path d="M0 1330 H1080 V1920 H0 Z" fill="${R.tahta2}"/><path d="M0 1330 H1080 V1350 H0 Z" fill="${R.tahta3}"/>
  <path id="e-huzme" d="M806 1010 L560 1350 H1080 V1130 Z" fill="${R.isik}" opacity=".4"/><ellipse cx="800" cy="1352" rx="280" ry="26" fill="${R.isik}" opacity=".55"/>
  <path d="M996 1336 V1120 L886 1010" stroke="${R.gece}" stroke-width="20" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M930 950 L800 1006 L876 1108 L972 1010 Z" fill="${R.lamba}"/><rect x="940" y="1320" width="112" height="22" rx="8" fill="${R.gece}"/>
  <path d="M60 1330 V1290 H290 V1330 Z" fill="${R.kirmizi}"/><path d="M80 1290 V1246 H270 V1290 Z" fill="${R.lamba}"/><path d="M56 1246 V1206 H260 V1246 Z" fill="#fff"/><path d="M90 1206 V1168 H282 V1206 Z" fill="#4E9A78"/>
  ${g('e-kisi', `<path d="M120 1920 C130 1610 250 1490 400 1460 C520 1440 640 1460 720 1530 C810 1620 830 1780 836 1920 Z" fill="${R.gece}"/><path d="M320 1486 C400 1560 560 1560 640 1484 L610 1450 H350 Z" fill="${R.gece2}"/>
    <path d="M430 1400 H542 V1490 C510 1520 460 1520 430 1490 Z" fill="${R.ten2}"/><path d="M340 1290 C330 1160 400 1080 490 1080 C590 1080 650 1160 638 1290 C632 1390 570 1436 488 1436 C404 1436 348 1390 340 1290 Z" fill="#1A1220"/>
    <path d="M332 1300 C318 1290 314 1340 340 1352 Z M646 1300 C660 1290 664 1340 638 1352 Z" fill="${R.ten2}"/><path d="M598 1126 C634 1170 638 1250 628 1326" stroke="${R.isik}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".8"/><path d="M690 1524 C770 1590 800 1720 812 1890" stroke="${R.isik}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".5"/>`)}`);

/* 6: şafakta avlu, çay tepsisi */
const kemer = (x) => `<path d="M${x} 1240 V1010 C${x} 930 ${x + 60} 890 ${x + 90} 866 C${x + 120} 890 ${x + 180} 930 ${x + 180} 1010 V1240 Z" fill="${R.safak3}" opacity=".85"/>`;
export const avlu = sar('sF', `
  <rect width="1080" height="1920" fill="${R.safak4}"/><path d="M0 0 H1080 V700 C700 800 380 640 0 760 Z" fill="${R.safak2}"/><path d="M0 0 H1080 V560 C760 640 420 500 0 600 Z" fill="${R.safak}"/>
  ${g('f-arka', `<circle cx="820" cy="800" r="86" fill="#FFF0C2"/>
    <path d="M250 900 C250 760 380 690 480 672 V636 H492 V672 C592 690 722 760 722 900 Z" fill="${R.safak}"/><path d="M160 900 V560 L184 500 L208 560 V900 Z M764 900 V560 L788 500 L812 560 V900 Z" fill="${R.safak}"/><path d="M148 660 H220 M752 660 H824" stroke="${R.safak}" stroke-width="18"/>
    <path d="M0 850 H1080 V1260 H0 Z" fill="${R.koyus}"/><path d="M0 832 H1080 V858 H0 Z" fill="${R.safak2}"/>${[-60, 160, 380, 600, 820, 1040].map(kemer).join('')}`)}
  <g id="f-kus" fill="none" stroke="${R.koyus}" stroke-width="8" stroke-linecap="round"><path d="M560 610 q18 -20 36 0 q18 -20 36 0"/><path d="M660 560 q14 -16 28 0 q14 -16 28 0"/><path d="M930 640 q14 -16 28 0 q14 -16 28 0"/></g>
  <path d="M0 1240 H1080 V1920 H0 Z" fill="${R.safak2}"/><path d="M0 1240 H1080 M-60 1420 H1140 M300 1240 L160 1920 M780 1240 L920 1920" stroke="${R.safak}" stroke-width="8"/>
  <g id="f-tepsi">${buhar('f-buhar', 540, 1230, 5)}<ellipse cx="540" cy="1476" rx="400" ry="116" fill="${R.koyus}" opacity=".45"/><ellipse cx="540" cy="1440" rx="400" ry="116" fill="#B7C3CC"/><ellipse cx="540" cy="1428" rx="400" ry="112" fill="#E9EEF1"/><ellipse cx="540" cy="1428" rx="340" ry="88" fill="#D3DCE2"/>
    ${cay('f-c1', 300, 1408, 1.05)}${cay('f-c2', 460, 1376, 1)}${cay('f-c3', 622, 1376, 1)}${cay('f-c4', 782, 1408, 1.05)}${cay('f-c5', 430, 1472, 1.15)}${cay('f-c6', 652, 1472, 1.15)}
    ${el('f-e1', { x: 188, y: 1586, aci: 14, yon: -1, kol: '#5B4636', kol2: '#735A47' })}${el('f-e2', { x: 892, y: 1586, aci: -14, kol: '#5B4636', kol2: '#735A47' })}</g>`);

/* 7: seçim */
const kart = (n, x, zemin, ic, ad) => `<g id="g-k${n}"><rect x="${x}" y="1130" width="306" height="440" rx="22" fill="${zemin}"/>${ic}
  <text x="${x + 153}" y="1504" class="kart-ad">${ad}</text><circle cx="${x + 153}" cy="1130" r="50" fill="${R.lamba}"/><text x="${x + 153}" y="1152" class="kart-no">${n}</text></g>`;
export const secim = sar('sG', `
  <rect width="1080" height="1920" fill="${R.gece2}"/><circle id="g-halka" cx="540" cy="830" r="350" fill="${R.gece3}"/><circle cx="540" cy="830" r="250" fill="#3A46A0"/>
  ${kart(1, 54, R.aksam, `<g transform="translate(207 1330) scale(.72)"><path d="M-84 20 V-126 C-84 -150 84 -150 84 -126 V20 Z" fill="${R.koyuk}"/><path d="M-44 10 V-112 M0 10 V-116 M44 10 V-112" stroke="${R.aksam}" stroke-width="16"/><ellipse cx="0" cy="48" rx="150" ry="54" fill="#fff"/><ellipse cx="0" cy="50" rx="100" ry="33" fill="#EADFDA"/></g>`, 'Anneye')}
  ${kart(2, 387, R.gece, `<g transform="translate(540 1330)"><path d="M-104 50 V14 H96 V50 Z" fill="${R.kirmizi}"/><path d="M-84 14 V-22 H104 V14 Z" fill="${R.lamba}"/><path d="M-100 -22 V-56 H80 V-22 Z" fill="#fff"/><path d="M-60 -76 L60 -110" stroke="#4E9A78" stroke-width="18" stroke-linecap="round"/></g>`, 'Öğrenciye')}
  ${kart(3, 720, R.safak, `<g transform="translate(873 1386)">${cay('g-cay', 0, 0, 1.15)}</g>`, 'Amcaya')}`);
