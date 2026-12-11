FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --chown=node:node index.html quant-nexus-preview.html *.css *.js vercel.json timeweb-server.cjs ./
COPY --chown=node:node api ./api
COPY --chown=node:node lib ./lib
COPY --chown=node:node assets ./assets
USER node
EXPOSE 3000
CMD ["node", "timeweb-server.cjs"]
