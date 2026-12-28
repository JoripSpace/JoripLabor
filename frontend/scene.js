// 노무사 메인 화면: 24시간 시계의 손잡이를 돌리면 하늘이 바뀌고 하루 임금이 다시 계산된다.
// 값이 바뀔 때만 그리므로 가만히 두면 계산도 멈춘다.
const $=s=>document.querySelector(s)
const NS='http://www.w3.org/2000/svg',OFFSET=6,MAX_PIXELS=1.6e6,R=200
const hero=$('.hero'),canvas=$('#scene'),dial=$('#dial'),inputs={from:$('#in'),to:$('#out')}
// 시각별 하늘색: [시, 위, 아래]
const SKY=[[0,[10,15,38],[34,40,84]],[4.5,[17,24,58],[66,58,110]],[5.5,[62,60,112],[196,112,104]],[6.5,[196,214,232],[255,214,170]],[9,[176,214,240],[236,246,250]],[14,[166,210,241],[240,247,248]],[17,[214,218,224],[255,206,140]],[18,[92,52,92],[214,92,62]],[19.5,[38,34,84],[122,58,96]],[21.5,[13,18,48],[48,44,96]],[24,[10,15,38],[34,40,84]]]
const LIGHT=[6,17.6]
const mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const random=(seed=>()=>((seed=Math.imul(seed^seed>>>15,1|seed)+0x6d2b79f5|0),((seed^seed>>>14)>>>0)/4294967296))(21)
const angle=hour=>(hour-12)/24*Math.PI*2-Math.PI/2
const spot=(hour,r)=>[Math.cos(angle(hour))*r,Math.sin(angle(hour))*r]
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원'

