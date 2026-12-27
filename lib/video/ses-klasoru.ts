import 'server-only';
import { open, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { FOLDER_ID_RE, FolderSong } from './kurgu/muzik';
import { mp3Seconds } from './mp3-kes';

const DIR = join(process.cwd(), 'data', 'ilahi-ses');
const known = new Map<string, FolderSong>();

/** Klasördeki MP3'ler ve süreleri; süre dosyanın başından okunur ve dosya değişmedikçe saklanır. */
export async function readFolderSongs(): Promise<FolderSong[]> {
  const files = (await readdir(DIR).catch(() => [] as string[])).filter((f) => f.endsWith('.mp3') && FOLDER_ID_RE.test(f.slice(0, -4)));
  const songs = await Promise.all(files.map(async (f) => {
    try {
      const path = join(DIR, f); const { size, mtimeMs } = await stat(path); const key = `${f}:${size}:${mtimeMs}`;
      const had = known.get(key);
      if (had) return had;
      const file = await open(path);
      try {
        // Kapak resmi başta olabilir: önce etiketin boyu, sonra ilk çerçeve okunur.
        const tag = Buffer.alloc(10); await file.read(tag, 0, 10, 0);
        const skip = tag.toString('latin1', 0, 3) === 'ID3' ? 10 + ((tag[6] & 127) << 21 | (tag[7] & 127) << 14 | (tag[8] & 127) << 7 | (tag[9] & 127)) : 0;
        const head = Buffer.alloc(8192); await file.read(head, 0, head.length, skip);
        const song = { id: f.slice(0, -4), sure: Math.round(mp3Seconds(head, size - skip)) };
        if (song.sure > 0) known.set(key, song);
        return song;
      } finally { await file.close(); }
    } catch { return null; }
  }));
  return songs.filter((s): s is FolderSong => Boolean(s && s.sure > 0)).sort((a, b) => a.id.localeCompare(b.id));
}
