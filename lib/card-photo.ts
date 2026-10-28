/** Full-size URLs remain unchanged outside card galleries. */
export function cardPhotoUrl(url:string){
 if(!url.startsWith('/api/photos?'))return url;
 const parsed=new URL(url,'https://local.invalid');parsed.searchParams.set('size','card');
 return parsed.pathname+parsed.search;
}
