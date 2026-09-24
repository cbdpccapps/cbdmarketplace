export function listingLink(origin: string, id: number) {
  const url = new URL('/', origin);
  url.searchParams.set('listing', String(id));
  return url.toString();
}

export function listingLinkTarget(search: string) {
  const params = new URLSearchParams(search);
  const raw = params.get('listing') ?? params.get('album');
  const id = raw && /^[1-9]\d*$/.test(raw) ? Number(raw) : null;
  return { id: id && Number.isSafeInteger(id) ? id : null,
    album: !params.has('listing') && params.has('album') };
}
