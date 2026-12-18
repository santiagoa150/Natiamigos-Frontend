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
# The Content-Security-Policy header: the script hashes Angular wrote in index.html (autoCsp) plus the other directives.
# The build fails if index.html has no policy.
RUN node --test "nginx/*.test.mjs" \
    && node nginx/csp-header.mjs dist/natiamigos-frontend/browser/es/index.html > /app/csp.conf

# Runs nginx as an unprivileged user, on port 8080.
FROM nginxinc/nginx-unprivileged:1.29-alpine AS runner

ENV API_UPSTREAM=http://backend:4000

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=builder /app/csp.conf /etc/nginx/snippets/csp.conf
COPY --from=builder /app/dist/natiamigos-frontend/browser/es /usr/share/nginx/html

EXPOSE 8080
