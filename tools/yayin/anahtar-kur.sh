#!/usr/bin/env bash
# Bir kez, site sahibinin bilgisayarında çalıştırılır. "Yayınla" düğmesi için ayrı bir SSH anahtarı üretir:
# açık yarısını sunucuya (yalnız yayın betiğini çalıştırabilecek şekilde), gizli yarısını GitHub'ın
# gizli alanına koyar. Anahtar bu bilgisayarda saklanmaz. Yeniden çalıştırmak anahtarı yeniler.
set -euo pipefail
cd "$(dirname "$0")/../.."

DEPO=oku-20217170040/kartabaski
SUNUCU=(ssh -i "$HOME/.ssh/umit_spot_oracle" ubuntu@132.145.224.255)

gh auth status >/dev/null
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
ssh-keygen -q -t ed25519 -N "" -C kartabaski-yayin -f "$d/anahtar"

echo "1/3 Yayın betiği sunucuya kopyalanıyor"
tr -d '\r' < tools/sunucu/yayinla.sh | "${SUNUCU[@]}" 'cat > ~/kartabaski-yayinla.sh && chmod 700 ~/kartabaski-yayinla.sh'

# Sunucuda yayın listesi yoksa depoda bugüne kadar izlenmiş bütün dosyalarla başlatılır:
# ilk yayın, geçmişte silinip sunucuda kalmış dosyaları da kaldırır.
git -c core.quotepath=false log --no-renames --name-only --format= HEAD | sed '/^$/d' | LC_ALL=C sort -u |
  "${SUNUCU[@]}" 'if [ -f ~/kartabaski-yayin.liste ]; then cat >/dev/null; else cat > ~/kartabaski-yayin.liste; fi'

echo "2/3 Açık anahtar sunucuya ekleniyor"
printf 'restrict,command="/home/ubuntu/kartabaski-yayinla.sh" %s\n' "$(cat "$d/anahtar.pub")" |
  "${SUNUCU[@]}" 'cd ~/.ssh && cp authorized_keys authorized_keys.yedek && sed -i -e "/ kartabaski-yayin$/d" -e "\$a\\" authorized_keys && cat >> authorized_keys'

echo "3/3 Gizli anahtar GitHub'a kaydediliyor"
gh secret set YAYIN_SSH_ANAHTARI --repo "$DEPO" < "$d/anahtar"

echo "Tamam. GitHub > Actions > Yayınla > Run workflow ile yayınlayabilirsiniz."
