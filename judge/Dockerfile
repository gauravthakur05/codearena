FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends g++ openjdk-17-jdk-headless \
    && rm -rf /var/lib/apt/lists/*
USER node
WORKDIR /work