function start(){
 const x=canvas.getContext('2d',{alpha:false})
 let size={w:1,h:1,ratio:1},center=[0,0],reach=300,town=[],day=window.workday,shown={from:day.from,to:day.from+.5,sum:0,sky:day.from},held=null,focus='to',running=false,seen=true,last=0
 const stars=Array.from({length:170},()=>[random(),random()*.8,.5+random()*1.4,.35+random()*.65])
 const clouds=Array.from({length:6},()=>[random(),.1+random()*.4,.6+random()*.9])

 const make=(tag,attrs,parent=dial)=>{const node=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);parent.append(node);return node}
 make('circle',{r:R+38,class:'plate'})
 make('circle',{r:R,class:'ring'})
 for(let h=0;h<24;h++){const [a,b]=spot(h,R-(h%3?13:17)),[c,d]=spot(h,R+(h%3?13:17));make('path',{d:`M${a} ${b}L${c} ${d}`,class:h%3?'tick':'tick big'})}
 for(const h of [6,9,12,15,18,21,24,3]){const [a,b]=spot(h,R-52);make('text',{x:a,y:b+6,class:'hour'}).textContent=h+'시'}
 const arcs=Object.fromEntries(['base','over','dark'].map(key=>[key,make('path',{class:'arc '+key})]))
 const label={sum:make('text',{class:'sum-text',y:14}),time:make('text',{class:'time-text',y:-52}),plus:make('text',{class:'plus-text',y:58})}
 const knobs={}
 for(const [key,name] of [['from','출근'],['to','퇴근']]){
  const g=make('g',{class:'knob '+key,role:'slider',tabindex:0,'aria-label':name+' 시각','aria-valuemin':0,'aria-valuemax':24})
  make('circle',{r:46,class:'touch'},g);make('circle',{r:31,class:'cap'},g);make('text',{y:6},g).textContent=name
  g.addEventListener('pointerdown',event=>{event.preventDefault();held=focus=key;dial.setPointerCapture(event.pointerId);g.focus({preventScroll:true})})
  g.addEventListener('keydown',event=>{
   const step={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5,PageUp:2,PageDown:-2}[event.key]
   if(step){event.preventDefault();set(key,Number(inputs[key].value)+step)}
  })
  knobs[key]=g
 }
 function set(key,value){
  const from=Number(inputs.from.value),to=Number(inputs.to.value)
  const next=key==='from'?clamp(value,0,to-1):clamp(value,from+1,24)
  focus=key
  if(next===Number(inputs[key].value))return
  inputs[key].value=next
  inputs[key].dispatchEvent(new Event('input',{bubbles:true}))
 }
 dial.addEventListener('pointermove',event=>{
  if(!held)return
  const box=dial.getBoundingClientRect(),turn=Math.atan2(event.clientY-box.top-box.height/2,event.clientX-box.left-box.width/2)
  const hour=(turn+Math.PI/2)/(Math.PI*2)*24+12,now=Number(inputs[held].value)
  let value=hour-OFFSET
  while(value-now>12)value-=24
  while(now-value>12)value+=24
  set(held,Math.round(value*2)/2)
 })
 const drop=()=>{held=null}
 dial.addEventListener('pointerup',drop);dial.addEventListener('pointercancel',drop)

 const arc=(from,to,r)=>{
  if(to-from<.02)return ''
  const [a,b]=spot(from+OFFSET,r),[c,d]=spot(to+OFFSET,r)
  return `M${a} ${b}A${r} ${r} 0 ${to-from>12?1:0} 1 ${c} ${d}`
 }
 const skyAt=hour=>{
  const i=Math.max(1,SKY.findIndex(([h])=>h>=hour)),[h0,a0,b0]=SKY[i-1],[h1,a1,b1]=SKY[i],k=(hour-h0)/(h1-h0)
  return [a0.map((v,n)=>mix(v,a1[n],k)),b0.map((v,n)=>mix(v,b1[n],k))]
 }
 const css=(c,a=1)=>`rgba(${c.map(Math.round).join()},${a})`

 // 건물마다 창을 두고, 창마다 불이 꺼지는 시각을 정해 둔다.
 function build(){
  const {w,h}=size,base=h,unit=clamp(w/26,34,72)
  town=[.62,1].map((depth,layer)=>{
   const list=[]
   for(let at=-unit*random();at<w;){
    const wide=unit*(.8+random()*1.5),tall=h*(layer?.09+random()*.13:.17+random()*.17)
    const windows=[],gap=layer?17:12,win=layer?7:4.5
    for(let y=base-tall+gap;y<base-6;y+=gap*1.25)for(let k=gap*.7;k<wide-win-4;k+=gap)if(random()<.72)windows.push([at+k,y,win,16.8+random()*2.2,18.5+random()**1.6*7.5])
    list.push({at,wide,tall,windows});at+=wide+(random()<.3?unit*.3:0)
   }
   return {depth,list}
  })
 }
 function glow(at,r,color,alpha){const g=x.createRadialGradient(...at,0,...at,r);g.addColorStop(0,css(color,alpha));g.addColorStop(1,css(color,0));x.fillStyle=g;x.fillRect(at[0]-r,at[1]-r,r*2,r*2)}
 function disc(at,r,color){x.fillStyle=color;x.beginPath();x.arc(...at,r,0,7);x.fill()}
 function sky(){
  const {w,h,ratio}=size,hour=(shown.sky+OFFSET)%24,[top,low]=skyAt(hour)
  const night=clamp(hour<12?(6.3-hour)/1.6:(hour-17.4)/2.2,0,1)
  x.setTransform(ratio,0,0,ratio,0,0)
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,css(top));g.addColorStop(.86,css(low));x.fillStyle=g;x.fillRect(0,0,w,h)
  if(night>0){
   x.fillStyle='#fff'
   for(const [a,b,r,light] of stars){x.globalAlpha=light*night*(1-b*.6);x.beginPath();x.arc(((a+shown.sky*.006)%1)*w,b*h,r,0,7);x.fill()}
   x.globalAlpha=1
  }
  // 해와 달은 시계 바깥을 돈다.
  const put=t=>{const [a,b]=spot(t,reach);return [a+center[0],b*(b>0?2.4:1)+center[1]]}
  const sun=put(hour),moon=put(hour+12),warm=hour>16||hour<8
  glow(sun,reach*(warm?1.25:.85),warm?[255,150,70]:[255,244,200],.75*(1-night*.75))
  disc(sun,Math.max(30,reach*.13),warm?'#ffb25e':'#fff6d2')
  glow(moon,reach*.55,[190,205,255],.4*night)
  x.globalAlpha=.15+.85*night;disc(moon,Math.max(24,reach*.1),'#f3f1e2')
  x.fillStyle='rgba(170,172,190,.4)';for(const [dx,dy,r] of [[-.3,-.2,.22],[.25,.1,.3],[-.1,.45,.16]]){const m=Math.max(24,reach*.1);x.beginPath();x.arc(moon[0]+dx*m,moon[1]+dy*m,r*m,0,7);x.fill()}
  x.globalAlpha=1
  if(night<1)for(const [a,b,s] of clouds){
   const cx=((a+shown.sky*.022)%1.2-.1)*w,cy=b*h,r=s*w*.028+16
   x.fillStyle=css(warm?[255,232,214]:[255,255,255],.6*(1-night)*(warm?.3:1))
   x.beginPath();for(const [dx,dy,k] of [[-1.7,.25,.62],[-.75,-.12,.95],[.35,-.3,1.15],[1.45,.18,.76]]){x.moveTo(cx+dx*r+k*r,cy+dy*r);x.arc(cx+dx*r,cy+dy*r,k*r,0,7)}x.fill()
  }
  const late=hour<8?hour+24:hour
  town.forEach(({depth,list},layer)=>{
   const shade=low.map((v,i)=>mix(v,[20,26,46][i],layer?.93:mix(.45,.72,night)))
   x.fillStyle=css(shade);x.beginPath()
   for(const b of list)x.rect(b.at,h-b.tall,b.wide,b.tall)
   x.fill()
   x.fillStyle=css([255,214,132],layer?.95:.6)
   x.beginPath()
   for(const b of list)for(const [wx,wy,s,on,off] of b.windows)if(late>on&&late<off)x.rect(wx,wy,s,s*1.35)
   x.fill()
  })
 }
 function face(){
  const {from,to}=shown,rest=day.over?Math.max(0,to-from-day.over*clamp((to-from)/(day.to-day.from),0,1)):to-from
  arcs.base.setAttribute('d',arc(from,from+rest,R))
  arcs.over.setAttribute('d',arc(from+rest,to,R))
  arcs.dark.setAttribute('d',arc(Math.max(from,16),to,R+26))
  for(const key of ['from','to'])knobs[key].setAttribute('transform',`translate(${spot(shown[key]+OFFSET,R)})`)
  label.sum.textContent=won(shown.sum)
 }
 function words(){
  label.time.textContent=`${day.fromText} 출근, ${day.toText} 퇴근`
  label.plus.textContent=day.extra?`가산 임금 ${won(day.extra)} 포함`:'가산 임금 없음'
  for(const key of ['from','to']){knobs[key].setAttribute('aria-valuenow',day[key]);knobs[key].setAttribute('aria-valuetext',day[key+'Text'])}
 }
 function frame(now){
  running=false
  if(!seen)return
  const dt=Math.min(.05,(now-last)/1000||.016);last=now
  const speed=1-Math.exp(-dt*(held?16:3.6)),goal={from:day.from,to:day.to,sum:day.sum,sky:day[focus]}
  let rest=0
  shown=Object.fromEntries(Object.entries(goal).map(([key,value])=>{
   const left=Math.abs(value-shown[key])/(key==='sum'?4000:1)
   if(left<.004)return [key,value]
   rest+=left;return [key,mix(shown[key],value,speed)]
  }))
  sky();face()
  const hour=(shown.sky+OFFSET)%24
  hero.classList.toggle('night',hour<LIGHT[0]||hour>LIGHT[1])
  if(rest)wake()
 }
 function wake(){if(!running&&seen){running=true;requestAnimationFrame(frame)}}
 function measure(){
  const w=hero.clientWidth,h=hero.clientHeight
  if(w===size.w&&h===size.h)return
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(MAX_PIXELS/(w*h)))
  size={w,h,ratio};canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  const box=dial.getBoundingClientRect(),top=hero.getBoundingClientRect()
  center=[box.left-top.left+box.width/2,box.top-top.top+box.height/2];reach=box.width*.56
  build();last=performance.now();wake()
 }
 addEventListener('worktime',event=>{day=event.detail;if(!held){for(const key of ['from','to'])if(document.activeElement===inputs[key])focus=key}words();if(!running)last=performance.now();wake()})
 hero.classList.add('ready')
 words();measure()
 new ResizeObserver(measure).observe(hero)
 new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;if(seen){last=performance.now();wake()}}).observe(hero)
}
if(hero.classList.contains('live')){try{start()}catch(error){console.error(error);hero.classList.remove('live','ready')}}
