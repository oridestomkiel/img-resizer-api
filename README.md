# img-resizer-api

API REST para upload e redimensionamento de imagens com rate limiting e suporte a múltiplos formatos.

## 🎯 Objetivo

API eficiente construída com Fastify e Sharp para processamento de imagens, ideal para microsserviços e aplicações que precisam manipular imagens dinamicamente.

## ⚡ Instalação

```bash
make install
```

## 🚀 Uso

```bash
# Desenvolvimento
make dev

# Produção
make build && make run

# Docker
docker compose up -d
```

## 📖 Endpoints

### POST /resize

Upload e redimensionar imagem.

**Query params:**
- `width` - Largura (1-4000)
- `height` - Altura (1-4000)
- `format` - jpeg|png|webp|avif (padrão: jpeg)
- `quality` - 1-100 (padrão: 80)
- `fit` - cover|contain|fill|inside|outside (padrão: cover)

**Exemplo:**
```bash
curl -X POST -F "image=@photo.jpg" \
  "http://localhost:3000/resize?width=800&height=600&format=webp&quality=85"
```

**Resposta:**
```json
{
  "success": true,
  "filename": "1704123456789-abc123.webp",
  "url": "/uploads/1704123456789-abc123.webp",
  "originalSize": 2458392,
  "processedSize": 124568,
  "metadata": {
    "width": 800,
    "height": 600,
    "format": "webp"
  },
  "savings": "94.93%"
}
```

### GET /health

Health check.

```bash
curl http://localhost:3000/health
```

## 🛠️ Desenvolvimento

```bash
make install  # Instalar deps
make dev      # Watch mode
make test     # Testes
make lint     # Linter
```

## 🐳 Docker

```bash
make docker-build
make docker-run
```

## ⚙️ Variáveis de Ambiente

Veja `.env.example`.

## 📄 Licença

MIT
