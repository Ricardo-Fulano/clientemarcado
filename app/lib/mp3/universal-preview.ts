// Pure parser: only Product JSON-LD and explicit product metadata; no JS execution.
export function parseProductPreview(html:string,identity:string|null=null,officialImage:string|null=null){
 const clean=(v:unknown,n:number)=>typeof v==='string'?v.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n):''
 const metas=new Map<string,string[]>()
 for(const m of html.matchAll(/<meta\b[^>]{0,4000}>/gi)){const a=new Map([...m[0].matchAll(/\b([\w:-]+)\s*=\s*(["'])(.*?)\2/g)].map(x=>[x[1].toLowerCase(),x[3]]));const k=(a.get('property')||a.get('name'))?.toLowerCase(),v=a.get('content');if(k&&v)metas.set(k,[...(metas.get(k)||[]),v])}
 const meta=(k:string)=>metas.get(k)?.[0]||''
 type Obj=Record<string,unknown>;const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{}
 const products:Obj[]=[];let visited=0
 function walk(v:unknown,depth=0){if(depth>12||++visited>4000)return;if(Array.isArray(v)){for(const x of v.slice(0,100))walk(x,depth+1);return}const a=obj(v);const t=a['@type'];if(t==='Product'||Array.isArray(t)&&t.includes('Product'))products.push(a);for(const k of ['@graph','mainEntity','itemListElement','item'])if(a[k])walk(a[k],depth+1)}
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){if(!/\btype\s*=\s*['"]application\/ld\+json['"]/i.test(m[1]))continue;try{walk(JSON.parse(m[2]))}catch{}}
 // Multiple distinct Product nodes can describe recommendations, not the selected product.
 const listingIds=identity?.match(/^(\d{1,24}):(\d{1,24})$/);
 const exactUrl=(v:unknown)=>{if(!listingIds||typeof v!=='string')return false;try{const u=new URL(v,'https://shopee.com.br');if(!/^([a-z0-9-]+\.)?shopee\.com\.br$/i.test(u.hostname))return false;const m=u.pathname.match(/(?:\/product\/(\d+)\/(\d+)|-i\.(\d+)\.(\d+))(?:\/|$)/);return !!m&&(m[1]||m[3])===listingIds[1]&&(m[2]||m[4])===listingIds[2]}catch{return false}};
 const matches=products.filter(x=>[x.url,x['@id'],x.mainEntityOfPage,obj(x.mainEntityOfPage)['@id']].some(exactUrl));
 const p=matches.length>=1?matches[0]:products.length===1&&!products.some(x=>listingIds&&typeof x.url==='string'&&/shopee\.com\.br/i.test(x.url)&&!exactUrl(x.url))?products[0]:{};const offers=Array.isArray(p.offers)?(p.offers.length===1?obj(p.offers[0]):{}):obj(p.offers)
 const amount=offers.price??meta('product:price:amount'),currency=offers.priceCurrency??meta('product:price:currency');const number=typeof amount==='number'?String(amount):typeof amount==='string'?amount:''
 const price=/^[0-9]{1,10}(?:\.[0-9]{1,4})?$/.test(number)&&typeof currency==='string'&&/^[A-Z]{3}$/.test(currency)?`${currency} ${number}`:null
 // Hydration JSON fallback: the exact shop and item IDs must match the requested listing.
 const embedded:string[]=[];const anchored:string[]=[];const ids=listingIds;let inspected=0;let decoded=0;
 if(ids){
  const id=(v:unknown)=>typeof v==='string'?v:typeof v==='number'&&Number.isSafeInteger(v)?String(v):'';
  const keys=['image','images','imageUrl','imageUrls','image_url','image_urls','imageList','image_list','gallery','product_images','productImages','image_info','imageInfo','image_id_list','imageIds','image_ids','picture_list','pictures','photos','image_gallery','imageGallery'];
  const containers=['item','item_basic','itemBasic','product','product_info','productInfo','media','media_info','mediaInfo','productMedia','gallery','gallery_info','galleryInfo','shop','shop_info','shopInfo'];
  const imageId=(v:string)=>/^(?:[a-f0-9]{32}|[a-z]{2}-\d{8}-[a-z0-9-]{8,100})$/i.test(v);
  function canonical(v:string){try{const u=new URL(v);return u.hostname==='cf.shopee.com.br'&&!u.search&&!u.hash&&u.pathname.startsWith('/file/')?u.pathname.slice(6):v}catch{return v}}
  function extract(v:unknown,out:string[],depth=0){if(depth>6||out.length>=80)return;if(Array.isArray(v)){for(const e of v.slice(0,32))extract(e,out,depth+1);return}if(typeof v==='string'){const q=v.trim();if(/^https:\/\//i.test(q))out.push(q);else if(imageId(q))out.push('https://cf.shopee.com.br/file/'+q);return}const x=obj(v);for(const k of ['url','contentUrl','imageId','image_id','image_url','imageUrl','id','images','image_ids','image_list','imageList','src','original','original_url','file_id'])if(x[k])extract(x[k],out,depth+1)}
  const shopOf=(x:Obj)=>id(x.shopid??x.shopId??x.shop_id),itemOf=(x:Obj)=>id(x.itemid??x.itemId??x.item_id);
  function ownMedia(x:Obj,shop:string,item:string,depth=0){if(depth>4)return;for(const k of keys)extract(x[k],embedded);for(const k of containers){if(k==='shop'||k==='shop_info'||k==='shopInfo')continue;const child=obj(x[k]);const cs=shopOf(child),ci=itemOf(child);if((!cs||cs===shop)&&(!ci||ci===item))ownMedia(child,shop,item,depth+1)}}
  function scan(v:unknown,depth=0){if(depth>24||++inspected>30000||!v)return;
   if(typeof v==='string'){const t=v.trim();if(++decoded<=100&&t.length<3*1024*1024&&t.includes(ids![2])&&/^[{[]/.test(t))try{scan(JSON.parse(t),depth+1)}catch{};return}
   if(typeof v!=='object')return;if(Array.isArray(v)){for(const x of v.slice(0,500))scan(x,depth+1);return}
   const x=obj(v);const shop=shopOf(x)||shopOf(obj(x.shop_info??x.shopInfo??x.shop)),item=itemOf(x);
   if(shop===ids![1]&&item===ids![2])ownMedia(x,shop,item);
   // Common page state separates shop and item under the same parent. Only explicit item containers inherit the shop ID.
   if(shop===ids![1])for(const k of ['item','item_basic','itemBasic','product','product_info','productInfo']){const child=obj(x[k]);if(itemOf(child)===ids![2]&&(!shopOf(child)||shopOf(child)===shop))ownMedia(child,shop,ids![2])}
   // If IDs are stored elsewhere, a named gallery containing the signed official cover is a bounded fallback.
   // Reject explicit mismatches; never collect generic URLs from recommendation scripts.
   if(officialImage&&(!shop||shop===ids![1])&&(!item||item===ids![2]))for(const k of keys){if(!Array.isArray(x[k]))continue;const list:string[]=[];extract(x[k],list);if(list.some(y=>canonical(y)===canonical(officialImage))&&list.length>1)anchored.push(...list.slice(0,16))}
   for(const [k,value] of Object.entries(x).slice(0,500)){if(/recommend|related|similar|suggest|carousel|reviews?|comments?|seller|shop_items/i.test(k))continue;scan(value,depth+1)}
  }
  // Read a bounded balanced JSON expression, not arbitrary executable JavaScript.
  function jsonPrefix(raw:string){const t=raw.trimStart();if(!/^[{[]/.test(t))return null;const stack:string[]=[];let quote=false,escape=false;for(let i=0;i<t.length;i++){const c=t[i];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;continue}if(c==='"'){quote=true;continue}if(c==='{'||c==='[')stack.push(c);else if(c==='}'||c===']'){const last=stack.pop();if(last!==(c==='}'?'{':'['))return null;if(!stack.length)return t.slice(0,i+1)}}return null}
  function parse(raw:string){try{const t=raw.trim().replace(/;\s*$/,'');const wrapped=t.match(/^JSON\.parse\(\s*("(?:[^"\\]|\\.)*")\s*\)/);const value=wrapped?JSON.parse(wrapped[1]):(jsonPrefix(t)||t);scan(JSON.parse(value))}catch{}}
  for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
   const raw=m[2];if(raw.length>3*1024*1024||(!raw.includes(ids[2])&&!officialImage))continue;
   if(/\btype\s*=\s*['"]application\/(?:ld\+)?json['"]/i.test(m[1])||/^\s*[{[]/.test(raw))parse(raw);
   for(const a of raw.matchAll(/(?:^|[;\n])\s*(?:(?:window|self|globalThis)\.)?__(?:INITIAL_STATE|PRELOADED_STATE|NEXT_DATA|INITIAL_DATA|APP_STATE|SSR_DATA|NUXT|APP_DATA)__\s*=\s*/g)){parse(raw.slice((a.index??0)+a[0].length))}
  }

 }
 // Catalog legacy cascade: do not mix unrelated recommendation images with the selected listing.
 const raw=(matches.length?matches:[p]).flatMap(x=>Array.isArray(x.image)?x.image:[x.image]);const asImages=(xs:unknown[])=>[...new Set(xs.map(x=>clean(x,2048)).filter(Boolean))];
 const productImages=asImages(raw.map(x=>typeof x==='string'?x:obj(x).contentUrl||obj(x).url||obj(x)['@id']));
 const listingImages=asImages(embedded),ogImages=asImages([...(metas.get('og:image')||[]),...(metas.get('og:image:secure_url')||[])]),twitterImages=asImages([...(metas.get('twitter:image')||[]),...(metas.get('twitter:image:src')||[])]);
 const verified=asImages([...listingImages,...productImages,...anchored]);
 const images=[...verified,...ogImages,...twitterImages];

 const low=String(offers.lowPrice??''),high=String(offers.highPrice??'');const range=/^\d{1,10}(?:\.\d{1,4})?$/.test(low)&&/^\d{1,10}(?:\.\d{1,4})?$/.test(high)&&Number(low)<=Number(high)&&typeof currency==='string'&&/^[A-Z]{3}$/.test(currency)?`${currency} ${low} – ${high}`:null;const r=obj(p.aggregateRating);return {title:clean(p.name||meta('og:title')||meta('twitter:title'),120),description:clean(p.description||meta('og:description')||meta('description'),2000),price:price||range,images:[...new Set(images)].slice(0,96),imageSources:{structured:productImages.length,listing:listingImages.length,anchored:asImages(anchored).length,og:ogImages.length,twitter:twitterImages.length},category:clean(p.category,120),rating:typeof r.ratingValue==='number'||typeof r.ratingValue==='string'?clean(String(r.ratingValue),20):null}
}
