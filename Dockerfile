# App de Data compilada y servida con nginx: respaldo local para el día sin internet (docs/17-entorno-de-desarrollo.md).
# Lo normal es levantarla junto con el servidor de partituras: docker compose up (desde la raíz del proyecto).
FROM node:24-alpine AS build
RUN npm install -g pnpm@12.16.1
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Vacía, la app no ofrece leer PDF; docker-compose.yml la apunta al servidor local
ARG VITE_SERVIDOR_URL=""
ENV VITE_SERVIDOR_URL=$VITE_SERVIDOR_URL
RUN pnpm build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
