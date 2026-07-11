FROM oven/bun:1.3.14-debian

USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates git \
    && rm -rf /var/lib/apt/lists/*

USER bun
WORKDIR /workspaces/litemath
