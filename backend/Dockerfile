FROM node:20-bookworm-slim

ARG BAZAAR_API_PORT=48291

WORKDIR /app

COPY package.json ./
RUN npm install

COPY src ./src
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/docker-entrypoint.sh \
  && chmod +x /usr/local/bin/docker-entrypoint.sh \
  && mkdir -p /data

ENV NODE_ENV=development
ENV BACKEND_PORT=${BAZAAR_API_PORT}
ENV BAZAAR_API_PORT=${BAZAAR_API_PORT}
ENV DB_PATH=/data/bazaar.db
EXPOSE ${BAZAAR_API_PORT}

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "run", "dev"]
