# Builds the site into /site. Nginx serves the files; this image is never run.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npx svelte-kit sync && npm run build

FROM scratch
COPY --from=build /app/build /site
