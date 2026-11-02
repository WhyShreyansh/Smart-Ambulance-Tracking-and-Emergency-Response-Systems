FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY apps/api/package*.json ./apps/api/
COPY prisma ./prisma/

RUN npm install

COPY packages/shared ./packages/shared/
COPY apps/api ./apps/api/

RUN npx prisma generate --schema=prisma/schema.postgresql.prisma
RUN npm --workspace=apps/api run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/packages/shared ./packages/shared
COPY --from=builder /app/prisma ./prisma

EXPOSE 5000
CMD ["node", "apps/api/dist/server.js"]
