// Browser-side background removal via @imgly/background-removal.
//
// The ML model is ~80MB and lazy-loaded from imgly's CDN the first time the
// user runs it (subsequent calls are cached in the browser). We dynamic-
// import the library so the rest of the app stays light — only users who
// actually click "Background Removed Image" pay the cost.

export type RemoveProgress = (phase: string, current: number, total: number) => void;

export async function removeImageBackground(
  file: File | Blob,
  onProgress?: RemoveProgress,
): Promise<Blob> {
  // Lazy import — keeps the initial bundle small.
  const { removeBackground } = await import('@imgly/background-removal');
  return removeBackground(file, {
    progress: (key, current, total) => onProgress?.(key, current, total),
    output: { format: 'image/png', quality: 0.9 },
  });
}

export function blobToFile(blob: Blob, filename = 'cutout.png'): File {
  return new File([blob], filename, { type: blob.type });
}
