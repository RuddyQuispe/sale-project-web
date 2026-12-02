# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npx ng build

FROM nginx:1.29-alpine
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /workspace/dist/sale-project-web/browser /usr/share/nginx/html
# Address of the API as seen from this container
ENV API_URL=http://api:8080
ENV OTLP_URL=http://jaeger:4318
EXPOSE 80
