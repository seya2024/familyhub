# FamilyHub web admin console container image.
# Build stage: builds Angular app.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi
COPY angular.json tsconfig.json tsconfig.app.json ./
COPY src ./src
RUN npx ng build

# Runtime stage: serves static SPA via Nginx.
FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/web/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
