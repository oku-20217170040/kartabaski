/** @jest-environment node */
jest.mock('server-only', () => ({}));
jest.mock('@/lib/firebase-admin', () => ({ adminDb: {} }));

import crypto from 'crypto';
import { createVideoSource, createVideoUploadTicket, waitForVideo } from '@/lib/social-video';
import {
  MAX_VIDEO_BYTES,
  VIDEO_LIGHT,
  formatDuration,
  isVideoFile,
  sanitizeBroadcastVideo,
  videoFileProblem,
  videoUrl,
} from '@/lib/social-video-utils';

const video = { publicId: 'karta-baski/video/klip', duration: 30, width: 1080, height: 1920, bytes: 100 };

const response = (status: number, bytes: number, type = 'video/mp4') => ({
  ok: status === 200,
  status,
  headers: new Headers({ 'content-type': type, 'content-length': String(bytes) }),
  arrayBuffer: async () => new Uint8Array(bytes > 100 ? 4 : bytes).buffer,
});

const realFetch = global.fetch;
const realEnv = { ...process.env };
afterEach(() => {
  global.fetch = realFetch;
  process.env = { ...realEnv };
});

describe('video yardımcıları', () => {
  it('dosya türünü ve boyutunu denetler', () => {
    expect(isVideoFile({ name: 'a.MOV', type: '' })).toBe(true);
    expect(isVideoFile({ name: 'a.jpg', type: 'image/jpeg' })).toBe(false);
    expect(videoFileProblem({ name: 'a.mp4', type: 'video/mp4', size: 1000 })).toBeNull();
    expect(videoFileProblem({ name: 'a.avi', type: 'video/x-msvideo', size: 1000 })).toContain('MP4');
    expect(videoFileProblem({ name: 'a.mp4', type: 'video/mp4', size: MAX_VIDEO_BYTES + 1 })).toContain('100 MB');
  });

  it('yalnız video klasöründeki, süresi uygun kaydı kabul eder', () => {
    expect(sanitizeBroadcastVideo(video)).toEqual(video);
    expect(sanitizeBroadcastVideo({ ...video, publicId: 'karta-baski/video/../x' })).toBeUndefined();
    expect(sanitizeBroadcastVideo({ ...video, duration: 2 })).toBeUndefined();
    expect(sanitizeBroadcastVideo({ ...video, duration: 'uzun' })).toBeUndefined();
    expect(sanitizeBroadcastVideo(undefined)).toBeUndefined();
  });

  it('süreyi dakika:saniye yazar', () => {
    expect(formatDuration(75.4)).toBe('1:15');
    expect(formatDuration(9)).toBe('0:09');
  });
});

describe('createVideoUploadTicket', () => {
  it('bütün parametreleri imzalar ve gizli anahtarı dışarı vermez', () => {
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME = 'bulut';
    process.env.CLOUDINARY_API_KEY = 'anahtar';
    process.env.CLOUDINARY_API_SECRET = 'gizli-deger';
    const ticket = createVideoUploadTicket(1_700_000_000_000);
    expect(ticket.url).toBe('https://api.cloudinary.com/v1_1/bulut/video/upload');
    const { signature, api_key: apiKey, ...signed } = ticket.fields;
    expect(apiKey).toBe('anahtar');
    expect(signed.folder).toBe('karta-baski/video');
    const text = Object.keys(signed).sort().map((k) => `${k}=${signed[k]}`).join('&');
    expect(signature).toBe(crypto.createHash('sha256').update(`${text}gizli-deger`).digest('hex'));
    expect(JSON.stringify(ticket)).not.toContain('gizli-deger');
  });
});

describe('hazır video', () => {
  it('423 dönerken bekler, 200 olunca boyutu verir', async () => {
    const fetchMock = jest.fn().mockResolvedValueOnce(response(423, 0)).mockResolvedValueOnce(response(200, 2048));
    global.fetch = fetchMock as unknown as typeof fetch;
    await expect(waitForVideo('https://x/v.mp4', 3, 1)).resolves.toEqual({ url: 'https://x/v.mp4', bytes: 2048 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('hazır olmazsa durum koduyla Türkçe hata verir', async () => {
    global.fetch = jest.fn().mockResolvedValue(response(423, 0)) as unknown as typeof fetch;
    await expect(waitForVideo('https://x/v.mp4', 2, 1)).rejects.toThrow('Video hazırlanamadı (423)');
  });

  it('boyut bildirilmezse ana sürümü indirip ölçer, sığıyorsa onu kullanır', async () => {
    const fetchMock = jest.fn(async (_url: string, init?: RequestInit) =>
      response(200, init?.method === 'HEAD' ? 0 : 30));
    global.fetch = fetchMock as unknown as typeof fetch;
    const data = await createVideoSource(video).file(50);
    expect(data.length).toBe(30);
    expect(fetchMock.mock.calls.every(([url]) => url === videoUrl(video.publicId))).toBe(true);
  });

  it('sınıra sığmayan ana sürüm yerine küçük sürümü indirir', async () => {
    const fetchMock = jest.fn(async (url: string) => response(200, url.includes(VIDEO_LIGHT) ? 40 : 90));
    global.fetch = fetchMock as unknown as typeof fetch;
    const data = await createVideoSource(video).file(50);
    expect(data.length).toBe(40);
    expect(fetchMock.mock.calls.at(-1)?.[0]).toBe(videoUrl(video.publicId, VIDEO_LIGHT));
  });
});
