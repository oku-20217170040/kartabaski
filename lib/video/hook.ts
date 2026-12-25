// Hook: videonun ilk iki saniyesi. Kaydırmayı durduran hareket ve ilk kareden okunan iri yazı (saf, testli).
import { MAX_SCENES, MoveId, Plan, Scene, TextAnimId, newSceneId } from './model';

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
  { id: 'din-dur', move: 'kapak', text: 'Bir dakika durun', for: ['dini'], anim: 'sabit' },
  { id: 'din-ayet', move: 'siluet', text: 'Bugünün ayeti', for: ['dini'], anim: 'sabit' },
  { id: 'din-amin', move: 'kapak', text: 'Bu duaya âmin deyin', for: ['dini'], anim: 'sabit' },
  { id: 'din-gonder', move: 'dolly', text: 'Duasını bekleyen birine gönderin', for: ['dini'], anim: 'sabit' },
  { id: 'din-kalp', move: 'siluet', text: 'Kalbiniz daraldıysa', for: ['dini'], anim: 'sabit' },
  { id: 'din-cuma', move: 'tepeden', text: 'Hayırlı cumalar', for: ['dini'], anim: 'sabit' },
];

export const hookOf = (plan: Pick<Plan, 'scenes'>): Scene | null => (plan.scenes[0]?.hook ? plan.scenes[0] : null);

export const hookScene = (move: MoveId, text: string, anim: TextAnimId = 'buyu', id = newSceneId()): Scene =>
  ({ id, move, beats: 4, transition: 'kesme', text, place: 'dev', anim, hook: true });

/** Kurgunun açılışını değiştirir; `null` hook'u kaldırır. */
export function applyHook(plan: Plan, hook: Pick<Hook, 'move' | 'text' | 'anim'> | null): Plan {
  const rest = plan.scenes.filter((s) => !s.hook);
  if (!hook) return rest.length && rest.length !== plan.scenes.length ? { ...plan, scenes: rest } : plan;
  return { ...plan, scenes: [hookScene(hook.move, hook.text, hook.anim), ...rest].slice(0, MAX_SCENES) };
}
