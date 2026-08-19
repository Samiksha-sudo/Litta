FROM node:20-alpine
WORKDIR /app

# build tools required for better-sqlite3 native bindings
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY seed ./seed

RUN npm run build && npm prune --omit=dev

RUN mkdir -p data

EXPOSE 3001
CMD ["node", "dist/index.js"]
