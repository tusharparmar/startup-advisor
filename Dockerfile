# The full image, because Prisma needs OpenSSL to be detectable.
FROM node:22
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .
# No real secrets are needed to build; they are provided when the app runs.
RUN BETTER_AUTH_SECRET=build-only-placeholder-not-used-at-runtime npm run build

ENV NODE_ENV=production
USER node
EXPOSE 3000
# Applies pending migrations, then serves on $PORT (default 3000).
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
