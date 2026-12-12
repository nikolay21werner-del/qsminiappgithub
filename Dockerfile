FROM node:24-bookworm-slim AS media
WORKDIR /gallery
COPY gallery-parts /parts
COPY scripts/prune-monteir-gallery.cjs /prune-monteir-gallery.cjs
COPY gallery-overrides /gallery-overrides
RUN cat /parts/gallery-*.part | tar -xf - -C /gallery && \
    cp -a /gallery-overrides/. /gallery/monteir-gallery/ && \
    node /prune-monteir-gallery.cjs /gallery/monteir-gallery

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --chown=node:node index.html quant-nexus-preview.html *.css *.js vercel.json timeweb-server.cjs ./
COPY --chown=node:node api ./api
COPY --chown=node:node lib ./lib
COPY --chown=node:node assets ./assets
COPY --from=media --chown=node:node /gallery/monteir-gallery ./assets/monteir-gallery
USER node
EXPOSE 3000
CMD ["node", "timeweb-server.cjs"]
