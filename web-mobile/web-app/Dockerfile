# Next.js Frontend Dockerfile
# Multi-stage build for development and production

# =====================================
# Base stage - Common dependencies
# =====================================
FROM node:18-alpine AS base

# Install dependencies needed for node-gyp and health checks
RUN apk add --no-cache libc6-compat curl wget

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# =====================================
# Dependencies stage
# =====================================
FROM base AS deps

# Install dependencies (use npm install for flexibility)
RUN npm install --only=production && npm cache clean --force

# =====================================
# Development stage
# =====================================
FROM base AS development

# Create non-root user first
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Install all dependencies (use npm install instead of npm ci for development)
# This handles package-lock.json inconsistencies better
RUN npm install

# Copy source code
COPY . .

# Create .next directory and set correct permissions
RUN mkdir -p .next && chown -R nextjs:nodejs /app

# Change to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Set environment
ENV NODE_ENV=development
ENV NEXT_TELEMETRY_DISABLED=1

# Health check usando wget (disponível no Alpine)
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Start development server
CMD ["npm", "run", "dev"]

# =====================================
# Builder stage
# =====================================
FROM base AS builder

# Install all dependencies (regenerate lock file if needed)
RUN npm install

# Copy source code
COPY . .

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Change ownership
RUN chown -R nextjs:nodejs /app
USER nextjs

# Set environment for build
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Build application
RUN npm run build

# =====================================
# Production stage
# =====================================
FROM base AS production

# Set environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Set correct permissions for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Copy built application
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Health check usando wget (disponível no Alpine)
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1

# Start production server
CMD ["node", "server.js"] 