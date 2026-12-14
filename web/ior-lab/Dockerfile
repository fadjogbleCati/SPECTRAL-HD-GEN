# IOR-LAB website (Next.js standalone). Build context: repository root.
FROM node:24-alpine AS build
WORKDIR /repo/web/ior-lab
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/ior-lab/package.json web/ior-lab/package-lock.json ./
COPY web/ior-lab/packages/kernel/package.json packages/kernel/
COPY web/ior-lab/packages/ui-kit/package.json packages/ui-kit/
RUN npm ci --no-audit --no-fund
COPY contracts /repo/contracts
COPY web/ior-lab ./
# The browser calls the API directly, so this is the API's public address.
ARG NEXT_PUBLIC_IORLAB_API=http://localhost:5180
ENV NEXT_PUBLIC_IORLAB_API=$NEXT_PUBLIC_IORLAB_API
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /repo/web/ior-lab/.next/standalone ./
USER node
EXPOSE 3000
CMD ["node", "server.js"]
