import { addTrackAction, createMusicUploadAction } from '@/lib/actions-video';
import type { Track } from '@/lib/video/muzikler';

/** Müziği tarayıcıdan doğrudan Cloudinary'ye yükler ve kitaplığa yazar. */
export async function uploadTrack(file: File, track: Track, onProgress: (percent: number) => void) {
  const ticket = await createMusicUploadAction();
  const publicId = await new Promise<string>((ok, no) => {
    const form = new FormData();
    Object.entries(ticket.fields).forEach(([k, v]) => form.append(k, v));
    form.append('file', file);
    const xhr = new XMLHttpRequest();
    xhr.open('POST', ticket.url);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onerror = () => no(new Error('Müzik yüklenemedi: bağlantı kesildi.'));
    xhr.onload = () => {
      const id = (() => { try { return JSON.parse(xhr.responseText).public_id as unknown; } catch { return null; } })();
      if (xhr.status === 200 && typeof id === 'string') ok(id); else no(new Error(`Müzik yüklenemedi (${xhr.status}).`));
    };
    xhr.send(form);
  });
  return addTrackAction({ ad: track.ad, publicId, sure: Math.round(track.sure) });
}
