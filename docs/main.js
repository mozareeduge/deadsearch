const stage = document.querySelector('main');
const portrait = matchMedia('(max-aspect-ratio: 4/5)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = ['DECEASED','BURIAL','GRAVE','ROW_IN_SECTION','SECTION','ROUTE_TARGET','CEMETERY_ORG','MATCH','SEARCH_QUERY','VISITOR'];
const indices = ['Betweenness','Degree','PageRank','Harmonic','K-core'];
const trail = [];
const reading = document.querySelector('nav');
const entry = location.hash.slice(1);
let current = names.includes(entry) ? names.indexOf(entry)+10 : Math.max(1,indices.indexOf(entry)+1);
if(current!==1) trail.push(1);

function element(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k,v] of Object.entries(attributes)) node.setAttribute(k,v);
  return node;
}
function plate(id) {
  const box = document.createElement('template');
  box.innerHTML = plates[id];
  return box.content.firstElementChild;
}
const texts = svg => [...svg.querySelectorAll('text')];

// Extend the two portrait approaches with the same face and metric positions.
function mobileApproach(id) {
  const svg = plate(32);
  const source = texts(plate(id));
  const target = texts(svg);
  const firstMetric = source.findIndex(t => t.textContent === 'Degree') - 1;
  for (let i=1;i<=2;i++) target[i].textContent = source[i].textContent;
  target[1].setAttribute('font-size',19);
  target[2].setAttribute('y',278);
  target[2].setAttribute('font-size',24);
  target[3].remove();
  target[4].remove();
  for (const item of source.slice(3,firstMetric)) {
    const row = (+item.getAttribute('y')-468)/44;
    item.setAttribute('x',item.getAttribute('direction') ? 140 : 48);
    item.setAttribute('y',309+row*32);
    item.setAttribute('font-size',item.getAttribute('direction') ? 23 : 17);
    svg.append(item);
  }
  for(let i=0;i<8;i++) target[5+i].textContent = source[firstMetric+i].textContent;
  const related = source.slice(firstMetric+8).filter(t=>names.includes(t.textContent));
  svg.querySelectorAll('polyline').forEach(p=>p.remove());
  for(const [i,t] of target.slice(13).entries()){
    const face=t.previousElementSibling;
    if(!related[i]){
      face.previousElementSibling.remove(); face.remove(); t.remove();
      continue;
    }
    const name=related[i].textContent;
    t.textContent=name;
    const x=+face.getAttribute('x')+56;
    const outgoing = ['GRAVE ROW_IN_SECTION','ROW_IN_SECTION SECTION','SECTION CEMETERY_ORG',
      'ROUTE_TARGET SECTION','MATCH SEARCH_QUERY','MATCH BURIAL','SEARCH_QUERY VISITOR'].includes(names[id-10]+' '+name);
    let [a,b]=i===0?[200,156]:[600,620];
    if(!outgoing) [a,b]=[b,a];
    const y=b-Math.sign(b-a)*7;
    svg.append(element('path',{d:'M'+x+' '+a+'V'+b+'m-4 '+(y-b)+'L'+x+' '+b+'L'+(x+4)+' '+y,fill:'none',stroke:'#12181A'}));
  }
  return svg;
}

function mobileStudy(id){
  const svg=plate(id);
  const labels=texts(svg);
  if(id===20){
    const field=plate(30);
    const burial=texts(field).find(t=>t.textContent==='BURIAL');
    burial.previousElementSibling.previousElementSibling.remove();
    burial.previousElementSibling.remove();
    burial.remove();
    [...field.querySelectorAll('polyline')].forEach((p,i)=>{
      if((i>=6 && i<=9)||i>=16) p.remove();
    });
    const fraction=element('g',{transform:'translate(180 493) scale(.5) translate(-1100 -610)'});
    fraction.append(labels.at(-2),svg.querySelector('rect[width="60"]'),labels.at(-1));
    field.append(fraction);
    return field;
  }
  svg.setAttribute('viewBox','0 0 390 844');
  const place=(t,x,y,size)=>{
    t.setAttribute('x',x); t.setAttribute('y',y); t.setAttribute('font-size',size);
  };
  place(labels[0],24,56,32);
  if(id===21){
    labels.slice(1).forEach((t,i)=>place(t,24,[112,138,169,195,787][i],16));
    svg.querySelectorAll('rect[width="560"]').forEach(r=>r.setAttribute('transform','translate(24 234) scale(.61 .72) translate(-820 -190)'));
    svg.querySelectorAll('polyline').forEach((p,i)=>p.setAttribute('points',i?'240,134 380,134 366,280':'165,107 362,107 366,243'));
  }else{
    svg.querySelectorAll('polyline').forEach(p=>p.setAttribute('transform','translate(24 420) scale(.226 1) translate(-220 -500)'));
    labels.slice(1,5).forEach((t,i)=>place(t,24+(+t.getAttribute('x')-220)*.226,[462,462,id===22?462:380,id===22?462:380][i],15));
    place(labels[5],id===22?286:70,id===22?499:405,19);
    place(labels[6],id===22?365:145,id===22?499:405,19);
    place(labels[7],366,741,20);
  }
  return svg;
}

