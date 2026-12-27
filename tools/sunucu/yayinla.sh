#!/usr/bin/env bash
# GitHub'daki "Yayınla" düğmesinin sunucu ucu. Sunucuda ~/kartabaski-yayinla.sh olarak durur
# (tools/yayin/anahtar-kur.sh kopyalar); yayın anahtarı yalnız bu dosyayı çalıştırabilir.
# Kod standart girdiden tar olarak gelir. .env ve docker-compose.yml sunucudaki haliyle kalır:
# compose dosyasını değiştiren yayın elle yapılır (docs/YAYIN.md).
# Depodan silinen dosyalar sunucudan da silinir: yalnız önceki yayının listesinde (~/kartabaski-yayin.liste)
# olup yeni pakette olmayanlar. Listede olmayan, sunucuda elle duran hiçbir şeye dokunulmaz.
set -euo pipefail
export LC_ALL=C
LISTE="$HOME/kartabaski-yayin.liste"

exec 9>/tmp/kartabaski-yayin.lock
flock -n 9 || { echo "Başka bir yayın sürüyor."; exit 1; }
cd "$HOME/kartabaski"

# Paket önce bütünüyle alınır: yarım gelen paket hiçbir dosyayı sildirmesin.
gecici=$(mktemp -d)
trap 'rm -rf "$gecici"' EXIT
cat > "$gecici/paket.tar"
# tar, blok sınırında kesilmiş arşivi hatasız okur: sondaki sıfır blokları ve kayıt boyu da denetlenir.
if (( $(wc -c < "$gecici/paket.tar") % 10240 )) ||
  ! cmp -s <(tail -c 1024 "$gecici/paket.tar") <(head -c 1024 /dev/zero); then
  echo "Paket eksik: hiçbir şey değiştirilmedi."
  exit 1
fi
tar -tf "$gecici/paket.tar" --quoting-style=literal | sed '/\/$/d' | sort -u > "$gecici/yeni"
if ! grep -qx package.json "$gecici/yeni" || ! grep -qx tools/sunucu/yayinla.sh "$gecici/yeni"; then
  echo "Paket eksik: hiçbir şey değiştirilmedi."
  exit 1
fi

ONCEKI="kartabaski-kartabaski:onceki-$(date +%Y%m%d-%H%M%S)"
sudo docker tag kartabaski-kartabaski:latest "$ONCEKI"
echo "Geri dönüş imajı: $ONCEKI"

if [ -f "$LISTE" ]; then
  sort -u "$LISTE" > "$gecici/eski"
  comm -23 "$gecici/eski" "$gecici/yeni" > "$gecici/silinen"
  sayi=0
  while IFS= read -r dosya; do
    case "$dosya" in
      '' | /* | ../* | */../* | .env* | */.env* | data/* | docker-compose.yml) continue ;;
    esac
    [ -f "$dosya" ] || [ -L "$dosya" ] || continue
    rm -f -- "$dosya"
    echo "Silindi (depoda yok): $dosya"
    sayi=$((sayi + 1))
    # Boşalan klasörler de kalkar; içinde bir şey kalan klasöre dokunulmaz.
    klasor=$(dirname -- "$dosya")
    while [ "$klasor" != . ] && rmdir -- "$klasor" 2>/dev/null; do klasor=$(dirname -- "$klasor"); done
  done < "$gecici/silinen"
  echo "Depodan silinen $sayi dosya sunucudan kaldırıldı."
  # Açma yarıda kalırsa iki yayının dosyaları da listede kalsın.
  sort -u "$gecici/eski" "$gecici/yeni" > "$LISTE"
else
  echo "Önceki yayının listesi yok: bu kez dosya silinmiyor."
fi

tar -xf "$gecici/paket.tar" --exclude=.env --exclude=docker-compose.yml
cp "$gecici/yeni" "$LISTE"
sudo docker compose up -d --build </dev/null

for _ in $(seq 1 36); do
  durum=$(sudo docker inspect -f '{{.State.Health.Status}}' kartabaski)
  if [ "$durum" = healthy ]; then echo "Yayında, konteyner sağlıklı."; exit 0; fi
  sleep 5
done
echo "Konteyner sağlıklı olmadı. Geri dönüş: docs/YAYIN.md"
exit 1
