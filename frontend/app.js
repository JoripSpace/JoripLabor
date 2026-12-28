const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'
// 움직이는 메인 화면을 쓸 수 있는 기기에서만 켠다. 그 밖에는 기본 화면이 그대로 보인다.
const hero=$('.hero')
if(!matchMedia('(prefers-reduced-motion:reduce)').matches)hero.classList.add('live')
$('script[src^="/scene.js"]')?.addEventListener('error',()=>hero.classList.remove('live'))
const initial=(()=>{try{return JSON.parse($('#__INITIAL_DATA__')?.textContent||'null')}catch{return null}})()

function el(tag,props={},...children){
 const node=document.createElement(tag)
 for(const [key,value] of Object.entries(props)){
  if(key in node)node[key]=value
  else node.setAttribute(key,value)
 }
 node.append(...children.filter(child=>child!=null))
 return node
}

async function read(path){
 const res=await fetch(api+path)
 if(!res.ok)throw Error(path+' '+res.status)
 return (await res.json()).data
}

const mediaUrl=key=>'/media/'+key.split('/').map(encodeURIComponent).join('/')

async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 if(!target)return
 try{
  const items=initial?.boards?.[key]??await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

async function info(){
 try{
  const [item]=initial?.boards?.info??await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

const chipSelectors=new Map()

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=initial?.form??await read('forms/consultation')
  if(!data||data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 const selectFields=data.fields.filter(f=>f.type==='select')
 const textFields=data.fields.filter(f=>f.type!=='select')
 const nodes=[]

 selectFields.forEach(field=>{
  const hidden=el('input',{type:'hidden',name:field.key,value:''})
  const choose=opt=>{
   hidden.value=opt
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===opt&&opt!=='')))
   form.dispatchEvent(new Event('input',{bubbles:true}))
  }
  const buttons=field.options.map(opt=>{
   const btn=el('button',{type:'button',className:'cbtn','aria-pressed':'false',textContent:opt})
   btn.addEventListener('click',()=>choose(btn.getAttribute('aria-pressed')==='true'?'':opt))
   return btn
  })
  chipSelectors.set(field.key,choose)
  nodes.push(el('div',{className:'chip-field'},
   el('span',{className:'clabel',textContent:field.label+(field.required?'':' (선택)')}),
   el('div',{className:'chip-list',role:'group','aria-label':field.label},...buttons),
   hidden))
 })

 const textWrap=el('div',{className:'text-fields'})
 textFields.forEach(field=>{
  const input=el(field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(input.tagName==='INPUT')input.type=field.type
  else input.rows=3
  textWrap.append(el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input))
 })
 nodes.push(textWrap)

 $('#fields').replaceChildren(...nodes)
 $('#consent+span').textContent=data.consentText
 form.hidden=false

 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const values=Object.fromEntries(new FormData(form))
  const missing=selectFields.find(f=>f.required&&!values[f.key])
  if(missing){
   result.textContent=`'${missing.label}' 항목을 선택해 주세요.`
   return
  }
  const button=$('button[type="submit"]',form)
  button.disabled=true
  result.textContent='보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   $$('.cbtn',form).forEach(b=>b.setAttribute('aria-pressed','false'))
   $$('input[type="hidden"]',form).forEach(i=>{i.value=''})
   key=crypto.randomUUID()
   result.textContent='상담 신청이 접수되었습니다. 원하는 시간에 연락드리겠습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

const NIGHT_FROM=16,DAILY_HOURS=8,EXTRA_RATE=.5
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원'
const hourText=n=>{const h=Math.floor(n),m=Math.round((n-h)*60);return [h||!m?h+'시간':'',m?m+'분':''].filter(Boolean).join(' ')}
const clockText=v=>{const t=(v+6)%24;return `${v+6>=24?'다음 날 ':''}${Math.floor(t)}시${t%1?' 30분':''}`}
const [start,end,wage]=['#in','#out','#wage'].map(id=>$(id))
function place(node,from,length){
 node.style.left=from/24*100+'%'
 node.style.width=length/24*100+'%'
 node.hidden=length<=0
}
function calculate(){
 const from=Number(start.value),to=Number(end.value),pay=Number(wage.value.replace(/\D/g,''))
 const stay=to-from,rest=stay>=9?1:stay>=4.5?.5:0,work=stay-rest
 const over=Math.max(0,work-DAILY_HOURS),dark=Math.max(0,to-Math.max(from,NIGHT_FROM)),night=Math.min(dark,work)
 place($('#base'),from,stay-over)
 place($('#over'),to-over,over)
 place($('#dark'),to-dark,dark)
 const rows=[['#94a3b8','일한 시간',work,work*pay],['#e11d48','연장 가산',over,over*pay*EXTRA_RATE],['#818cf8','야간 가산',night,night*pay*EXTRA_RATE]]
 $('#rows').replaceChildren(...rows.map(([color,label,time,amount])=>el('div',{},el('i',{style:`background:${color}`}),el('dt',{textContent:label}),el('dd',{textContent:hourText(time)}),el('dd',{textContent:won(amount)}))))
 $('#sum').textContent=won(rows.reduce((sum,row)=>sum+row[3],0))
 start.setAttribute('aria-valuetext',clockText(from))
 end.setAttribute('aria-valuetext',clockText(to))
 window.workday={from,to,over,sum:rows.reduce((sum,row)=>sum+row[3],0),extra:rows[1][3]+rows[2][3],fromText:clockText(from),toText:clockText(to)}
 dispatchEvent(new CustomEvent('worktime',{detail:window.workday}))
}
start.addEventListener('input',()=>{start.value=Math.min(start.value,end.value-1);calculate()})
end.addEventListener('input',()=>{end.value=Math.max(end.value,Number(start.value)+1);calculate()})
wage.addEventListener('input',()=>{const n=wage.value.replace(/\D/g,'').slice(0,6);wage.value=n?Number(n).toLocaleString('ko-KR'):'';calculate()})
calculate()

let allWorks=[]
function renderWorks(filter){
 const shown=filter==='전체'?allWorks:allWorks.filter(item=>item.fields.side===filter)
 $('#work-grid').replaceChildren(...shown.map((item,i)=>el('article',{className:'work-card','data-side':item.fields.side||''},
  el('span',{className:'w-tag',textContent:`${item.fields.side||''} · ${String(i+1).padStart(2,'0')}`}),
  el('h3',{textContent:item.title}),
  el('p',{textContent:item.excerpt}))))
 $$('[data-side-tab]').forEach(btn=>btn.setAttribute('aria-selected',String(btn.dataset.sideTab===filter)))
}
$$('[data-side-tab]').forEach(btn=>btn.addEventListener('click',()=>renderWorks(btn.dataset.sideTab)))
$$('[data-pick-side]').forEach(link=>link.addEventListener('click',()=>{
 const side=link.dataset.pickSide
 renderWorks(side)
 chipSelectors.get('side')?.(side)
}))

board('works',items=>{allWorks=items;renderWorks('전체')})
board('deadlines',(items,target)=>{
 const longest=Math.max(...items.map(item=>Number(item.fields.days)||0),1)
 target.replaceChildren(...items.map(item=>el('li',{className:'due-card'},
  el('b',{className:'due-limit',textContent:item.fields.limit||''}),
  el('h3',{textContent:item.title}),
  el('p',{textContent:item.excerpt}),
  el('div',{className:'due-bar'},el('span',{style:`--w:${(Number(item.fields.days)||0)/longest*100}%`})))))
})
const photoOf=item=>item.imageKey?mediaUrl(item.imageKey):/^shop-[1-3]$/.test(item.slug)?'/'+item.slug+'.webp':''
board('shops',(items,target)=>target.replaceChildren(...items.filter(photoOf).slice(0,3).map(item=>el('figure',{},el('img',{src:photoOf(item),alt:item.imageAlt||item.title}),el('figcaption',{textContent:item.title})))))
board('fees',(items,target)=>target.replaceChildren(...items.map(item=>el('div',{className:'fee-cell'},
 el('div',{},el('h3',{textContent:item.title}),item.excerpt?el('p',{textContent:item.excerpt}):null),
 el('strong',{textContent:item.fields.price||''})))))
