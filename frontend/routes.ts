import type {Hono} from 'hono'
import type {AppEnv} from '../src/types.ts'
import {PAGE,ASSETS} from './generated.ts'
import {createPageClient,type PageClient} from '../cms/extensions/page-client.ts'

type BoardItem={slug:string;title:string;excerpt:string;imageKey:string|null;imageAlt:string|null;fields:Record<string,string>}
type FormField={key:string;label:string;type:string;required:boolean;options?:string[]}
type FormData={id:string;version:number;title:string;description:string;consentText:string;state:string;fields:FormField[]}
type SiteData={boards:Record<string,BoardItem[]>;form:FormData|null}

const BOARD_SLUGS=['info','deadlines','works','shops','fees'] as const
const esc=(v:string)=>String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const safeJson=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')

async function loadSiteData(cms:PageClient):Promise<SiteData>{
 const {boards,form}=await cms({boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,24])),form:'consultation'})
 return {
  boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,(boards[slug]||[]).map(({slug,title,excerpt,imageKey,imageAlt,fields})=>({slug,title,excerpt,imageKey:imageKey||null,imageAlt,fields}))])),
  form:form&&{id:form.slug,version:form.version,title:form.title,description:form.description||'',consentText:form.consentText||'',state:form.state,fields:form.fields},
 }
}

function renderSsrHtml(origin:string,data:SiteData):string{
 const info=data.boards.info?.[0]
 const f=info?.fields||{}
 const name=info?.title||'조립노무사사무소'
 const phone=f.phone||'02-000-0000'
 const tel=phone.replace(/[^\d+]/g,'')
 const address=f.address||''
 const hours=f.hours||''
 const business=f.business||''
 const notices=(f.notice||'').split('\n').map(s=>s.trim()).filter(Boolean)
 const deadlines=data.boards.deadlines||[]
 const works=data.boards.works||[]
 const shops=data.boards.shops||[]
 const fees=data.boards.fees||[]
 const ogAsset=ASSETS['/office.webp']
 const ogImage=`${origin}/office.webp${ogAsset?'?v='+ogAsset.version:''}`
 const canonical=`${origin}/`

 const jsonLd={
  '@context':'https://schema.org',
  '@type':'LegalService',
  name,
  url:canonical,
  image:ogImage,
  description:'출퇴근 시각을 맞춰 하루 임금을 확인하고, 임금·해고·산재부터 급여 관리까지 노무사와 상담하세요.',
  telephone:phone,
  ...(address?{address:{'@type':'PostalAddress',streetAddress:address,addressCountry:'KR'}}:{}),
  ...(hours?{openingHours:hours}:{}),
 }

 const seoTags=[
  `<link rel="canonical" href="${esc(canonical)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="${esc(name)}">`,
  `<meta property="og:locale" content="ko_KR">`,
  `<meta property="og:url" content="${esc(canonical)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<script type="application/ld+json">${safeJson(jsonLd)}</script>`,
 ].join('\n')

 let html=PAGE
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(ogImage)}">`)
  .replace('</head>',`${seoTags}\n</head>`)

 const worksSsr=works.map((w,i)=>`<article class="work-card" data-side="${esc(w.fields.side||'직원')}"><span class="w-tag">${esc(w.fields.side||'')} · ${String(i+1).padStart(2,'0')}</span><h3>${esc(w.title)}</h3><p>${esc(w.excerpt)}</p></article>`).join('')
 const deadlinesSsr=deadlines.map(d=>`<li class="due-card"><b class="due-limit">${esc(d.fields.limit||'')}</b><h3>${esc(d.title)}</h3><p>${esc(d.excerpt)}</p></li>`).join('')
 const shopsSsr=shops.slice(0,3).map(s=>`<figure><img src="/${esc(s.slug)}.webp" alt="${esc(s.imageAlt||s.title)}" loading="lazy"><figcaption>${esc(s.title)}</figcaption></figure>`).join('')
 const feesSsr=fees.map(item=>`<div class="fee-cell"><div><h3>${esc(item.title)}</h3>${item.excerpt?`<p>${esc(item.excerpt)}</p>`:''}</div><strong>${esc(item.fields.price||'')}</strong></div>`).join('')
 const noticeSsr=notices.map(l=>`<li>${esc(l)}</li>`).join('')

 html=html
  .replace('<!--SSR_WORKS-->',worksSsr)
  .replace('<!--SSR_DEADLINES-->',deadlinesSsr)
  .replace('<!--SSR_SHOPS-->',shopsSsr)
  .replace('<!--SSR_FEES-->',feesSsr)
  .replace('<!--SSR_FORM_DESC-->',esc(data.form?.description||''))
  .replaceAll('<!--SSR_PHONE-->',esc(phone))
  .replaceAll('<!--SSR_TEL-->',esc(tel))
  .replaceAll('<!--SSR_ADDRESS-->',esc(address))
  .replaceAll('<!--SSR_HOURS-->',esc(hours))
  .replace('<!--SSR_NOTICES-->',noticeSsr)
  .replace('<!--SSR_BUSINESS-->',esc(business))
  .replace('</body>',`<script id="__INITIAL_DATA__" type="application/json">${safeJson(data)}</script>\n</body>`)

 return html
}

export function registerFrontend(app:Hono<AppEnv>){
 app.get('/',async c=>{
  const origin=new URL(c.req.url).origin
  let data:SiteData={boards:{},form:null}
  try{data=await loadSiteData(createPageClient(app,c))}catch(error){console.error('홈페이지 글을 읽지 못했습니다',error)}
  return c.html(renderSsrHtml(origin,data),200,{'Cache-Control':'max-age=0, must-revalidate'})
 })
 app.get('/sitemap.xml',c=>{
  const origin=new URL(c.req.url).origin
  const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${esc(origin)}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`
  return c.body(xml,200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'})
 })
 app.get('/robots.txt',c=>{
  const origin=new URL(c.req.url).origin
  const txt=`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  return c.text(txt,200,{'Cache-Control':'public, max-age=3600'})
 })
 app.get('*',(c,next)=>{
  if(!Object.hasOwn(ASSETS,c.req.path))return next()
  const asset=ASSETS[c.req.path]
  const etag='"'+asset.version+'"'
  c.header('Cache-Control',c.req.query('v')===asset.version?'public, max-age=31536000, immutable':'no-cache')
  c.header('ETag',etag)
  if(c.req.header('If-None-Match')===etag)return c.body(null,304)
  c.header('Content-Type',asset.type)
  return c.body(Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)))
 })
}
