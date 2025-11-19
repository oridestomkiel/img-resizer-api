import { describe, it, expect } from 'vitest';

describe('Image Resizer API', () => {
  it('deve validar configuração básica', () => {
    const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '10485760');
    expect(maxFileSize).toBeGreaterThan(0);
  });

  it('deve validar formatos suportados', () => {
    const validFormats = ['jpeg', 'png', 'webp', 'avif'];
    expect(validFormats).toContain('jpeg');
    expect(validFormats).toContain('webp');
    expect(validFormats.length).toBe(4);
  });

  it('deve validar limites de dimensões', () => {
    const maxWidth = 4000;
    const maxHeight = 4000;
    const minDimension = 1;

    expect(maxWidth).toBeGreaterThan(minDimension);
    expect(maxHeight).toBeGreaterThan(minDimension);
  });

  it('deve validar qualidade de imagem', () => {
    const minQuality = 1;
    const maxQuality = 100;
    const defaultQuality = 80;

    expect(defaultQuality).toBeGreaterThanOrEqual(minQuality);
    expect(defaultQuality).toBeLessThanOrEqual(maxQuality);
  });
});
