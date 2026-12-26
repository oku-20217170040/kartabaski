# KAR-TA BASKI — VPS/Docker derlemesi (Vercel yerine). Ayrıntı: docs/YAYIN.md
FROM node:24-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
# Hat yavaşken büyük paketlerin indirilmesi yarıda kesilebiliyor: inenler önbellekte kalır, yeniden denemede kaldığı yerden sürer.
RUN --mount=type=cache,target=/root/.npm sh -c 'for i in 1 2 3 4; do npm ci --prefer-offline --no-audit --no-fund --maxsockets=4 && exit 0; sleep 10; done; exit 1'

FROM node:24-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Görsel optimizasyonu için sharp (standalone çıktıya izlenerek dahil edilir)
RUN npm install --no-save sharp
# NEXT_PUBLIC_* değerleri derleme anında koda gömülür: sunucudaki .env burada okunur.
# Bu katman son imaja girmez (çok aşamalı derleme), sırlar imajda kalmaz.
ENV DOCKER_BUILD=1 NEXT_TELEMETRY_DISABLED=1
RUN npm run build && mkdir -p .next/cache/son-urunler

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=builder --chown=app:app /app/public ./public
COPY --from=builder --chown=app:app /app/.next/standalone ./
COPY --from=builder --chown=app:app /app/.next/static ./.next/static
# yazi-tipleri ve data/ilahi-ses docker-compose birimleriyle bağlanır.
# Derlemede okunan ürünler yeni birimin ilk kopyası olur.
COPY --from=builder --chown=app:app /app/.next/cache/son-urunler ./.next/cache/son-urunler
RUN mkdir -p .next/cache/yazi-tipleri data/ilahi-ses && chown -R app:app .next data
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null 2>&1 || exit 1
CMD ["node", "server.js"]
