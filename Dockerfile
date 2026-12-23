FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node package.json server.mjs store.mjs accounts.mjs login.html index.html manifest.webmanifest sw.js ./
COPY --chown=node:node assets ./assets
RUN mkdir -p /data && chown node:node /data && chmod 700 /data
USER node
ENV AZIZI_HOST=0.0.0.0 AZIZI_DATA_DIR=/data PORT=8787
EXPOSE 8787
CMD ["node","server.mjs"]
