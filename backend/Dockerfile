FROM node:20-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN node_modules/.bin/prisma generate
# Runs as root only to reach the Docker socket; user code runs in sandbox containers as a non-root user.
EXPOSE 4000
# Create tables, load seed data (safe to repeat), then start the API and judge worker.
CMD ["sh", "-c", "node_modules/.bin/prisma db push --skip-generate && node prisma/seed.js && node src/server.js"]
