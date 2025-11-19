import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const fastify = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    },
  },
});

// Plugins
await fastify.register(cors, {
  origin: process.env.CORS_ORIGIN || '*',
});

await fastify.register(rateLimit, {
  max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  timeWindow: process.env.RATE_LIMIT_WINDOW || '15 minutes',
});

await fastify.register(multipart, {
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB default
  },
});

// Garantir que o diretório de uploads existe
const uploadsDir = join(process.cwd(), 'uploads');
if (!existsSync(uploadsDir)) {
  await mkdir(uploadsDir, { recursive: true });
}

// Interfaces
interface ResizeQuery {
  width?: number;
  height?: number;
  format?: 'jpeg' | 'png' | 'webp' | 'avif';
  quality?: number;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

// Health check
fastify.get('/health', async () => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  };
});

// Resize endpoint
fastify.post<{ Querystring: ResizeQuery }>('/resize', async (request, reply) => {
  const data = await request.file();

  if (!data) {
    return reply.code(400).send({ error: 'Nenhum arquivo enviado' });
  }

  // Validar tipo de arquivo
  const validMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
  if (!validMimeTypes.includes(data.mimetype)) {
    return reply.code(400).send({
      error: 'Tipo de arquivo inválido. Aceito: JPEG, PNG, WebP, AVIF',
    });
  }

  try {
    const buffer = await data.toBuffer();
    const { width, height, format = 'jpeg', quality = 80, fit = 'cover' } = request.query;

    // Validações
    if (width && (width < 1 || width > 4000)) {
      return reply.code(400).send({ error: 'Largura deve estar entre 1 e 4000' });
    }
    if (height && (height < 1 || height > 4000)) {
      return reply.code(400).send({ error: 'Altura deve estar entre 1 e 4000' });
    }
    if (quality < 1 || quality > 100) {
      return reply.code(400).send({ error: 'Qualidade deve estar entre 1 e 100' });
    }

    // Processar imagem
    let image = sharp(buffer);

    if (width || height) {
      image = image.resize(width, height, { fit });
    }

    // Aplicar formato e qualidade
    switch (format) {
      case 'jpeg':
        image = image.jpeg({ quality });
        break;
      case 'png':
        image = image.png({ quality });
        break;
      case 'webp':
        image = image.webp({ quality });
        break;
      case 'avif':
        image = image.avif({ quality });
        break;
    }

    const processedBuffer = await image.toBuffer();
    const filename = `${Date.now()}-${Math.random().toString(36).substring(7)}.${format}`;
    const filepath = join(uploadsDir, filename);

    await writeFile(filepath, processedBuffer);

    // Obter metadados da imagem processada
    const metadata = await sharp(processedBuffer).metadata();

    return {
      success: true,
      filename,
      url: `/uploads/${filename}`,
      originalSize: buffer.length,
      processedSize: processedBuffer.length,
      metadata: {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
      },
      savings: `${(((buffer.length - processedBuffer.length) / buffer.length) * 100).toFixed(2)}%`,
    };
  } catch (error) {
    fastify.log.error(error);
    return reply.code(500).send({
      error: 'Erro ao processar imagem',
      message: error instanceof Error ? error.message : 'Erro desconhecido',
    });
  }
});

// Servir arquivos estáticos (uploads)
fastify.get('/uploads/:filename', async (request, reply) => {
  const { filename } = request.params as { filename: string };
  const filepath = join(uploadsDir, filename);

  if (!existsSync(filepath)) {
    return reply.code(404).send({ error: 'Arquivo não encontrado' });
  }

  return reply.sendFile(filename, uploadsDir);
});

// Registrar plugin para servir arquivos estáticos
import fastifyStatic from '@fastify/static';
await fastify.register(fastifyStatic, {
  root: uploadsDir,
  prefix: '/uploads/',
});

// Informações da API
fastify.get('/', async () => {
  return {
    name: 'img-resizer-api',
    version: '1.0.0',
    endpoints: {
      health: 'GET /health',
      resize: 'POST /resize',
      uploads: 'GET /uploads/:filename',
    },
    docs: {
      resize: {
        method: 'POST',
        path: '/resize',
        description: 'Upload e redimensionamento de imagens',
        queryParams: {
          width: 'Largura em pixels (1-4000)',
          height: 'Altura em pixels (1-4000)',
          format: 'Formato de saída (jpeg, png, webp, avif)',
          quality: 'Qualidade (1-100)',
          fit: 'Modo de ajuste (cover, contain, fill, inside, outside)',
        },
        example:
          'curl -X POST -F "image=@photo.jpg" "http://localhost:3000/resize?width=800&format=webp&quality=85"',
      },
    },
  };
});

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3000');
    const host = process.env.HOST || '0.0.0.0';

    await fastify.listen({ port, host });
    console.log(`🚀 Servidor rodando em http://${host}:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
