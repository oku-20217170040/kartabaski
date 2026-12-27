// MP3'ten yeniden kodlamadan bölüm kesme: çerçeve başlıkları okunur, istenen süreye düşen çerçeveler aynen verilir (saf, testli).

const RATES = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 2.5: [11025, 12000, 8000] } as const;
const KBPS_1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const KBPS_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];

/** Layer III çerçevesinin bayt uzunluğu ve süresi; başlık değilse null. */
function frameAt(b: Uint8Array, i: number): { size: number; seconds: number } | null {
  if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0 || ((b[i + 1] >> 1) & 3) !== 1) return null;
  const v = (b[i + 1] >> 3) & 3;
  if (v === 1) return null;
  const version = v === 3 ? 1 : v === 2 ? 2 : 2.5;
  const kbps = (version === 1 ? KBPS_1 : KBPS_2)[b[i + 2] >> 4];
  const rate = RATES[version][(b[i + 2] >> 2) & 3];
  if (!kbps || !rate) return null;
  const samples = version === 1 ? 1152 : 576;
  return { size: Math.floor((samples / 8) * kbps * 1000 / rate) + ((b[i + 2] >> 1) & 1), seconds: samples / rate };
}

/** Baştaki ID3 etiketinin (kapak resmi buradadır) bayt uzunluğu. */
const tagSize = (b: Uint8Array) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33 ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | (b[9] & 127)) : 0);

/** Çerçeveler önceki çerçevenin baytlarını kullanabilir; bölüm biraz erken başlar ki ilk nota bozulmasın. */
const LEAD = 0.15;

/** `from` saniyesinden `seconds` uzunluğunda bölüm. `start` bölümün gerçekte başladığı saniyedir. Okunamazsa null. */
export function cutMp3(b: Uint8Array, from: number, seconds: number): { bytes: Uint8Array; start: number } | null {
  let i = tagSize(b); let t = 0; let a = -1; let start = 0;
  const first = Math.max(0, from - LEAD); const last = from + seconds;
  while (i < b.length && t < last) {
    const f = frameAt(b, i);
    // Bozuk baytta bir sonraki başlık aranır; arkasından gelen çerçeve de tutmalıdır.
    if (!f || (i + f.size + 4 <= b.length && !frameAt(b, i + f.size))) { i += 1; continue; }
    if (a < 0 && t + f.seconds > first) { a = i; start = t; }
    i += f.size; t += f.seconds;
  }
  return a < 0 ? null : { bytes: b.subarray(a, Math.min(i, b.length)), start };
}

/** Dosyanın süresi: baştaki çerçeve ve varsa Xing / Info başlığındaki çerçeve sayısı; yoksa sabit bit hızından. `head` dosyanın başıdır. */
export function mp3Seconds(head: Uint8Array, size: number): number {
  let i = tagSize(head);
  while (i < head.length && !frameAt(head, i)) i += 1;
  const f = frameAt(head, i);
  if (!f) return 0;
  for (let k = i + 4; k < Math.min(head.length - 12, i + 64); k += 1) {
    const mark = String.fromCharCode(head[k], head[k + 1], head[k + 2], head[k + 3]);
    if ((mark === 'Xing' || mark === 'Info') && head[k + 7] & 1) return ((head[k + 8] << 24 | head[k + 9] << 16 | head[k + 10] << 8 | head[k + 11]) >>> 0) * f.seconds;
  }
  return ((size - i) / f.size) * f.seconds;
}
