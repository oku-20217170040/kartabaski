// Projeler ve eklenen dosyalar yalnız bu cihazda durur (IndexedDB). Safari için Blob yerine ham veri + tür yazılır.
import { newId } from '@/lib/cart-files';
import { Project, isProject, mediaOf } from '@/lib/video/kurgu/proje';

type Store = 'medya' | 'proje' | 'kapak';
export interface MediaRow { data: ArrayBuffer; type: string; name: string; at: number }

let job: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  job ??= new Promise((ok, no) => {
    const req = indexedDB.open('karta-kurgu', 1);
    req.onupgradeneeded = () => { (['medya', 'proje', 'kapak'] as const).forEach((s) => req.result.createObjectStore(s)); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  job.catch(() => { job = null; });
  return job;
}
async function run<T>(store: Store, mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction(store, mode); const req = act(tx.objectStore(store));
    tx.oncomplete = () => ok(req ? req.result : undefined);
    tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error);
  });
}

/** Kayda daha yazılmamış ya da az önce okunmuş dosyalar bellekten gelir. */
const recent = new Map<string, File>();
/** Yer dolarsa hata verir; ekran kullanıcıya söyler. */
export async function putMedia(file: File): Promise<string> {
  const id = newId();
  const data = await file.arrayBuffer();
  await run('medya', 'readwrite', (s) => s.put({ data, type: file.type, name: file.name, at: Date.now() } satisfies MediaRow, id));
  recent.set(id, file);
  return id;
}
export async function getMedia(id: string): Promise<File | null> {
  const had = recent.get(id);
  if (had) return had;
  const row = await run<MediaRow>('medya', 'readonly', (s) => s.get(id));
  if (!row) return null;
  const file = new File([row.data], row.name, { type: row.type });
  recent.set(id, file);
  return file;
}

export const saveProject = (p: Project) => run('proje', 'readwrite', (s) => s.put(p, p.id));
/** Taslak listesinin küçük resmi. */
export const saveThumb = (id: string, dataUrl: string) => run('kapak', 'readwrite', (s) => s.put(dataUrl, id));

export interface Draft { project: Project; thumb: string }
export async function listProjects(): Promise<Draft[]> {
  const [rows, keys, thumbs] = await Promise.all([
    run<unknown[]>('proje', 'readonly', (s) => s.getAll()),
    run<IDBValidKey[]>('kapak', 'readonly', (s) => s.getAllKeys()),
    run<string[]>('kapak', 'readonly', (s) => s.getAll()),
  ]);
  const thumb = new Map((keys ?? []).map((k, i) => [String(k), thumbs?.[i] ?? '']));
  return (rows ?? []).filter(isProject).sort((a, b) => b.updatedAt - a.updatedAt).map((project) => ({ project, thumb: thumb.get(project.id) ?? '' }));
}

/** Projeyi ve başka projede kullanılmayan dosyalarını siler. */
export async function deleteProject(id: string): Promise<void> {
  await Promise.all([run('proje', 'readwrite', (s) => s.delete(id)), run('kapak', 'readwrite', (s) => s.delete(id))]);
  await sweep();
}

/** Bir günden eski ve hiçbir projede geçmeyen dosyalar temizlenir (geri alma için yeni olanlar kalır). */
const GRACE = 24 * 3600 * 1000;
export async function sweep(): Promise<void> {
  const used = new Set((await listProjects()).flatMap((d) => mediaOf(d.project)));
  const db = await open();
  await new Promise<void>((ok, no) => {
    const tx = db.transaction('medya', 'readwrite'); const req = tx.objectStore('medya').openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (!c) return;
      const id = String(c.key);
      if (!used.has(id) && !recent.has(id) && Date.now() - ((c.value as MediaRow).at ?? 0) > GRACE) c.delete();
      c.continue();
    };
    tx.oncomplete = () => ok(); tx.onerror = () => no(tx.error);
  });
}
