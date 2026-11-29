# Yayın (Oracle sunucusu, Docker)

Vercel Hobby planı 11 Kasım 2026'da kota aşımı yüzünden durduruldu; site Oracle Cloud'daki ortak sunucuya taşındı. Genel düzen ve komutlar: `umit-spot/docs/SUNUCU.md`.

- Sunucu klasörü: `~/kartabaski`, konteyner `kartabaski` (ağ `web`), iç adres `kartabaski:3000`.
- Derleme: `Dockerfile` (Node 24, Next 14 standalone, `sharp`; `DOCKER_BUILD=1` iken `output: 'standalone'`). `.env` sunucuda (yerel `.env.local` kopyası), `NEXT_PUBLIC_*` derleme anında gömülür.
- Canlı adres: https://www.kartabaski.com (13 Kas 2026'da yayına alındı; `kartabaski.com` → www'ye 301). Porkbun DNS (serhatsatici hesabı): apex A → 132.145.224.255, `www` CNAME → `kartabaski.com`. Caddy dosyası `~/edge/sites/kartabaski.caddy`. Geçici sslip.io adresi hâlâ çalışır (noindex). MX/SPF kayıtlarına dokunma.
- Veri Firebase (`kartabaski-fcf0e`) ve Cloudinary'de; sunucuda yalnız veritabanı yedekleri durur (aşağıda).
- Güncelleme: `git archive HEAD | ssh … 'tar -x -C ~/kartabaski'` sonra `sudo docker compose up -d --build`.
- `railway.toml` eski seçenek olarak duruyor, kullanılmıyor.

## Veritabanı yedeği

- Her gece 01:15 UTC (TSİ 04:15): `tools/sunucu/zamanlayici.sh yedek` bütün Firestore koleksiyonlarını `~/kartabaski-db/db-<tarih>.json.gz` dosyasına yazar (klasör 700, dosya 600), dosyayı okuyup denetler; son 30 yedek kalır. Alınamazsa ve 36 saattir yeni yedek yoksa Telegram uyarısı gider.
- Yedekte **yok**: Cloudinary'deki görseller ve videolar, Firebase Auth hesapları, sunucudaki `.env`. Sosyal hesap erişim anahtarları bilerek yazılmaz.
- Yedekte müşteri bilgisi vardır: dosya sunucudan dışarı gerekmedikçe alınmaz, depoya konmaz. Silinen bir kayıt en çok 30 gün yedeklerde kalır.
- Elle yedek: `bash ~/kartabaski/tools/sunucu/zamanlayici.sh yedek`

### Geri yükleme

`--uygula` yazılmadıkça hiçbir şey yazılmaz; önce deneme çıktısını okuyun. `~/kartabaski` içinde:

```bash
F=~/kartabaski-db/db-20261129-035350.json.gz   # kullanılacak yedek
# Canlıyla farkı gör (koleksiyon ya da tek belge)
sudo docker exec -i kartabaski node -e "$(cat tools/sunucu/geri-yukle.js)" -- products < "$F"
# Yalnız o belgeyi geri yaz
sudo docker exec -i kartabaski node -e "$(cat tools/sunucu/geri-yukle.js)" -- products/BELGE_KIMLIGI --uygula < "$F"
```

Geri yükleme yedekteki belgeyi bütün olarak yazar; yedekten sonra eklenen belgeler silinmez. Gizli alanlarda canlıdaki değer korunur; belge canlıda yoksa o hesap yeniden bağlanır. Sonrasında sitede görünmesi için önbelleğin yenilenmesi (en çok 1 saat) ya da panelden bir kayıt gerekebilir.
