export const ICARUS_RAW_SPRITE_URL = '/assets/aistudio/image_f5d28b31.png';

export interface ProcessedIcarusSprite {
  canvas: HTMLCanvasElement;
  dataUrl: string;
  width: number;
  height: number;
}

let cachedPromise: Promise<ProcessedIcarusSprite | null> | null = null;

/**
 * Loads the user-provided Icarus artwork, removes its dark studio backdrop
 * (including small pockets between the laurel leaves and wings) with smooth
 * anti-aliased edge feathering, and trims to a tight transparent sprite.
 */
export function loadProcessedIcarusSprite(): Promise<ProcessedIcarusSprite | null> {
  if (cachedPromise) {
    return cachedPromise;
  }

  cachedPromise = new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.src = ICARUS_RAW_SPRITE_URL;

    img.onload = () => {
      try {
        const srcW = img.naturalWidth;
        // Trim bottom 4% to exclude any subtle screenshot edge bar
        const srcH = Math.round(img.naturalHeight * 0.96);
        if (srcW <= 0 || srcH <= 0) {
          resolve(null);
          return;
        }

        const workCanvas = document.createElement('canvas');
        workCanvas.width = srcW;
        workCanvas.height = srcH;
        const ctx = workCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, srcW, srcH);
        const imageData = ctx.getImageData(0, 0, srcW, srcH);
        const data = imageData.data;

        // Sample corner background color
        const bgR = data[0];
        const bgG = data[1];
        const bgB = data[2];

        let minX = srcW;
        let minY = srcH;
        let maxX = 0;
        let maxY = 0;

        for (let y = 0; y < srcH; y++) {
          for (let x = 0; x < srcW; x++) {
            const idx = (y * srcW + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];

            if (a === 0) continue;

            const dr = r - bgR;
            const dg = g - bgG;
            const db = b - bgB;
            const dist = Math.sqrt(dr * dr + dg * dg + db * db);
            const chroma = Math.max(r, g, b) - Math.min(r, g, b);
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;

            // Remove dark neutral background and soft dark anti-aliased fringe
            if (dist < 32 && chroma < 24 && luma < 52) {
              data[idx + 3] = 0;
            } else if (dist < 56 && chroma < 28 && luma < 68) {
              const t = (dist - 32) / 24;
              data[idx + 3] = Math.round(a * Math.max(0, Math.min(1, t)));
            }

            if (data[idx + 3] > 28) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (maxX <= minX || maxY <= minY) {
          resolve(null);
          return;
        }

        const pad = 4;
        const cropX = Math.max(0, minX - pad);
        const cropY = Math.max(0, minY - pad);
        const cropW = Math.min(srcW - cropX, maxX - minX + 1 + pad * 2);
        const cropH = Math.min(srcH - cropY, maxY - minY + 1 + pad * 2);

        const outCanvas = document.createElement('canvas');
        outCanvas.width = cropW;
        outCanvas.height = cropH;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) {
          resolve(null);
          return;
        }

        outCtx.drawImage(workCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

        resolve({
          canvas: outCanvas,
          dataUrl: outCanvas.toDataURL('image/png'),
          width: cropW,
          height: cropH,
        });
      } catch {
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
  });

  return cachedPromise;
}

export function getSkinFilterCss(skinId: string): string {
  switch (skinId) {
    case 'cobre_dunas':
      return 'hue-rotate(-16deg) saturate(1.18) contrast(1.04)';
    case 'azul_flutter':
      return 'hue-rotate(165deg) saturate(1.15) brightness(1.06)';
    case 'icarus_phoenix':
      return 'hue-rotate(-26deg) saturate(1.45) contrast(1.08) brightness(1.04)';
    case 'icarus_astral':
      return 'hue-rotate(205deg) saturate(1.3) brightness(1.08) contrast(1.05)';
    case 'icarus_helios':
      return 'brightness(1.18) saturate(1.35) contrast(1.06)';
    default:
      return 'none';
  }
}
