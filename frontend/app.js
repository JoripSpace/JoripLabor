const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'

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

/** 게시판 글을 읽어 그린다. 글이 없으면 구역을 숨기고, 읽지 못하면 안내를 남긴다. */
async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 try{
  const items=await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

/** 기본 정보 게시판의 첫 글을 전화번호·주소·안내 문구에 반영한다. */
async function info(){
 try{
  const [item]=await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-mail]').forEach(a=>{a.textContent=fields.email||'';a.href='mailto:'+(fields.email||'');a.hidden=!fields.email})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=await read('forms/consultation')
  if(data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 $('#fields').replaceChildren(...data.fields.map(field=>{
  const input=el(field.type==='select'?'select':field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(field.type==='select'){
   input.add(new Option('선택해 주세요',''))
   field.options.forEach(value=>input.add(new Option(value,value)))
  }else if(input.tagName==='INPUT')input.type=field.type
  else input.rows=4
  return el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input)
 }))
 $('#consent+span').textContent=data.consentText
 form.hidden=false
 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const button=$('button',form)
  button.disabled=true
  result.textContent='보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values:Object.fromEntries(new FormData(form))})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   key=crypto.randomUUID()
   result.textContent='신청이 접수되었습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

// 하루 임금 계산: 5명 이상 사업장의 평일 기준. 막대는 아침 6시부터 다음 날 6시까지다.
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
 const rows=[['ink','일한 시간',work,work*pay],['red','연장 가산',over,over*pay*EXTRA_RATE],['night','야간 가산',night,night*pay*EXTRA_RATE]]
 $('#rows').replaceChildren(...rows.map(([color,label,time,amount])=>el('div',{},el('i',{style:`background:var(--${color})`}),el('dt',{textContent:label}),el('dd',{textContent:hourText(time)}),el('dd',{textContent:won(amount)}))))
 $('#sum').textContent=won(rows.reduce((sum,row)=>sum+row[3],0))
 start.setAttribute('aria-valuetext',clockText(from))
 end.setAttribute('aria-valuetext',clockText(to))
}
start.addEventListener('input',()=>{start.value=Math.min(start.value,end.value-1);calculate()})
end.addEventListener('input',()=>{end.value=Math.max(end.value,Number(start.value)+1);calculate()})
wage.addEventListener('input',()=>{const n=wage.value.replace(/\D/g,'').slice(0,6);wage.value=n?Number(n).toLocaleString('ko-KR'):'';calculate()})
calculate()

board('deadlines',(items,target)=>{
 const longest=Math.max(...items.map(item=>Number(item.fields.days)||0),1)
 target.replaceChildren(...items.map(item=>el('li',{style:`--w:${(Number(item.fields.days)||0)/longest*100}%`},
  el('h3',{textContent:item.title}),el('b',{textContent:item.fields.limit||''}),el('p',{textContent:item.excerpt}),el('u'))))
})
board('works',(items,target)=>$$('ul',target).forEach(list=>list.replaceChildren(...items.filter(item=>item.fields.side===list.dataset.side).map(item=>el('li',{},el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt}))))))
// 관리자에서 대표 이미지를 넣지 않은 초기 업종은 함께 배포한 사진을 쓴다.
const photoOf=item=>item.imageKey?mediaUrl(item.imageKey):/^shop-[1-3]$/.test(item.slug)?'/'+item.slug+'.webp':''
board('shops',(items,target)=>target.replaceChildren(...items.filter(photoOf).slice(0,3).map(item=>el('figure',{},el('img',{src:photoOf(item),alt:item.imageAlt||'',loading:'lazy'}),el('figcaption',{textContent:item.title})))))
board('fees',(items,target)=>target.replaceChildren(...items.map(item=>el('tr',{},el('td',{},item.title,item.excerpt?el('small',{textContent:item.excerpt}):null),el('td',{textContent:item.fields.price||''})))))
