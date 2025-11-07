.PHONY: help build run stop clean logs shell test docker-build docker-run docker-stop docker-clean docker-logs

# Default target
help:
	@echo "Soul Web Server - Build and Deployment Commands"
	@echo ""
	@echo "Local Development:"
	@echo "  make build          - Build the server (release mode)"
	@echo "  make build-dev      - Build the server (debug mode)"
	@echo "  make run            - Run the server"
	@echo "  make test           - Run tests"
	@echo "  make clean          - Clean build artifacts"
	@echo ""
	@echo "Docker Commands:"
	@echo "  make docker-build   - Build Docker image"
	@echo "  make docker-run     - Run Docker container"
	@echo "  make docker-stop    - Stop Docker container"
	@echo "  make docker-clean   - Remove Docker container and image"
	@echo "  make docker-logs    - View Docker container logs"
	@echo "  make docker-shell   - Open shell in running container"
	@echo ""
	@echo "Docker Compose:"
	@echo "  make compose-up     - Start with docker-compose"
	@echo "  make compose-down   - Stop docker-compose"
	@echo "  make compose-logs   - View docker-compose logs"
	@echo "  make compose-dev    - Start with development config"
	@echo ""
	@echo "Full Build:"
	@echo "  make build-all      - Build frontend and backend"
	@echo "  make deploy         - Build and deploy with Docker"

# Local build commands
build:
	cargo build --release

build-dev:
	cargo build

run:
	cargo run --release

test:
	cargo test

clean:
	cargo clean
	rm -rf static/*

# Build frontend and copy to server
build-frontend:
	cd ../soul-collector-web && npm run build:server

# Build everything
build-all: build-frontend build

# Docker commands
docker-build:
	docker build -f Dockerfile -t soul-web-server:latest ..

docker-run:
	docker run -d \
		--name soul-web-server \
		-p 8080:8080 \
		--restart unless-stopped \
		soul-web-server:latest

docker-stop:
	docker stop soul-web-server || true
	docker rm soul-web-server || true

docker-clean: docker-stop
	docker rmi soul-web-server:latest || true

docker-logs:
	docker logs -f soul-web-server

docker-shell:
	docker exec -it soul-web-server /bin/sh

# Docker Compose commands
compose-up:
	docker-compose up -d

compose-down:
	docker-compose down

compose-logs:
	docker-compose logs -f

compose-dev:
	docker-compose -f docker-compose.dev.yml up -d

compose-dev-logs:
	docker-compose -f docker-compose.dev.yml logs -f

compose-dev-down:
	docker-compose -f docker-compose.dev.yml down

# Full deployment
deploy: docker-build docker-stop docker-run
	@echo "Deployment complete. Server running at http://localhost:8080"

# Development workflow
dev: build-frontend build-dev run

# Production workflow
prod: build-all docker-build docker-run
	@echo "Production deployment complete"

# Verify deployment
verify:
	@echo "Checking server health..."
	@curl -f http://localhost:8080/api/health && echo "✓ Server is healthy" || echo "✗ Server is not responding"
	@echo ""
	@echo "Checking metrics endpoint..."
	@curl -f http://localhost:8080/api/metrics > /dev/null && echo "✓ Metrics endpoint working" || echo "✗ Metrics endpoint failed"
	@echo ""
	@echo "Server is accessible at:"
	@echo "  WASM Mode:    http://localhost:8080/"
	@echo "  Backend Mode: http://localhost:8080/full-soul"
