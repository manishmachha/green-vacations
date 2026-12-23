import { Pipe, PipeTransform } from '@angular/core';

const WIDTHS = [480, 800, 1200, 1800, 2400];

const COMMONS_WIDTHS = [500, 960, 1280, 1920];

/** Responsive candidates for hosts that resize on request; uploads are served as stored. */
export function imageSrcset(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('https://images.unsplash.com/')) return WIDTHS.map((width) => `${url.replace(/([?&])w=\d+/, `$1w=${width}`)} ${width}w`).join(', ');
  // Wikimedia Commons thumbnails come in fixed widths, never wider than the one we stored.
  const thumb = /^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(url) ? url.match(/\/(\d+)px-(?=[^/]+$)/) : null;
  if (!thumb) return null;
  return COMMONS_WIDTHS.filter((width) => width <= Number(thumb[1])).map((width) => `${url.replace(/\/\d+px-(?=[^/]+$)/, `/${width}px-`)} ${width}w`).join(', ') || null;
}

@Pipe({ name: 'srcset' })
export class SrcsetPipe implements PipeTransform {
  transform(url: string | null | undefined): string | null {
    return imageSrcset(url);
  }
}
