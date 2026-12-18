# Builds the app into a static site served by nginx, which also forwards /api to the API.
#
#   docker build -t natiamigos-frontend .
#   docker run -p 8080:8080 -e API_UPSTREAM=http://<api-host>:4000 natiamigos-frontend

FROM node:24.16.0-alpine AS builder

WORKDIR /app

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --ignore-scripts

COPY . .
RUN yarn ng build

# Runs nginx as an unprivileged user, on port 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runner

ENV API_UPSTREAM=http://backend:4000

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=builder /app/dist/natiamigos-frontend/browser/es /usr/share/nginx/html

EXPOSE 8080
