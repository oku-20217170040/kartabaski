#!/usr/bin/env bash
# GitHub'daki "Yayınla" düğmesinin sunucu ucu. Sunucuda ~/kartabaski-yayinla.sh olarak durur
# (tools/yayin/anahtar-kur.sh kopyalar); yayın anahtarı yalnız bu dosyayı çalıştırabilir.
# Kod standart girdiden tar olarak gelir. .env ve docker-compose.yml sunucudaki haliyle kalır:
# compose dosyasını değiştiren yayın elle yapılır (docs/YAYIN.md).
set -euo pipefail

exec 9>/tmp/kartabaski-yayin.lock
flock -n 9 || { echo "Başka bir yayın sürüyor."; exit 1; }
cd "$HOME/kartabaski"

ONCEKI="kartabaski-kartabaski:onceki-$(date +%Y%m%d-%H%M%S)"
sudo docker tag kartabaski-kartabaski:latest "$ONCEKI"
echo "Geri dönüş imajı: $ONCEKI"

tar -x --exclude=.env --exclude=docker-compose.yml
sudo docker compose up -d --build </dev/null

for _ in $(seq 1 36); do
  durum=$(sudo docker inspect -f '{{.State.Health.Status}}' kartabaski)
  if [ "$durum" = healthy ]; then echo "Yayında, konteyner sağlıklı."; exit 0; fi
  sleep 5
done
echo "Konteyner sağlıklı olmadı. Geri dönüş: docs/YAYIN.md"
exit 1
