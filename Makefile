.PHONY: install dev build test lint run docker-build clean help

PROJECT_NAME = img-resizer-api

help:
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-15s\033[0m %s\n", $$1, $$2}'

install: ## Instalar dependências
	@corepack enable && pnpm install

dev: ## Modo desenvolvimento
	@pnpm run dev

build: ## Build
	@pnpm run build

test: ## Testes
	@pnpm run test

lint: ## Lint
	@pnpm run lint

run: build ## Executar
	@pnpm run start

docker-build: ## Build Docker
	@docker compose build

docker-run: ## Run Docker
	@docker compose up -d

clean: ## Limpar
	@rm -rf dist node_modules uploads coverage

.DEFAULT_GOAL := help
