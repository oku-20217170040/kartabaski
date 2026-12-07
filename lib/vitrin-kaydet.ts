// Açılış ekranındaki fotoğraflı tasarımı cihaza yazar; sepet ve tasarım ekranı aynı biçimi okur.
import { saveFile } from './cart-files';
import { prepareUpload } from './siparis-client';
import { layersText, wantsCut } from './tasarim/model';
import { HeroDesign, HeroSide, compactSide } from './vitrin-tasarim';

async function savedSide(side: HeroSide) {
  const kept = compactSide(side);
  const photos: string[] = [];
  for (const p of kept.photos) photos.push(await saveFile(await prepareUpload(p.file)));
  return { photos, layers: kept.layers, text: layersText(kept.layers) || undefined, removeBg: wantsCut(kept.layers) || undefined };
}

export const savedDesign = async (d: HeroDesign) => ({
  front: await savedSide(d.front),
  back: d.back.layers.length ? await savedSide(d.back) : undefined,
});
