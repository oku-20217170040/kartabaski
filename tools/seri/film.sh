#!/usr/bin/env bash
# Bölümün bütün karelerini sırayla çizer; yarıda kalırsa kaldığı yerden sürer.
#   bash tools/seri/film.sh tools/seri/bolum-1        (planlar ve kare sayıları: bolum-N/planlar.txt)
# Kareler geçici klasöre yazılır (OneDrive eşitlemesin): $TEMP/seri-film/bolum-N
set -u
B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.2/blender.exe}"
while read -r plan son; do
  [ -z "$plan" ] && continue
  "$B" -b --factory-startup -P tools/seri/film.py -- "$plan" "$1" "${CIKTI:-${TEMP:-/tmp}/seri-film/$(basename "$1")}" "0-$((son - 1))" "${OLCEK:-50}" </dev/null 2>&1 | grep -iE "Error|Traceback|Saved"
done < "$1/planlar.txt"
