// lib/mug3d.ts içindeki kulp çizgilerini (gerçek ölçüye getirilmiş) model.py için JSON olarak yazar.
const { MUG_MODELS } = await import('../../lib/mug3d.ts');

console.log(JSON.stringify(Object.fromEntries(Object.entries(MUG_MODELS).map(([id, m]) => [
  id, { finish: m.finish, band: m.band ?? null, radius: m.radius, tubes: m.tubes, height: m.height, lid: m.lid ?? null },
]))));
