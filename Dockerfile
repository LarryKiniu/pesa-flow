# Stage 1: Build
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files first (better caching)
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Remove dev dependencies to make the final image smaller
RUN npm prune --production

# Stage 2: Production Image
FROM node:20-alpine AS production

# Install Doppler CLI (official one-liner for Alpine)
RUN wget -q -t3 'https://packages.doppler.com/public/cli/rsa.8004D9FF50437357.key' -O /etc/apk/keys/cli@doppler-8004D9FF50437357.rsa.pub && \
    echo 'https://packages.doppler.com/public/cli/alpine/any-version/main' | tee -a /etc/apk/repositories && \
    apk add --no-cache doppler
# Set node environment
ENV NODE_ENV=production

# Create non-root user for better security
RUN addgroup -g 1001 nodejs && \
    adduser -S -D -u 1001 -G nodejs nodeuser

WORKDIR /app

# Doppler: use writable dir
ENV DOPPLER_CONFIG_DIR=/tmp/.doppler
ENV HOME=/tmp

# Create doppler config dir and make it writable for non-root user
RUN mkdir -p /tmp/.doppler && chown -R nodeuser:nodejs /tmp/.doppler

# Copy only what's needed from the builder
COPY --from=builder --chown=nodeuser:nodejs /app/package*.json ./
COPY --from=builder --chown=nodeuser:nodejs /app/node_modules ./node_modules
COPY --chown=nodeuser:nodejs . .

# Use non-root user
USER nodeuser

# Expose port
EXPOSE 3008

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3008/health || exit 1

# Start the application
CMD ["doppler", "run", "--", "npm", "run", "start"]
