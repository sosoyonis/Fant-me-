FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY client ./client
COPY server ./server
ENV PORT=8080 DB_FILE=/data/astra.db
VOLUME /data
EXPOSE 8080
CMD ["node", "server/index.js"]
