// B114C: parse official Shopee exports locally; never upload the full CSV or its affiliate URLs.
export const categories=['home','fashion','beauty','tech','baby','sports','pets','auto','other'] as const;
type Category=typeof categories[number];
export type CsvProduct={source:string;title:string;category:Category;price:number;previous:number;rating:number;image:string};
type Ranked=CsvProduct&{discount:number;verified:boolean};
function category(s:string):Category|null{if(['Home & Living','Home Appliances'].includes(s))return 'home';if(s==='Beauty')return 'beauty';if(['Mobile & Gadgets','Computers & Accessories','Audio','Gaming & Consoles','Cameras & Drones'].includes(s))return 'tech';if(['Mom & Baby','Baby & Kids Fashion'].includes(s))return 'baby';if(s==='Sports & Outdoors')return 'sports';if(s==='Pets')return 'pets';if(s==='Spare Parts and Accessories for Vehicles')return 'auto';if(/^(Men|Women) (Clothes|Shoes|Bags)$/.test(s)||['Fashion Accessories','Watches','Travel & Luggage'].includes(s))return 'fashion';if(['Stationery','Books & Magazines','Hobbies & Collections'].includes(s))return 'other';return null}
export async function* csvRows(file:Blob,progress:(n:number)=>void=()=>{}):AsyncGenerator<string[]>{
 const decoder=new TextDecoder('utf-8',{fatal:true});let row:string[]=[],field='',state=0,skipLF=false;
 const chunk=256*1024;
 for(let offset=0;offset<file.size;offset+=chunk){const text=decoder.decode(await file.slice(offset,offset+chunk).arrayBuffer(),{stream:true});
  for(const ch of text){if(skipLF){skipLF=false;if(ch==='\n')continue}if(state===1){if(ch==='"')state=2;else field+=ch;}else if(state===2&&ch==='"'){field+='"';state=1;}else if(ch===','){row.push(field);if(row.length>150)throw Error('format');field='';state=0;}else if(ch==='\r'||ch==='\n'){row.push(field);yield row;row=[];field='';state=0;skipLF=ch==='\r';}else{if(state===2)throw Error('format');if(ch==='"'){if(field)throw Error('format');state=1;}else field+=ch;}
  if(field.length>2_000_000)throw Error('format');}
  progress(Math.min(file.size,offset+chunk));
 }
 if(decoder.decode()||state===1)throw Error('format');if(row.length||field||state===2){row.push(field);yield row;}
}
const money=(s:string)=>/^\d+(?:\.\d{1,2})?$/.test(s||'')&&Number(s)>0&&Number(s)<=1000000?Math.round(Number(s)*100):null;
export function normalize(r:Record<string,string>):Ranked|null{let u:URL,i:URL;try{u=new URL(r.product_link);i=new URL(r.image_link)}catch{return null}const m=u.pathname.match(/^\/product\/(\d{1,24})\/(\d{1,24})\/?$/);if(!m||m[2]!==r.itemid||u.protocol!=='https:'||!['shopee.com.br','www.shopee.com.br'].includes(u.hostname)||u.username||u.password||u.port||u.search||u.hash)return null;
 if(i.protocol!=='https:'||i.hostname!=='cf.shopee.com.br'||i.username||i.password||i.port||i.search||i.hash||!/^\/file\/[A-Za-z0-9_-]{1,250}$/.test(i.pathname))return null;
 const title=(r.title||'').replace(/\s+/g,' ').trim();if(!title||!/[\p{L}]/u.test(title)||/[\u0000-\u001f\u007f@]|https?:\/\/|www\./i.test(title))return null;
 const p=money(r.sale_price),old=money(r.price),rating=Number(r.item_rating),cat=category(r.global_category1);if(p===null||old===null||p>old||!Number.isFinite(rating)||rating<4.5||rating>5||!cat)return null;
 if(Object.prototype.hasOwnProperty.call(r,'model_ids')&&!/^\d{1,24}$/.test(r.model_ids||''))return null;if(r.condition&&r.condition!=='New')return null;
 const discount=Math.floor((old-p)*100/old),advertised=Number(r.discount_percentage);if(discount<10||!Number.isFinite(advertised)||Math.abs(advertised-discount)>1)return null;
 return {source:`https://shopee.com.br/product/${m[1]}/${m[2]}`,title:[...title].slice(0,160).join(''),category:cat,price:p/100,previous:old/100,rating,image:i.href,discount,verified:Object.prototype.hasOwnProperty.call(r,'model_ids')};}
const rank=(a:Ranked,b:Ranked)=>Number(b.verified)-Number(a.verified)||b.rating-a.rating||b.discount-a.discount||a.source.localeCompare(b.source);
export async function prepareCsv(files:readonly Blob[],limit:number,progress:(percent:number)=>void=()=>{},offset=0){if(!Number.isInteger(offset)||offset<0||offset>4500)throw Error('format');if(!files.length||files.length>2||!Number.isInteger(limit)||limit<1||limit>500||files.some(f=>f.size>250*1024*1024||!f.size))throw Error('format');
 const required=['itemid','product_link','image_link','title','price','sale_price','item_rating','discount_percentage','global_category1'];let rows=0,done=0;const total=files.reduce((n,f)=>n+f.size,0),map=new Map<string,Ranked>();
 for(const f of files){let keys:string[]|null=null;for await(const row of csvRows(f,n=>progress(Math.floor(100*(done+n)/total)))){if(!keys){keys=row;if(new Set(keys).size!==keys.length||!required.every(k=>keys!.includes(k)))throw Error('format');continue;}if(row.length!==keys.length||++rows>200000)throw Error('format');const p=normalize(Object.fromEntries(keys.map((k,j)=>[k,row[j]])));if(!p)continue;const prev=map.get(p.source);if(!prev||rank(p,prev)<0)map.set(p.source,p);}if(!keys)throw Error('format');done+=f.size;}
 const groups=categories.map(c=>Array.from(map.values()).filter(p=>p.category===c).sort(rank));const selected:CsvProduct[]=[];for(let i=0;selected.length<limit+offset;i++){let found=false;for(const group of groups){const p=group[i];if(p&&selected.length<limit+offset){const {source,title,category,price,previous,rating,image}=p;selected.push({source,title,category,price,previous,rating,image});found=true;}}if(!found)break;}
 return {rows,eligible:map.size,products:selected.slice(offset)};}