function control(svg,label,to,nodes,box) {
  const group=element(to==='research'?'a':'g',{'aria-label':label,tabindex:0});
  if(to==='research') group.setAttribute('href','research/index.html');
  else {
    group.setAttribute('role','button');
    group.dataset.to=to;
  }
  group.append(...nodes);
  svg.append(group);
  const {x,y,width,height}=box || group.getBBox();
  const w=Math.max(44,width), h=Math.max(44,height);
  group.append(element('rect',{class:'target',x:x+(width-w)/2,y:y+(height-h)/2,width:w,height:h,fill:'transparent'}));
}

function render(animate=true) {
  const previous = new Map([...stage.querySelectorAll('[data-entity]')].map(g=>[g.dataset.entity,g.getBBox()]));
  const id=current;
  const mobile=portrait.matches;
  // The portrait overview omits depth. Keep the full plate when studying an index.
  const frame=mobile && !(id===1 && location.hash==='#Betweenness') ? ({1:30,10:31,11:32}[id] || id) : id;
  const svg=mobile && id>=20 ? mobileStudy(id) : mobile && id>=12 && id<=19 ? mobileApproach(id) : plate(frame);
  stage.replaceChildren(svg);
  stage.dataset.frame=frame;
  reading.hidden=id>6;
  const labels=texts(svg);
  if(frame===30){
    const link=element('text',{x:24,y:804,'font-family':'Fragment Mono','font-size':14,fill:'#566062'});
    link.textContent='/bzo'; svg.append(link); labels.push(link);
  }
  for(const t of labels){
    if(t.getAttribute('direction')==='rtl'){
      t.setAttribute('lang','fa');
      t.setAttribute('text-anchor',t.getAttribute('text-anchor')==='end'?'start':'end');
    }
    if(t.getAttribute('font-size')==='11') t.style.fontStyle='italic';
  }
  for(const t of labels){
    const label=t.textContent;
    const dest=names.indexOf(label)+10;
    if(dest>=10 && id<20){
      const face=t.previousElementSibling;
      const fa=t.nextElementSibling;
      const nodes=[face.previousElementSibling,face,t];
      if(fa?.getAttribute('direction')==='rtl') nodes.push(fa);
      face.classList.add('face');
      const box=face.getBBox();
      if(t.getComputedTextLength()>box.width-10) {
        t.setAttribute('textLength',box.width-12);
        t.setAttribute('lengthAdjust','spacingAndGlyphs');
      }
      const g=element('g',{'data-entity':label});
      face.before(g);
      g.append(...nodes);
      if(dest!==id) control(svg,label,dest,[g],box);
      const old=previous.get(label);
      if(old && animate && !reduced.matches){
        const dx=old.x-box.x,dy=old.y-box.y;
        g.style.transformOrigin=box.x+'px '+box.y+'px';
        g.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+old.width/box.width+','+old.height/box.height+')'},{transform:'none'}],
          {duration:id<=6?900:1100,easing:'ease-in-out'});
      }
      continue;
    }
    let to;
    if(label==='DeadSearch') to=1;
    else if(label==='/bzo' || label==='سامانه بهشت زهرا') to='research';
    else if(id<=6 && indices.includes(label)) to=indices.indexOf(label)+1;
    else if(id===11 && label.includes('23/36')) to=20;
    else if((id===14 || id===15) && label==='routing(part)') to=21;
    else if(id===13 && label.includes('مکرر')) to=22;
    if(to) control(svg,label,to,[t]);
  }
  if(id===22 || id===23) control(svg,'Fold / unfold',45-id,[...svg.querySelectorAll('polyline'),...labels.slice(1,-1)],mobile?{x:10,y:290,width:370,height:250}:{x:200,y:370,width:1560,height:310});
  if(animate && !reduced.matches) svg.animate([{opacity:.25},{opacity:1}],{duration:280});
}

function go(id,fromIndex=false){
  if(current===id && !(id===1 && location.hash)) return;
  const label=indices[id-1];
  const hash=label && fromIndex ? '#'+label : '';
  if(location.hash!==hash) history.replaceState(null,'',location.pathname+location.search+hash);
  if(id===1) trail.length=0;
  else trail.push(current);
  current=id; render();
}
function back(){
  if(!trail.length) return;
  if(location.hash) history.replaceState(null,'',location.pathname+location.search);
  current=trail.pop(); render();
}
let start;
stage.addEventListener('pointerdown',e=>{
  start=e.target.closest('[role=button],a') ? null : [e.clientX,e.clientY];
});
stage.addEventListener('pointercancel',()=>start=null);
stage.addEventListener('click',e=>{
  const btn=e.target.closest('[data-to]');
  if(e.target.closest('a')) return;
  if(btn) go(+btn.dataset.to,indices.includes(btn.getAttribute('aria-label')));
  else if(start && Math.hypot(e.clientX-start[0],e.clientY-start[1])>24){
    if(current===1 || current===6) go(7-current);
  } else if(current>=10 && !e.target.closest('[data-entity]')) back();
  start=null;
});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape') back();
  if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
    if(current===1 || current===6) go(7-current);
  }
  if((e.key==='Enter'||e.key===' ') && e.target.dataset.to){
    e.preventDefault(); go(+e.target.dataset.to,indices.includes(e.target.getAttribute('aria-label')));
  }
});
portrait.addEventListener('change',()=>render(false));
render(false);
document.fonts.ready.then(()=>render(false));
