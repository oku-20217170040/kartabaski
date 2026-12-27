# Yayın (Oracle sunucusu, Docker)

Vercel Hobby planı 11 Kasım 2026'da kota aşımı yüzünden durduruldu; site Oracle Cloud'daki ortak sunucuya taşındı. Genel düzen ve komutlar: `umit-spot/docs/SUNUCU.md`.

- Sunucu klasörü: `~/kartabaski`, konteyner `kartabaski` (ağ `web`), iç adres `kartabaski:3000`.
- Derleme: `Dockerfile` (Node 24, Next 14 standalone, `sharp`; `DOCKER_BUILD=1` iken `output: 'standalone'`). `.env` sunucuda (yerel `.env.local` kopyası), `NEXT_PUBLIC_*` derleme anında gömülür.
- Canlı adres: https://www.kartabaski.com (13 Kas 2026'da yayına alındı; `kartabaski.com` → www'ye 301). Porkbun DNS (serhatsatici hesabı): apex A → 132.145.224.255, `www` CNAME → `kartabaski.com`. Caddy dosyası `~/edge/sites/kartabaski.caddy`. Geçici sslip.io adresi hâlâ çalışır (noindex). MX/SPF kayıtlarına dokunma.
- Veri Firebase (`kartabaski-fcf0e`) ve Cloudinary'de; sunucuda yalnız veritabanı yedekleri durur (aşağıda).
- Güncelleme: **Yayınla** düğmesi (aşağıda). Elle: `git archive HEAD | ssh … 'tar -x -C ~/kartabaski'` sonra `sudo docker compose up -d --build`. Elle yol dosya silmez ve yayın listesini güncellemez: listedeki bir dosyayı sonraki Yayınla kaldırır; yalnız elle gönderilip Yayınla görmeden depodan silinen dosya sunucudan elle silinir.
- `railway.toml` eski seçenek olarak duruyor, kullanılmıyor.

## Yayınla düğmesi (GitHub Actions)

- GitHub > **Actions > Yayınla > Run workflow** (dal: `main`). Telefondan ya da bulut oturumundan da çalışır. Kendiliğinden yayın yoktur.
- Kurulum, bir kez, sunucu anahtarı olan bilgisayarda: `bash tools/yayin/anahtar-kur.sh`. Ayrı bir anahtar üretir; sunucuda yalnız `~/kartabaski-yayinla.sh` betiğini çalıştırabilir, gizli yarısı GitHub'da `YAYIN_SSH_ANAHTARI` olarak durur.
- **Silinen dosyalar:** depodan silinen (ya da adı değişen) dosya sunucudan da silinir. Betik her yayının dosya listesini `~/kartabaski-yayin.liste` dosyasında tutar ve yalnız o listede olup yeni pakette olmayanları kaldırır. `.env*`, `data/`, `docker-compose.yml` ve sunucuda elle duran (depoda hiç izlenmemiş) her şey kalır. Silinen her dosya yayın günlüğünde yazar. Paket yarım gelirse hiçbir şey değişmez.
  - İlk kurulum: `anahtar-kur.sh` sunucuda liste yoksa depo geçmişinden bir liste yazar; sonraki ilk yayın geçmişte silinip sunucuda kalmış dosyaları da kaldırır. Liste silinirse o yayında hiçbir dosya silinmez.
- `.env` ve `docker-compose.yml` bu yolla değişmez: ikisinden biri değişecekse yayın elle yapılır. `tools/sunucu/yayinla.sh` değişirse kurulum komutu güncel `main` üzerinde yeniden çalıştırılır (birleştirmek tek başına sunucudaki betiği değiştirmez).
- Depoya yazma yetkisi olan herkes bu düğmeyle sunucuda kod çalıştırabilir: yazma yetkisi vermeden önce bunu düşünün.
- Geri dönüş: her yayın öncesi imaj `kartabaski-kartabaski:onceki-<tarih-saat>` adıyla etiketlenir (günlükte yazar). Sunucuda: `sudo docker tag <o ad> kartabaski-kartabaski:latest && cd ~/kartabaski && sudo docker compose up -d`.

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
