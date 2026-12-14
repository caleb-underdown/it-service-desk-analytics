const $=id=>document.getElementById(id),day=1440,month=i=>(Date.UTC(2026,i,1)-Date.UTC(2026,0,1))/60000
const fmt=(m,time=false)=>new Date(Date.UTC(2026,0,1)+m*60000).toLocaleString('en-US',{month:'short',day:'numeric',...(time?{year:'numeric',hour:'numeric',minute:'2-digit'}:{}),timeZone:'UTC'})
const num=x=>x.toLocaleString('en-US'),targets=[0,4,12,48,96],categories=[...new Set(records.map(x=>x[2]))]
for(let [id,options] of [['cat',categories],['loc',[...new Set(records.map(x=>x[5]))]]])options.sort().forEach(x=>$(id).add(new Option(x,x)))
const data=records.map(([a,b,c,t,p,l,h,tech,first],i)=>({tech,first,a,b:b??Infinity,c,t,p,l,h,id:'IT-'+(31001+i),target:targets[p]*60}))
let start,end,list,active,view,points,flow=false,page=0,desc=true
const count=(arr,test)=>arr.reduce((s,x)=>s+Number(test(x)),0)
const sla=x=>x.b<end?(x.b-x.a<=x.target?'Met':'Missed'):(end-x.a>x.target?'Overdue':'Within target')
function group(a,b){
 const incoming=count(list,x=>x.a>=a&&x.a<b),resolved=list.filter(x=>x.b>=a&&x.b<b),open=count(list,x=>x.a<b&&x.b>=b),met=count(resolved,x=>x.b-x.a<=x.target)
 return {a,b,incoming,resolved:resolved.length,open,met,rate:resolved.length?100*met/resolved.length:null}
}
const blue='#164ac5',green='#008574',orange='#dc562a',navy='#193972'
function spark(k,color){
 const vals=points.map(x=>x[k]),min=Math.min(...vals),max=Math.max(...vals)
 if(vals.includes(null))return ''
 return `<svg aria-hidden="true" viewBox="0 0 94 40" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" points="${vals.map((v,i)=>`${i*93/(vals.length-1)},${max===min?20:36-32*(v-min)/(max-min)}`).join(' ')}"/></svg>`
}
function render(){
 const m=+$('period').value
 const [first,last]=m===0?[0,6]:m===7?[0,3]:m===8?[3,6]:[m-1,m]
 start=month(first);end=month(last)
 list=data.filter(x=>(!$('cat').value||x.c===$('cat').value)&&(!$('priority').value||x.p===+$('priority').value)&&(!$('loc').value||x.l===$('loc').value))
 active=list.filter(x=>x.a<end&&x.b>=start)
 const g=group(start,end),opening=g.open+g.resolved-g.incoming,step=(last-first===6?7:last-first===3?4:1)*day
 points=[]
 for(let t=start;t<end;t+=step)points.push(group(t,Math.min(t+step,end)))
 $('metrics').innerHTML=[['New tickets','incoming',blue,`${(g.incoming/(last-first)).toFixed(0)} per month`],['Resolved','resolved',green,`${num(count(active,x=>x.a<start&&x.b<end))} from prior periods`],['Open at close','open',orange,`Started with ${num(opening)}`],['Resolution SLA','rate',navy,`${num(g.met)} of ${num(g.resolved)} on time`]].map(([n,k,c,sub])=>`<div><h3>${n}</h3><strong>${k==='rate'?g.rate===null?'—':g.rate.toFixed(1)+'%':num(g[k])}</strong>${spark(k,c)}<small>${sub}</small></div>`).join('')
 const peers=data.filter(x=>(!$('priority').value||x.p===+$('priority').value)&&(!$('loc').value||x.l===$('loc').value))
 const totals=categories.map(c=>[c,count(peers,x=>x.c===c&&x.a>=start&&x.a<end)]).sort((a,b)=>b[1]-a[1])
 $('bars').innerHTML=totals.map(([c,n])=>`<button aria-pressed="${$('cat').value===c}" data-category="${c}"><span class="row"><span>${c}</span><strong>${num(n)}</strong></span><b><i style="width:${100*n/Math.max(1,totals[0][1])}%"></i></b></button>`).join('')
 const late=count(active,x=>sla(x)==='Overdue'),delta=opening-g.open
 const change=delta===0?`The queue held steady at ${g.open}.`:`The backlog ${delta>0?'fell':'rose'} from ${opening} to ${g.open}${opening?` (${+(100*Math.abs(delta)/opening).toFixed(1)}%)`:''}.`
 $('insight').innerHTML=`<div><strong>Queue review</strong>${active.length?change+' '+(late?`${late} open ${late===1?'ticket is':'tickets are'} past the resolution target.`:g.open?'All open tickets are within target.':'No tickets remain open.'):'No matching tickets. Try a different priority or location.'}</div>${active.length?`<button id="investigate">${late?'Review overdue':g.open?'Review open tickets':'Review resolved'} ↓</button>`:''}`
 const recent=active.filter(x=>x.a>=start&&x.b<end)
 if(recent.length&&g.resolved>recent.length){
  const recentRate=100*count(recent,x=>sla(x)==='Met')/recent.length
  $('insight').firstElementChild.insertAdjacentHTML('beforeend','<p>Of the '+num(recent.length)+' tickets both opened and resolved in this period, '+recentRate.toFixed(1)+'% met target. Including carryover, '+g.rate.toFixed(1)+'% met target.</p>')
 }
 if($('investigate'))$('investigate').onclick=()=>{$('status').value=late?'over':g.open?'open':'out';$('q').value='';filter();$('queue').scrollIntoView()}
 deeper();draw();filter()
}
function draw(){
 if(!points)return
 const w=Math.max(250,$('plot').clientWidth),h=231,L=36,R=w-12,T=13,B=202
 const opening=points[0].open+points[0].resolved-points[0].incoming
 const series=flow?points:[{open:opening,b:start},...points]
 const peak=Math.max(1,...series.map(p=>flow?Math.max(p.incoming,p.resolved):p.open))
 const step=Math.pow(10,Math.floor(Math.log10(peak/4))),inc=Math.max(1,Math.ceil(peak/(4*step))*step)
 const y=n=>B-n/(inc*4)*(B-T),dx=(R-L)/(series.length-(flow?0:1)),x=i=>L+(i+(flow ? .5 : 0))*dx
 let out=`<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="Ticket counts over time"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${blue}" stop-opacity=".22"/><stop offset="1" stop-color="${blue}" stop-opacity=".015"/></linearGradient></defs>`
 for(let i=0;i<=4;i++)out+=`<path d="M${L} ${y(i*inc)}H${R}" stroke="#dee5f0" stroke-dasharray="4 3"/><text x="${L-8}" y="${y(i*inc)+4}" text-anchor="end">${i*inc}</text>`
 if(!flow){
 const line=series.map((p,i)=>`${x(i)},${y(p.open)}`).join(' ')
 out+=`<polygon points="${L},${B} ${line} ${R},${B}" fill="url(#fill)"/><polyline points="${line}" fill="none" stroke="${blue}" stroke-width="3" stroke-linejoin="round"/>`
 }
 const labels=Math.min(series.length-1,Math.max(2,Math.floor((R-L)/83)))
 const ticks=Array.from({length:labels+1},(_,i)=>Math.round(i*(series.length-1)/labels))
 const info=[]
 series.forEach((p,i)=>{
 const xx=x(i)
 if(flow)for(let [val,offset,c] of [[p.incoming,-.4,blue],[p.resolved,.02,green]])out+=`<rect x="${xx+dx*offset}" width="${dx*.37}" y="${y(val)}" height="${B-y(val)}" fill="${c}" rx="1"/>`
 else out+=`<circle cx="${xx}" cy="${y(p.open)}" r="${i===series.length-1?5:3}" stroke="white" stroke-width="1.3" fill="${i===series.length-1?orange:blue}"/>`
 if(ticks.includes(i))out+=`<text x="${i===0?L:i===series.length-1?R:xx}" y="225" text-anchor="${i===0?'start':i===series.length-1?'end':'middle'}">${fmt(p.b===start?start:p.b-1)}</text>`
 info.push(p.b===start?`${fmt(start)} opening · ${opening} tickets`:`${fmt(p.a)}${p.b-p.a>day?' – '+fmt(p.b-1):''} · ${p.incoming} new · ${p.resolved} resolved · ${p.open} open`)
 })
 info.forEach((a,i)=>{out+=`<rect tabindex="0" role="img" aria-label="${a}" data-i="${i}" x="${x(i)-dx/2}" y="${T}" width="${dx}" height="${B-T}" fill="transparent"/>`})
 $('plot').innerHTML=out+'</svg>'
 $('legend').innerHTML=flow?`<i style="background:${blue}"></i>New<i style="background:${green}"></i>Resolved`:`${opening} opening &nbsp; → &nbsp; ${points.at(-1).open} closing`
 $('chartTitle').textContent=flow?'Ticket volume':'Open backlog'
 $('backlog').setAttribute('aria-pressed',!flow);$('flow').setAttribute('aria-pressed',flow)
 $('readout').textContent=info.at(-1)
 for(const el of $('plot').querySelectorAll('[data-i]')){
 el.onfocus=el.onpointerenter=el.onclick=()=>{$('readout').textContent=info[el.dataset.i];el.setAttribute('fill','#1849c411')}
 el.onblur=el.onpointerleave=()=>el.setAttribute('fill','transparent')
 }
}
function filter(){
 const q=$('q').value.trim().toLowerCase(),status=$('status').value
 view=active.filter(x=>[x.id,x.t,x.c,x.l,x.h].join(' ').toLowerCase().includes(q)&&({all:true,in:x.a>=start,out:x.b<end,open:x.b>=end,late:sla(x)==='Missed',over:sla(x)==='Overdue'})[status])
 if(desc)view.reverse()
 page=0;table()
}
function table(){
 const from=page*10,to=Math.min(from+10,view.length)
 $('rows').innerHTML=view.slice(from,to).map(x=>`<tr><td><button data-id="${x.id}">${x.id}</button></td><td>${x.t}<small>${x.c} · ${x.l}</small></td><td>P${x.p}</td><td>${fmt(x.a,true)}</td><td>${x.b<end?'Resolved':'Open'}</td><td><span class="badge ${sla(x)==='Met'?'ok':sla(x)==='Within target'?'':'bad'}">${sla(x)}</span></td></tr>`).join('')||'<tr><td colspan="6">No matching tickets. Clear the search or reset filters.</td></tr>'
 $('count').textContent=`${num(view.length)} tickets · ${fmt(start)} – ${fmt(end-1)}, 2026 · Select a ticket ID for details. Export uses these results.`
 $('page').textContent=view.length?`${num(from+1)}–${num(to)} of ${num(view.length)}`:'0 results'
 $('prev').disabled=!page;$('next').disabled=to>=view.length;$('export').disabled=!view.length
 $('sort').textContent=desc?'Opened ↓':'Opened ↑'
}
function modal(content){$('detail').innerHTML=content;document.querySelector('dialog').showModal()}
$('rows').onclick=e=>{
 const x=view.find(x=>x.id===e.target.dataset.id)
 if(!x)return
 modal(`<div class="eyebrow">Fictional record · ${x.id}</div><h2>${x.t}</h2><dl>${Object.entries({Category:x.c,Priority:'P'+x.p,Location:x.l,Channel:x.h,Opened:fmt(x.a,true),Resolved:x.b<end?fmt(x.b,true):'Open at period end','Elapsed time':((Math.min(end,x.b)-x.a)/60).toFixed(1)+' hours',Target:x.target/60+' hours','Resolution SLA':sla(x)}).map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`)
}
$('method').onclick=()=>modal(`<div class="eyebrow">Fictional data · Jan – Jun 2026</div><h2>How to read the dashboard</h2><p>I modeled a six-month banking IT queue based on the scale of my service desk experience. The starting queue includes older inventory, approval and cleanup requests. All ticket IDs, issues, dates, locations and targets are simulated. No employer records were used.</p><p><b>Backlog</b> starts with 200 unresolved tickets from 2025. Add 1,820 new requests and subtract 2,000 resolutions to get 20 open tickets on June 30. That’s a 90% reduction.</p><p><b>Filters</b> recalculate each period from the original timestamps. A ticket stays open until its resolution, even if the work spans several months. The chart uses daily, four-day or weekly intervals, with a shorter final interval when needed.</p><p><b>Resolution SLA</b> is the share of tickets resolved within their service-level agreement target among those closed in the period. Targets use elapsed hours, including nights and weekends, with no pauses. P1 allows 4 hours, P2 allows 12, P3 allows 48 and P4 allows 96. Overdue open tickets are tracked separately.</p><p><b>Ticket explorer</b> includes carryover and new requests. Its search, status and sort apply to the table and CSV only. The category chart keeps other categories visible for comparison. The CSV contains all matched pages. Times use a single simulated local clock.</p>`)
$('export').onclick=()=>{
 const rows=[['Synthetic ticket ID','Issue','Category','Priority','Location','Channel','Opened','Resolved','Status','SLA hours','SLA result','As of'],...view.map(x=>[x.id,x.t,x.c,'P'+x.p,x.l,x.h,fmt(x.a,true),x.b<end?fmt(x.b,true):'',x.b<end?'Resolved':'Open',x.target/60,sla(x),fmt(end-1,true)])]
 const url=URL.createObjectURL(new Blob([rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='fictional-service-desk-'+$('period').selectedOptions[0].textContent.replace(/[^a-z0-9]+/gi,'-')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('bars').onclick=e=>{const b=e.target.closest('button');if(b){$('cat').value=$('cat').value===b.dataset.category?'':b.dataset.category;render()}}
$('filters').onchange=render
$('filters').onreset=()=>{$('q').value='';$('status').value='all';desc=true;flow=false;requestAnimationFrame(render)}
$('status').onchange=$('q').oninput=filter
$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()}
$('sort').onclick=()=>{desc=!desc;filter()}
$('flow').onclick=()=>{flow=true;draw()};$('backlog').onclick=()=>{flow=false;draw()}
window.addEventListener('resize',draw);render()

function deeper(){
 const closed=active.filter(x=>x.b<end),incoming=active.filter(x=>x.a>=start),pending=active.filter(x=>x.b>=end),times=closed.map(x=>x.b-x.a).sort((a,b)=>a-b),n=times.length
 const rate=(arr,fn)=>arr.length?(count(arr,fn)*100/arr.length).toFixed(1)+'%':'—',pair=(a,b)=>`<div class="pair">${a}<b>${b}</b></div>`,met=x=>sla(x)==='Met'
 let freq=new Map()
 for(let x of incoming) freq.set(x.t,(freq.get(x.t)||0)+1)
 $('deep').innerHTML=`<h2>Queue health</h2><p>Current filter selection · Elapsed hours from opening to resolution</p><div class="grid4"><div><h3>Median resolution</h3><strong>${n?((times[(n-1)>>1]+times[n>>1])/120).toFixed(1)+' h':'—'}</strong>First-contact resolution · ${rate(closed,x=>x.first)}<h3>On-time closures</h3>${pair('New',rate(closed.filter(x=>x.a>=start),met))+pair('Carry-in',rate(closed.filter(x=>x.a<start),met))}</div><div><h3>Open by age</h3>${['Under 1 day','1 to <3 days','3 to <7 days','7+ days'].map((a,i)=>pair(a,count(pending,x=>[1,3,7,Infinity].findIndex(t=>end-x.a<t*day)===i))).join('')}</div><div><h3>SLA · met / closed</h3>${[1,2,3,4].map(p=>{let set=closed.filter(x=>x.p===p);return pair('P'+p+' · '+targets[p]+'h',count(set,met)+' / '+set.length)}).join('')}</div><div><h3>Active / resolved</h3>${[...new Set(data.map(x=>x.tech))].sort().map(t=>pair(t,count(active,x=>x.tech===t)+' / '+count(closed,x=>x.tech===t))).join('')}</div></div><h3>Most frequent issues · new requests</h3>${[...freq].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([a,b])=>pair(a,b)).join('')||'No new requests'}<p>Repeated titles can suggest a documentation need. They do not identify repeat callers. Owners and first-contact flags are simulated. The latter mark a sample of new H1 tickets resolved within four hours, divided by all closures. Workload includes carry-in and new assignments.</p>`
}
