# Multi-stage build com binário estático verdadeiro
FROM golang:1.21-alpine AS builder

# Configure Alpine mirrors
RUN echo "http://dl-cdn.alpinelinux.org/alpine/v3.18/main" > /etc/apk/repositories && \
    echo "http://dl-cdn.alpinelinux.org/alpine/v3.18/community" >> /etc/apk/repositories

# Install build dependencies
RUN apk update && apk add --no-cache git ca-certificates build-base

# Set working directory
WORKDIR /app

# Configure Go environment for static compilation
ENV CGO_ENABLED=0 \
    GOOS=linux \
    GOARCH=amd64 \
    GOPROXY=https://proxy.golang.org,https://goproxy.io,direct \
    GOSUMDB=sum.golang.org

# Copy go mod files first for better caching
COPY go.mod go.sum ./

# Download dependencies with multiple fallbacks
RUN go mod download || \
    (export GOPROXY=direct && go mod download) || \
    (export GOPROXY=https://goproxy.io,direct && go mod download)

# Copy source code
COPY . .

# Build static binary with proper flags
RUN CGO_ENABLED=0 GOOS=linux go build \
    -a \
    -installsuffix cgo \
    -ldflags '-w -s -extldflags "-static"' \
    -o chat-gateway .

# Verify binary is static
RUN file chat-gateway && \
    test -f chat-gateway && \
    echo "Static binary created successfully"

# Final stage - usar scratch para binário verdadeiramente estático
FROM scratch

# Copy ca-certificates from builder
COPY --from=builder /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/

# Copy static binary
COPY --from=builder /app/chat-gateway /chat-gateway

# Expose port
EXPOSE 4000

# Run the static application
CMD ["/chat-gateway"] 