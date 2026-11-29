// Videoyu tarayıcıdan doğrudan Cloudinary'ye yükler (sunucu yükleme yolu 10 MB ile sınırlı).
import type { BroadcastVideo } from '@/lib/social-broadcast-types';
import type { VideoUploadTicket } from '@/lib/social-video';

/** Tarayıcı dosyayı okuyabiliyorsa süresini verir; okuyamıyorsa null (süre yüklemeden sonra denetlenir). */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    const url = URL.createObjectURL(file);
    let timer = 0;
    const done = (value: number | null) => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(value);
    };
    timer = window.setTimeout(() => done(null), 8000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : null);
    el.onerror = () => done(null);
    el.src = url;
  });
}

export function uploadVideoFile(
  ticket: VideoUploadTicket,
  file: File,
  onProgress: (percent: number) => void,
): Promise<BroadcastVideo> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(ticket.fields)) form.append(key, value);
    form.append('file', file);

    // fetch yükleme ilerlemesi vermediği için XMLHttpRequest
    const xhr = new XMLHttpRequest();
    xhr.open('POST', ticket.url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error('Video yüklenemedi: bağlantı kesildi.'));
    xhr.onload = () => {
      let json: {
        public_id?: string;
        duration?: number;
        width?: number;
        height?: number;
        bytes?: number;
        error?: { message?: string };
      } = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        // gövde okunamadı: aşağıda genel hata verilir
      }
      if (xhr.status < 200 || xhr.status >= 300 || !json.public_id) {
        reject(new Error(`Video yüklenemedi: ${json.error?.message ?? `HTTP ${xhr.status}`}`));
        return;
      }
      if (!json.width || !json.height) {
        reject(new Error('Dosyada görüntü yok; bir video seçin.'));
        return;
      }
      resolve({
        publicId: json.public_id,
        duration: Number(json.duration) || 0,
        width: json.width,
        height: json.height,
        bytes: Number(json.bytes) || file.size,
      });
    };
    xhr.send(form);
  });
}
