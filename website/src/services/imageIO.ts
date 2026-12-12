import { JPEG_QUALITY } from '../core/constants';
import { ImageLoadError } from '../core/errors';

// Tanpa premultiply dan konversi warna supaya nilai RGB, dan bit LSB-nya, tidak bergeser.
const BITMAP_OPTIONS: ImageBitmapOptions = {
  premultiplyAlpha: 'none',
  colorSpaceConversion: 'none',
};

async function decodeBitmap(source: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(source, BITMAP_OPTIONS);
  } catch {
    try {
      return await createImageBitmap(source);
    } catch {
      throw new ImageLoadError();
    }
  }
}

function createContext(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new ImageLoadError();
  return context;
}

export async function loadImageData(source: Blob): Promise<ImageData> {
  const bitmap = await decodeBitmap(source);
  try {
    const context = createContext(bitmap.width, bitmap.height);
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height);
  } catch (error) {
    throw error instanceof ImageLoadError ? error : new ImageLoadError();
  } finally {
    bitmap.close();
  }
}

function encode(image: ImageData, type: string, quality?: number): Promise<Blob> {
  const context = createContext(image.width, image.height);
  context.putImageData(image, 0, 0);
  return new Promise((resolve, reject) => {
    context.canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error(`Browser gagal membuat berkas ${type}.`))),
      type,
      quality,
    );
  });
}

export function toPngBlob(image: ImageData): Promise<Blob> {
  return encode(image, 'image/png');
}

export function toJpegBlob(image: ImageData, quality = JPEG_QUALITY): Promise<Blob> {
  return encode(image, 'image/jpeg', quality);
}
