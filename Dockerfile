# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_API_BASE_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

# Stage 2: Serve — nur der fertige dist-Ordner
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN printf '#!/bin/sh\ncat <<EOF > /usr/share/nginx/html/env-config.js\nwindow.__ENV__ = {\n  VITE_SUPABASE_URL: "%s",\n  VITE_SUPABASE_ANON_KEY: "%s",\n  VITE_API_BASE_URL: "%s"\n};\nEOF\n' \
    '${VITE_SUPABASE_URL:-}' '${VITE_SUPABASE_ANON_KEY:-}' '${VITE_API_BASE_URL:-}' \
    > /docker-entrypoint.d/40-runtime-env.sh && chmod +x /docker-entrypoint.d/40-runtime-env.sh
EXPOSE 8080
