/**
 * Utility functions for image manipulation and canvas operations
 * Keeps exact aspect ratio of the uploaded image.
 */

// Converts an image to WebP (with PNG fallback) while preserving its exact aspect ratio
export async function prepareOriginalRatioPng(fileOrUrl, maxDimension = 1536) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let createdObjectUrl = null;

    img.onload = () => {
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }

      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;

      // Scale down only if larger than maxDimension, strictly preserving aspect ratio
      if (w > maxDimension || h > maxDimension) {
        const scale = Math.min(maxDimension / w, maxDimension / h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({
              blob,
              width: w,
              height: h,
              aspectRatio: w / h,
            });
          } else {
            canvas.toBlob((pngBlob) => {
              if (pngBlob) {
                resolve({
                  blob: pngBlob,
                  width: w,
                  height: h,
                  aspectRatio: w / h,
                });
              } else {
                reject(new Error('Failed to convert canvas to blob'));
              }
            }, 'image/png');
          }
        },
        'image/webp',
        0.92
      );
    };

    img.onerror = (e) => {
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
      reject(new Error('Failed to load image for processing: ' + e));
    };

    if (typeof fileOrUrl === 'string') {
      img.src = fileOrUrl;
    } else {
      createdObjectUrl = URL.createObjectURL(fileOrUrl);
      img.src = createdObjectUrl;
    }
  });
}
