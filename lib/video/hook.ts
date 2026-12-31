// Hook: videonun ilk iki saniyesi. Kaydırmayı durduran hareket ve ilk kareden okunan iri yazı (saf, testli).
import { MAX_SCENES, MAX_SECONDS, MIN_SECONDS, MoveId, Plan, Scene, TextAnimId, newSceneId } from './model';
import { hookBeats } from './zaman';

export type Occasion = 'genel' | 'hediye' | 'dogum' | 'sevgi' | 'aile' | 'is' | 'kahve' | 'taraftar' | 'dini';
export interface Hook { id: string; move: MoveId; text: string; for: Occasion[]; anim?: TextAnimId }

export const HOOKS: Hook[] = [
  { id: 'durun', move: 'carpma', text: 'Durun, buna bakın', for: ['genel', 'taraftar'] },
  { id: 'siradan', move: 'patlama', text: 'Sıradan kupaya veda', for: ['genel', 'kahve'] },
  { id: 'kimin', move: 'siluet', text: 'Bu kupa kimin?', for: ['genel', 'dogum', 'taraftar'] },
  { id: 'eski', move: 'savrul', text: 'Kupanız hâlâ düz mü?', for: ['genel', 'kahve'] },
  { id: 'yakin', move: 'detay', text: 'Yakından bakın', for: ['genel', 'is'] },
  { id: 'ne-alsam', move: 'patlama', text: 'Ne hediye alsam?', for: ['hediye', 'dogum', 'sevgi', 'aile'] },
  { id: 'fotograf', move: 'carpma', text: 'O fotoğraf telefonda kalmasın', for: ['hediye', 'sevgi', 'aile'] },
  { id: 'birine', move: 'siluet', text: 'Birine sürpriz var', for: ['hediye', 'dogum', 'sevgi', 'aile'] },
  { id: 'gosterin', move: 'firil', text: 'Bunu ona gösterin', for: ['hediye', 'sevgi', 'genel'] },
  { id: 'pasta', move: 'firil', text: 'Pasta tamam, ya hediye?', for: ['dogum'] },
  { id: 'bugun', move: 'carpma', text: 'Bugün kimin günü?', for: ['dogum'] },
  { id: 'soyleyemedim', move: 'siluet', text: 'Söyleyemedim, bastırdım', for: ['sevgi'] },
  { id: 'cicek', move: 'savrul', text: 'Çiçek solar, bu kalır', for: ['sevgi', 'aile'] },
  { id: 'emek', move: 'siluet', text: 'Hakkı ödenmez ama...', for: ['aile'] },
  { id: 'logo', move: 'carpma', text: 'Logonuz her masada', for: ['is'] },
  { id: 'ekip', move: 'patlama', text: 'Ekibiniz bunu sever', for: ['is'] },
  { id: 'ilk-yudum', move: 'tepeden', text: 'Günün ilk yudumu', for: ['kahve'] },
  { id: 'kahvesiz', move: 'carpma', text: 'Kahve içmeden konuşmayın', for: ['kahve'] },
  { id: 'nefes', move: 'carpma', text: 'Nefesinizi tutun', for: ['genel', 'hediye'] },
  { id: 'yagis', move: 'yagmur', text: 'Hava durumu: kupa yağışlı', for: ['genel', 'kahve'] },
  { id: 'etiket', move: 'firil', text: 'Etiketle, o anlar', for: ['hediye', 'genel'] },
  { id: 'alarm', move: 'tepeden', text: 'Alarmı erteleyenlere', for: ['kahve'] },
  { id: 'gun', move: 'siluet', text: 'O günü hatırla', for: ['sevgi'] },
  { id: 'mac', move: 'carpma', text: 'Maça hazır mısınız?', for: ['taraftar'] },
  { id: 'uc-saniye', move: 'carpma', text: '3 saniyede fikriniz değişecek', for: ['genel', 'hediye'] },
  { id: 'sonuna-kadar', move: 'patlama', text: 'Sonuna kadar izleyin', for: ['genel', 'hediye'] },
  { id: 'herkes-soruyor', move: 'firil', text: 'Bunu gören herkes soruyor', for: ['genel', 'is', 'kahve'] },
  { id: 'tek-detay', move: 'detay', text: 'Tek detay her şeyi değiştirir', for: ['genel', 'is'] },
  { id: 'ucuz-alma', move: 'savrul', text: 'Düz kupa almayın, bunu görün', for: ['genel', 'hediye'] },
  { id: 'hediye-bitti', move: 'patlama', text: 'Hediye aramayı bırakın', for: ['hediye', 'dogum', 'sevgi'] },
  { id: 'isminiz-nasil', move: 'siluet', text: 'İsminiz burada nasıl durur?', for: ['genel', 'hediye'] },
  { id: 'ofis-kayip', move: 'carpma', text: 'Ofiste kupası kaybolanlara', for: ['is', 'kahve'] },
  { id: 'kahvesiz-etiket', move: 'firil', text: 'Kahvesiz uyanamayanı etiketle', for: ['kahve', 'genel'] },
  { id: 'en-yakin', move: 'siluet', text: 'En yakın arkadaşına gönder', for: ['hediye', 'sevgi'] },
  { id: 'cicek-uc-gun', move: 'savrul', text: 'Çiçek 3 gün, bu ömür boyu', for: ['sevgi', 'aile', 'hediye'] },
  { id: 'din-dur', move: 'kapak', text: 'Bir dakika durun', for: ['dini'], anim: 'sabit' },
  { id: 'din-ayet', move: 'siluet', text: 'Bugünün sözü', for: ['dini'], anim: 'sabit' },
  { id: 'din-amin', move: 'kapak', text: 'Sessizce okuyun', for: ['dini'], anim: 'sabit' },
  { id: 'din-gonder', move: 'dolly', text: 'Birkaç saniye düşünün', for: ['dini'], anim: 'sabit' },
  { id: 'din-kalp', move: 'siluet', text: 'Kalbiniz daraldıysa', for: ['dini'], anim: 'sabit' },
  { id: 'din-cuma', move: 'tepeden', text: 'Hayırlı cumalar', for: ['dini'], anim: 'sabit' },
];

