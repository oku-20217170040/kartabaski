#!/usr/bin/env bash
# Sunucu zamanlayıcısı (ubuntu crontab):
#   */30 4-21 * * *  bash /home/ubuntu/kartabaski/tools/sunucu/zamanlayici.sh cron    # otomasyon turu (TSİ 07:00-00:30)
#   */5  *    * * *  bash /home/ubuntu/kartabaski/tools/sunucu/zamanlayici.sh nobet   # site, disk ve yedek nöbeti
#   15   1    * * *  bash /home/ubuntu/kartabaski/tools/sunucu/zamanlayici.sh yedek   # veritabanı yedeği (TSİ 04:15)
# Anahtarlar .env'den okunur ve curl'e standart girdiden verilir (işlem listesinde görünmez).
set -uo pipefail

APP="${APP:-/home/ubuntu/kartabaski}"
HOST="${HOST:-www.kartabaski.com}"
STATE="${STATE:-/home/ubuntu/.kartabaski-nobet}"
LOG="${LOG:-/home/ubuntu/kartabaski-zamanlayici.log}"
DISK_LIMIT="${DISK_LIMIT:-85}"
CONTAINER="${CONTAINER:-kartabaski}"
DB_DIR="${DB_DIR:-/home/ubuntu/kartabaski-db}"
DB_KEEP="${DB_KEEP:-30}"
umask 077
mkdir -p "$STATE"

envval() {
  grep -E "^$1=" "$APP/.env" 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e "s/^[\"']//" -e "s/[\"']\$//"
}

note() {
  echo "$(date -u '+%F %T') $*" >> "$LOG"
  tail -n 500 "$LOG" > "$LOG.tmp" && mv "$LOG.tmp" "$LOG"
}

# Uygulamaya kenar sunucusu üzerinden, dış DNS'e bağlı kalmadan istek.
local_curl() { curl -sS --resolve "$HOST:443:127.0.0.1" "$@"; }

authed() {
  printf 'header = "Authorization: Bearer %s"\n' "$(envval CRON_SECRET)" | local_curl -K - "$@"
}

send() {
  local token chat
  token="$(envval TELEGRAM_BOT_TOKEN)"
  chat="$(cat "$STATE/hedef" 2>/dev/null)"
  [ -n "$chat" ] || chat="$(envval TELEGRAM_CHAT_ID)"
  if [ -z "$token" ] || [ -z "$chat" ]; then note "uyari gonderilemedi (bot bagli degil): $1"; return 1; fi
  printf 'url = "https://api.telegram.org/bot%s/sendMessage"\n' "$token" |
    curl -sS -m 20 -K - --data-urlencode "chat_id=$chat" --data-urlencode "text=$1" | grep -q '"ok":true'
}

run_cron() {
  exec 9>"$STATE/cron.kilit"
  flock -n 9 || { note "cron: onceki tur suruyor"; return 0; }
  local code
  code="$(authed -m 290 -o "$STATE/cron.json" -w '%{http_code}' "https://$HOST/api/cron/main")"
  note "cron: HTTP $code"
}

# Veritabanı yedeği: uygulama kapsayıcısında alınır, aynı kapsayıcıda okunarak denetlenir.
run_backup() {
  local file tmp summary old
  mkdir -p "$DB_DIR" && chmod 700 "$DB_DIR"
  file="$DB_DIR/db-$(date -u +%Y%m%d-%H%M%S).json.gz"
  tmp="$file.yarim"
  if sudo -n docker exec "$CONTAINER" node -e "$(cat "$APP/tools/sunucu/yedek.js")" > "$tmp" 2>> "$LOG" &&
     summary="$(sudo -n docker exec -i "$CONTAINER" node -e "$(cat "$APP/tools/sunucu/geri-yukle.js")" -- --dogrula < "$tmp" 2>> "$LOG")"; then
    mv "$tmp" "$file"
    note "yedek: $(basename "$file") $(du -h "$file" | cut -f1) ($summary)"
    # Yalnız en yeni DB_KEEP yedek kalır.
    ls -1t "$DB_DIR"/db-*.json.gz | tail -n +$((DB_KEEP + 1)) | while read -r old; do rm -f -- "$old"; done
  else
    rm -f -- "$tmp"
    note "yedek: BASARISIZ"
    send "Veritabanı yedeği alınamadı. Sunucu kaydı: $LOG"
    return 1
  fi
}

run_watch() {
  local code fails today used
  code="$(local_curl -o /dev/null -m 20 -w '%{http_code}' "https://$HOST/robots.txt" 2>/dev/null)"
  if [ "$code" = "200" ]; then
    rm -f "$STATE/hata"
    if [ -f "$STATE/ariza" ] && send "Site yeniden açık: https://$HOST"; then rm -f "$STATE/ariza"; fi
    # Grup kimliği saklanır: site kapalıyken de uyarı gidebilsin.
    local chat
    chat="$(authed -m 20 -f "https://$HOST/api/bot" 2>/dev/null | tr -d '[:space:]')"
    [[ "$chat" =~ ^-?[0-9]+$ ]] && printf '%s' "$chat" > "$STATE/hedef"
  else
    fails=$(( $(cat "$STATE/hata" 2>/dev/null || echo 0) + 1 ))
    echo "$fails" > "$STATE/hata"
    note "nobet: site yanit vermiyor (HTTP $code, $fails. kez)"
    # Tek seferlik takılma uyarı sayılmaz.
    if [ "$fails" -ge 2 ] && [ ! -f "$STATE/ariza" ]; then
      send "Site açılmıyor (HTTP $code). Adres: https://$HOST" && touch "$STATE/ariza"
    fi
  fi

  today="$(date -u +%F)"
  used="$(df --output=pcent / | tail -1 | tr -dc '0-9')"
  if [ "${used:-0}" -ge "$DISK_LIMIT" ] && [ "$(cat "$STATE/disk" 2>/dev/null)" != "$today" ]; then
    send "Sunucu diski %$used dolu." && echo "$today" > "$STATE/disk"
  fi

  # 36 saattir yeni yedek yoksa (zamanlayıcı hiç çalışmasa da) günde bir uyarılır.
  if [ -d "$DB_DIR" ] && [ -z "$(find "$DB_DIR" -name 'db-*.json.gz' -mmin -2160 -print -quit)" ] &&
     [ "$(cat "$STATE/yedek" 2>/dev/null)" != "$today" ]; then
    send "Veritabanının 36 saattir yeni yedeği yok." && echo "$today" > "$STATE/yedek"
  fi
}

case "${1:-}" in
  cron) run_cron ;;
  nobet) run_watch ;;
  yedek) run_backup ;;
  *) echo "kullanim: $0 cron|nobet|yedek" >&2; exit 2 ;;
esac
