// Keep this allowlist in sync with admin-client's src/lib/slate/map.ts.
export function getMapEmbedUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (
    !value ||
    /[<>"']/.test(value) ||
    [...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)
  ) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    return null;
  }

  const { hostname, pathname, searchParams } = url;
  const supported =
    ((hostname === 'www.openstreetmap.org' || hostname === 'openstreetmap.org') &&
      pathname === '/export/embed.html' && !!searchParams.get('bbox')) ||
    (hostname === 'umap.openstreetmap.fr' &&
      /^\/(?:[a-z]{2}(?:-[a-z]+)?\/)?map\/[^/]+_\d+\/?$/i.test(pathname) &&
      ['editMode', 'scaleControl', 'scrollWheelZoom', 'zoomControl'].some((key) =>
        searchParams.has(key)
      )) ||
    ((hostname === 'www.google.com' || hostname === 'maps.google.com') &&
      ((pathname === '/maps/d/embed' && !!searchParams.get('mid')) ||
        (pathname === '/maps/embed' && !!searchParams.get('pb')) ||
        (/^\/maps\/embed\/v1\/(place|view|directions|streetview|search)$/.test(pathname) &&
          !!searchParams.get('key')))) ||
    ((hostname === 'arcgis.com' || hostname === 'www.arcgis.com' ||
      /^[a-z0-9-]+\.maps\.arcgis\.com$/.test(hostname)) &&
      ((pathname === '/apps/Embed/index.html' &&
        (!!searchParams.get('webmap') || !!searchParams.get('appid'))) ||
        (pathname === '/apps/View/index.html' && !!searchParams.get('appid'))));

  return supported ? url.href : null;
}