export const hookOf = (plan: Pick<Plan, 'scenes'>): Scene | null => (plan.scenes[0]?.hook ? plan.scenes[0] : null);

export const hookScene = (move: MoveId, text: string, anim: TextAnimId = 'buyu', id = newSceneId()): Scene =>
  ({ id, move, beats: 4, transition: 'kesme', text, place: 'dev', anim, hook: true });

/** Kurgunun açılışını değiştirir; `null` hook'u kaldırır. */
export function applyHook(plan: Plan, hook: Pick<Hook, 'move' | 'text' | 'anim'> | null): Plan {
  const rest = plan.scenes.filter((s) => !s.hook);
  if (plan.tempo && rest.length) {
    // Şarkıya göre kurulu taslakta açılış uzar ya da kısalırsa süre de değişir: öbür kesimler ölçüsünde kalır.
    const { tempo } = plan; const was = plan.scenes.filter((s) => s.hook).reduce((n, s) => n + s.beats, 0); const beats = hook ? hookBeats(hook.text, tempo) : 0;
    const seconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round((plan.seconds + ((beats - was) * 60) / tempo) * 100) / 100));
    return { ...plan, seconds, scenes: hook ? [{ ...hookScene(hook.move, hook.text, hook.anim), beats }, ...rest].slice(0, MAX_SCENES) : rest };
  }
  if (!hook) return rest.length && rest.length !== plan.scenes.length ? { ...plan, scenes: rest } : plan;
  return { ...plan, scenes: [hookScene(hook.move, hook.text, hook.anim), ...rest].slice(0, MAX_SCENES) };
}
