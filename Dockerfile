# PDV do Brabo — imagem opcional para rodar em servidor/VPS
# Build:  docker build -t pdv-do-brabo .
# Run:    docker run -p 3000:3000 -v pdv-data:/app/data pdv-do-brabo
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0

COPY server.js db.js ./
COPY public ./public

# Diretório persistente do banco de dados JSON
VOLUME /app/data

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/saude" >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]
