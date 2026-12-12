# MndSite as a container: mount a site project at /workspace and run a CLI command there.
#   docker run --rm -v "$PWD:/workspace" ghcr.io/kotulc/mndsite build
FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
COPY vendor/ vendor/
RUN npm ci --omit=dev

COPY . .

# Commands run in the mounted site, where the CLI finds ./mndsite.yaml
WORKDIR /workspace
ENTRYPOINT ["node", "/app/scripts/cli.js"]
CMD ["build"]
