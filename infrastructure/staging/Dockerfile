FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /home/node/app
RUN chown node:node . && install -d -m 0700 -o node -g node /home/node/.local/state/bara
USER node
COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node apps/api/package.json apps/api/
RUN npm ci --include=dev
COPY --chown=node:node apps/api/ apps/api/
COPY --chown=node:node src/order.ts src/
RUN npm run build:api
CMD ["node", "apps/api/dist/main.js"]
