FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

FROM node:24-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# payload.config.ts validates env at import time during `next build`.
# These are build-only placeholders — real values come from stack env at runtime.
ARG DATABASE_URL=postgres://build:build@127.0.0.1:5432/build
ARG PAYLOAD_SECRET=build-time-placeholder-secret-0123456789
ARG NEXT_PUBLIC_SERVER_URL=http://localhost:3000
ARG MINIO_ENDPOINT=http://127.0.0.1:9000
ARG MINIO_PUBLIC_URL=http://127.0.0.1:9000
ARG MINIO_BUCKET=build
ARG MINIO_ACCESS_KEY=build
ARG MINIO_SECRET_KEY=build
ENV DATABASE_URL=$DATABASE_URL \
    PAYLOAD_SECRET=$PAYLOAD_SECRET \
    NEXT_PUBLIC_SERVER_URL=$NEXT_PUBLIC_SERVER_URL \
    MINIO_ENDPOINT=$MINIO_ENDPOINT \
    MINIO_PUBLIC_URL=$MINIO_PUBLIC_URL \
    MINIO_BUCKET=$MINIO_BUCKET \
    MINIO_ACCESS_KEY=$MINIO_ACCESS_KEY \
    MINIO_SECRET_KEY=$MINIO_SECRET_KEY
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN mkdir -p public && npm run build

FROM node:24-alpine AS run
RUN apk add --no-cache libc6-compat
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/next.config.ts ./next.config.ts
COPY --from=build --chown=node:node /app/tsconfig.json ./tsconfig.json
COPY --from=build --chown=node:node /app/src ./src
USER node
EXPOSE 3000
# restart: "no"라 migrate 실패 시 컨테이너가 Exited로 남지 않게 재시도 루프를 둔다.
CMD ["sh", "-c", "i=0; until ./node_modules/.bin/payload migrate; do i=$((i+1)); [ $i -ge 10 ] && exit 1; sleep 3; done; exec ./node_modules/.bin/next start"]
