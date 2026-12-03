FROM alpine:3.21

RUN apk add --no-cache ca-certificates git rsync

COPY sync/sync.sh /usr/local/bin/sync-source
RUN chmod +x /usr/local/bin/sync-source

ENV SYNC_INTERVAL_SECONDS=60

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD kill -0 1

ENTRYPOINT ["/usr/local/bin/sync-source"]
