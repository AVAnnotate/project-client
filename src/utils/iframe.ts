export function getIframeUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;

  try {
    const url = new URL(input);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function getIframeSize(height: unknown, aspectRatio: unknown): { height?: number; aspectRatio?: string } {
  const validHeight =
    typeof height === 'number' && Number.isInteger(height) && height > 0 && height <= 2000
      ? height
      : undefined;

  let validRatio: string | undefined;
  if (typeof aspectRatio === 'string') {
    const match = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(aspectRatio.trim());
    if (match) {
      const width = Number(match[1]);
      const ratioHeight = Number(match[2]);
      if (width > 0 && width <= 10000 && ratioHeight > 0 && ratioHeight <= 10000) {
        validRatio = `${width} / ${ratioHeight}`;
      }
    }
  }

  return {
    height: validHeight ?? (validRatio ? undefined : 500),
    aspectRatio: validRatio,
  };
}
