const hc=document.getElementById('hc'),pc=document.getElementById('pc'),el=(t,c,h)=>{const e=document.createElement(t);e.className=c;e.innerHTML=h||'';return e};
if(hc){const S=[...hc.querySelectorAll('fieldset')],o=document.getElementById('hcr'),bar=el('div','bar','<i></i>'),nav=el('div','nav2','<button type="button">Back</button><button type="button">Next</button>');let i=0;
S.forEach(s=>{s.className='step';s.querySelectorAll('label').forEach((l,j)=>{const r=l.firstElementChild;r.required=false;l.replaceChildren(r,el('span','',j?'<b>✕</b>No or not sure':'<b>✓</b>Yes'))})});
hc.querySelector(':scope>button').remove();hc.prepend(bar);hc.append(nav);
const go=n=>{i=n;S.forEach((s,k)=>s.hidden=k!==i);bar.firstChild.style.width=(i+1)/8*100+'%'};
const done=()=>{const a=S.map(s=>+(s.querySelector(':checked')||{}).value||0),n=a.reduce((x,y)=>x+y),t=!(a[2]&&a[3]&&a[4])?5:!a[5]?1:3;hc.hidden=true;o.hidden=false;window.gtag&&gtag('event','health_check_complete',{score:n});
o.innerHTML=`<div class="ring2" style="--p:${n/8*100}">${n}/8</div><p>${n>=7?'Strong basics.':n>=4?'Some gaps to close.':'Several risks need attention.'}</p><button type="button" class="go" data-ask="${t}">Act on my result</button> <button type="button" id="again">Start again</button>`;
o.querySelector('#again').onclick=()=>{hc.reset();hc.hidden=false;o.hidden=true;go(0)}};
const next=()=>{if(!S[i].querySelector(':checked'))return;i<7?go(i+1):done()};
nav.children[0].onclick=()=>i&&go(i-1);nav.children[1].onclick=next;
let tm;hc.addEventListener('click',e=>{if(e.target.closest('label')&&e.target.tagName!=='INPUT'){clearTimeout(tm);tm=setTimeout(next,300)}});hc.onsubmit=e=>{e.preventDefault();next()};go(0)}
if(pc){pc.querySelectorAll('[data-w]').forEach(inp=>{const l=inp.parentElement,name=l.firstChild.textContent,row=el('div','row'),s=el('div','stp');inp.setAttribute('aria-label',name);
const b=(t,d)=>{const x=el('button','',t);x.type='button';x.setAttribute('aria-label',(d>0?'Add ':'Remove ')+name);x.onclick=()=>{inp.value=Math.min(50,Math.max(0,+inp.value+d));run()};return x};
s.append(b('−',-1),inp,b('+',1));row.append(el('span','',name),s);l.replaceWith(row)});
const hr=document.getElementById('hrs'),lab=el('b','');hr.type='range';hr.after(lab);
const run=()=>{let w=0;pc.querySelectorAll('[data-w]').forEach(i=>{w+=(+i.value||0)*i.dataset.w;i.closest('.row').classList.toggle('on',+i.value>0)});const h=+hr.value,wh=w*h/.85,r=x=>Math.ceil(x/10)*10;lab.textContent=h+' h';
document.getElementById('pcr').innerHTML=w?`<div class="stats"><div><b>${w} W</b>Load</div><div><b>${r(w*1.25/.6)} VA</b>Minimum UPS rating</div><div><b>${r(wh/.85)} Wh</b>Lithium battery</div><div><b>${r(wh/.5)} Wh</b>Lead-acid battery</div></div>`+(h>1?'<p>For more than an hour, consider an inverter or DC backup unit with a lithium battery.</p>':''):'<p>Add at least one device.</p>'};
pc.oninput=run;pc.onsubmit=e=>e.preventDefault();run()}
