FROM node:20-bookworm-slim

ARG BAZAAR_API_PORT=48291
ARG BAZAAR_WEB_PORT=7843

WORKDIR /app

COPY package.json index.html vite.config.js ./
RUN npm install

COPY src ./src

ENV NODE_ENV=development
ENV BAZAAR_API_PORT=${BAZAAR_API_PORT}
ENV BAZAAR_WEB_PORT=${BAZAAR_WEB_PORT}
ENV PORT=${BAZAAR_WEB_PORT}
ENV VITE_PROXY_TARGET=http://backend:${BAZAAR_API_PORT}
# Reliable file watching when ./frontend is bind-mounted (Docker Desktop on Windows)
ENV CHOKIDAR_USEPOLLING=true
ENV WATCHPACK_POLLING=true
EXPOSE ${BAZAAR_WEB_PORT}

CMD ["npm", "run", "dev"]
