"""Bölüm metnini sinirsel Türkçe sesle okutur: metin.json -> ses/<id>.mp3 (edge-tts; metin Microsoft'a gider).

Kullanım: python tools/seri/ses.py tools/seri/bolum-1 [tr-TR-AhmetNeural] [cikti-klasoru]
"""
import asyncio
import json
import os
import sys

import edge_tts

KLASOR = sys.argv[1]
SES = sys.argv[2] if len(sys.argv) > 2 else 'tr-TR-AhmetNeural'
CIKTI = os.path.join(KLASOR, sys.argv[3] if len(sys.argv) > 3 else 'ses')


async def main():
    os.makedirs(CIKTI, exist_ok=True)
    with open(os.path.join(KLASOR, 'metin.json'), encoding='utf-8') as f:
        metin = json.load(f)
    await asyncio.gather(*(edge_tts.Communicate(m['s'], SES, rate='+3%', pitch='-2Hz').save(os.path.join(CIKTI, m['id'] + '.mp3')) for m in metin))


asyncio.run(main())
