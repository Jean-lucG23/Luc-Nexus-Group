document.addEventListener('DOMContentLoaded',()=>{
const track=(n,p)=>window.gtag&&gtag('event',n,p||{}),$=(s,r=document)=>r.querySelector(s),N=['Fix a fault','Health check','Set up devices','Plan a network','Roll out a design','Security or cloud','A website'],W=['Urgent','This week','This month','Just exploring'];
const chips=(n,a,t='radio')=>a.map((v,i)=>`<label class="chip"><input type="${t}" name="${n}" value="${v}"${i||t!=='radio'?'':' checked'}><span>${v}</span></label>`).join('');
const d=document.createElement('dialog');d.className='ask';d.setAttribute('aria-label','Build your request');
d.innerHTML=`<form method="dialog"><button class="x" aria-label="Close">&times;</button></form><h2>Build your request</h2><form class="b"><p>What do you need?</p><div class="set">${chips('need',N,'checkbox')}</div><p>How soon?</p><div class="set">${chips('when',W)}</div><input name="who" placeholder="Your name (optional)" autocomplete="name"><div class="bubble" aria-live="polite"></div><div class="send"><button type="button" data-s="w">Send on WhatsApp</button><button type="button" data-s="e">Send by email</button><button type="button" class="go ai" data-s="c">Request a consultation</button></div><button type="button" class="reset">Reset form</button></form>`;
document.body.appendChild(d);
document.querySelectorAll('.fab').forEach(x=>x.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM18 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></svg><span>Ask us</span>');
const f=$('.b',d),boxes=[...f.querySelectorAll('[name=need]')];
let picked=[];try{picked=JSON.parse(sessionStorage.getItem('lng_req'))||[]}catch(e){}
const msg=()=>`Hello Luc Nexus Group, ${f.who.value?'I am '+f.who.value+'. ':''}I need help with: ${picked.map(i=>N[i]).join(', ')||'(please choose above)'}. Timing: ${f.when.value}.`;
const sync=()=>{try{sessionStorage.setItem('lng_req',JSON.stringify(picked))}catch(e){}
boxes.forEach((x,i)=>x.checked=picked.includes(i));$('.bubble',d).textContent=msg();
document.querySelectorAll('[data-add]').forEach(x=>{const on=picked.includes(+x.dataset.add);x.classList.toggle('added',on);x.textContent=on?'✓ Added to request':'+ Add to my request'});
document.querySelectorAll('.fab').forEach(x=>x.dataset.n=picked.length||'')};
const toast=document.createElement('div');toast.className='toast';toast.setAttribute('role','status');document.body.appendChild(toast);let tm;
f.onchange=()=>{picked=boxes.flatMap((x,i)=>x.checked?[i]:[]);sync()};f.who.oninput=sync;f.onsubmit=e=>e.preventDefault();
f.onclick=e=>{const s=e.target.dataset.s;if(!s)return;if(s==='c'){track('build_request_consultation');location.href=["contact.html?service=Basic%20Network%20Troubleshooting", "contact.html?service=Basic%20Connectivity%20Check", "contact.html?service=Device%20Configuration%20Support", "contact.html?service=Network%20Assessment%20%26%20Design", "contact.html?service=Network%20Implementation%20or%20Deployment", "contact.html?service=Network%20Security%2C%20Optimization%2C%20%26%20Cloud%20Integration", "contact.html?service=Web%20Studio%3A%20Website%20Design%20%26%20Digital%20Presence"][picked[0]]||'contact.html';return}if(!picked.length){$('.bubble',d).textContent='Choose at least one need above.';return}
track('build_request_send',{method:s==='w'?'whatsapp':'email'});if(s==='w')open('https://wa.me/27824720050?text='+encodeURIComponent(msg()),'_blank','noopener');else location.href='mailto:support@lucnexusgroup.com?subject=Website%20request&body='+encodeURIComponent(msg())};
document.addEventListener('click',e=>{const add=e.target.closest('[data-add]');if(add){const k=+add.dataset.add,had=picked.includes(k);picked=had?picked.filter(x=>x!==k):[...picked,k];sync();
toast.textContent=had?'Removed from your request':'Added. Tap “Ask us” to review and send.';toast.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>toast.classList.remove('on'),2600);return}
const b=e.target.closest('[data-ask]');if(!b)return;const t=b.dataset.ask;if(t!==''&&!picked.includes(+t))picked.push(+t);sync();d.showModal();track('build_request_open')});
$('.reset',d).onclick=()=>{f.reset();picked=[];sync()};
addEventListener('lng:sync',sync);sync();
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}));
document.querySelectorAll('.tl>h2,.tl>ul,.tl>p,.explorer').forEach(el=>{el.classList.add('rv');io.observe(el)});
});
