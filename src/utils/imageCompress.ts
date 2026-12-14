export interface CompressImageOptions {
  targetWidth: number;
  targetHeight: number;
  maxBytes: number;
  initialQuality?: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = url;
  });
}

/**
 * Redimensiona con recorte centrado (cover) y comprime a WebP/JPEG en cliente
 * para guardar el logo/portada directo en Firestore sin necesitar Storage pago.
 */
export async function compressImageFile(
  file: File,
  { targetWidth, targetHeight, maxBytes, initialQuality = 0.84 }: CompressImageOptions,
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Seleccioná un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no soporta procesamiento de imágenes.');
  }

  const srcRatio = img.width / img.height;
  const dstRatio = targetWidth / targetHeight;

  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sw = img.height * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / dstRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

  const mimeTypes = ['image/webp', 'image/jpeg'];
  const qualities = [initialQuality, 0.72, 0.6, 0.48, 0.36];

  for (const mime of mimeTypes) {
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL(mime, q);
      if (mime === 'image/webp' && !dataUrl.startsWith('data:image/webp')) {
        break;
      }
      if (dataUrl.length <= maxBytes) {
        return dataUrl;
      }
    }
  }

  throw new Error('La imagen es demasiado pesada. Probá con una foto más liviana.');
}
