(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s)),clamp=(p,a=0,b=1)=>Math.min(b,Math.max(a,p)),range=(p,a,b)=>clamp((p-a)/(b-a)),ease=p=>p*p*(3-2*p),lerp=(a,b,t)=>a+(b-a)*t;
const root=document.documentElement,sections=$$('[data-scene]'),track=$('.work-track'),workCards=$$('.work-card'),serviceCards=$$('.service-card'),serviceTabs=$$('.service-tabs button'),reelImages=$$('.reel-images img'),processSteps=$$('.process-steps article');
const optics=[['01 / FOCUS','Ideas<br>in focus.','Every strong image starts with an intentional point of view.'],['02 / APERTURE','Open up<br>possibility.','Creative direction shapes what is seen, what is felt, and what stays with us.'],['03 / EXPOSURE','Bring it<br>to light.','Production turns an idea into something people can see.']];
const frames={},state={},triggers=[];let motion=true,scheduled=0,drag=null,serviceIndex=-1,workIndex=-1,opticIndex=-1,menuOpen=false,reelIndex=-1,manualMontage=0,lastNow=performance.now(),prevScroll=scrollY;
const hasGSAP=!!(window.gsap&&window.ScrollTrigger);root.dataset.motionEngine=hasGSAP?'gsap-scrolltrigger':'native-fallback';if(hasGSAP)gsap.registerPlugin(ScrollTrigger);
const set=(el,styles)=>{if(el)Object.assign(el.style,styles);};
const num=(i,n=2)=>String(i).padStart(n,'0');
const distance=el=>Math.max(1,el.offsetHeight-el.querySelector('.pin').offsetHeight);
const read=el=>clamp(-el.getBoundingClientRect().top/distance(el));
const goto=(section,p)=>scrollTo({top:Math.max(0,scrollY+section.getBoundingClientRect().top+clamp(p)*distance(section)),behavior:'auto'});
const isNear=el=>{const r=el.getBoundingClientRect();return r.bottom>-innerHeight*.5&&r.top<innerHeight*1.5;};
const videoVisible=new Set();
function videoControl(el,visible){if(!el)return;const should=visible&&motion&&!document.hidden;if(should){if(!el.getAttribute('src')&&!el.dataset.failed)el.src=el.dataset.src;if(!el.dataset.failed&&el.paused)el.play().catch(()=>{});videoVisible.add(el);}else{el.pause();videoVisible.delete(el);}}
$$('video[data-src]').forEach(v=>{v.addEventListener('loadeddata',()=>v.classList.add('ready'));v.addEventListener('error',()=>{v.dataset.failed='1';v.classList.remove('ready');});});
// Keep the existing hero footage looping even when scroll animation is idle.
const heroVideo=$('#hero-video'),heroSection=$('#home');
const reelPreview=$('#reel-preview');
const markVideo=$('#mark-video');
const backgroundVideos=[heroVideo,reelPreview,markVideo].filter(Boolean);
const pendingVideos=new WeakSet(),fallbacks=new WeakMap();
function useFallback(v){
 if(fallbacks.has(v))return;
 const img=document.createElement('img');
 img.alt='';img.setAttribute('aria-hidden','true');
 img.style.cssText=v.style.cssText;
 if(v===heroVideo||v===markVideo)img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none';
 img.style.display='none';
 v.after(img);fallbacks.set(v,img);
 img.onload=()=>{v.style.display='none';v.pause();img.style.display='block';};
 img.onerror=()=>{img.remove();fallbacks.delete(v);};
 img.src=v.dataset.fallback;if(img.complete&&img.naturalWidth)img.onload();
}
function tryBackground(v){
 if(document.hidden||fallbacks.has(v)||!v.paused||pendingVideos.has(v))return;
 v.defaultMuted=true;v.muted=true;v.playsInline=true;
 pendingVideos.add(v);
 Promise.resolve(v.play()).catch(e=>{if(e.name==='NotAllowedError'||e.name==='NotSupportedError')useFallback(v);}).finally(()=>pendingVideos.delete(v));
}
function maintainHero(){tryBackground(heroVideo);}
backgroundVideos.forEach(v=>{
 if(v.readyState>=2)v.classList.add('ready');
 v.controls=false;v.defaultMuted=true;v.muted=true;v.autoplay=true;v.loop=true;v.playsInline=true;
 v.addEventListener('canplay',()=>tryBackground(v));
 v.addEventListener('error',()=>useFallback(v));
 tryBackground(v);
});
function resumeBackground(){backgroundVideos.forEach(tryBackground);}
window.addEventListener('pageshow',resumeBackground);
window.addEventListener('scroll',resumeBackground,{passive:true});
document.addEventListener('visibilitychange',resumeBackground);
setInterval(resumeBackground,1000);
// Detect stalled media even when the browser reports paused=false.
const playbackHealth=new WeakMap();
setInterval(()=>{
 if(document.hidden)return;
 backgroundVideos.forEach(v=>{
  if(fallbacks.has(v))return;
  const rect=v.getBoundingClientRect();
  if(rect.bottom<=0||rect.top>=innerHeight){playbackHealth.delete(v);return;}
  const t=v.currentTime,old=playbackHealth.get(v);
  const stalled=old&&Math.abs(t-old.time)<.02;
  const count=stalled?old.count+1:0;
  playbackHealth.set(v,{time:t,count});
  if(count===2){try{v.currentTime=Math.min(t+.05,Math.max(0,(v.duration||t+1)-.1));}catch{}tryBackground(v);}
  if(count>=4)useFallback(v);
 });
},1000);
function activateService(i){if(i===serviceIndex)return;serviceIndex=i;serviceTabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));$('#service-count').textContent=num(i+1)+' / 03';}
function activateWork(i){if(i===workIndex)return;workIndex=i;$('#work-count').textContent=num(i+1)+' / '+num(workCards.length);workCards.forEach((c,j)=>c.classList.toggle('current',j===i));}
function activateOptic(i){if(i===opticIndex)return;opticIndex=i;$('#optic-number').textContent=optics[i][0];$('#optic-title').innerHTML=optics[i][1];$('#optic-description').textContent=optics[i][2];}
function render(name,p){
 p=clamp(p);frames[name]=p;const phone=innerWidth<=720;
 if(name==='opening'){
 const a=ease(range(p,.05,.38)),b=ease(range(p,.24,.62)),c=ease(range(p,.46,.86));
 const markAlpha=1-ease(range(p,.16,.37)),heroAlpha=ease(range(p,.40,.74)),worldAlpha=ease(range(p,.13,.30))*(1-ease(range(p,.49,.68)));
 set($('.title-mark'),{transform:'translate(-50%,-50%) scale('+(1+a*7.5)+') rotate('+(a*-2)+'deg)',opacity:String(markAlpha)});
 set($('.hero-film'),{opacity:String(heroAlpha),transform:'scale('+(1.25-.25*c)+')'});
 set($('.hero-world'),{opacity:'0'});$('.hero-world').style.setProperty('--iris',(a*170)+'deg');
 set($('.hero-copy'),{opacity:String(c),transform:'translateY('+((1-c)*45)+'px)',pointerEvents:c>.6?'auto':'none'});
 $$('.hero-copy h1 i').forEach((x,i)=>set(x,{transform:'translateY('+((1-ease(range(p,.51+i*.07,.70+i*.07)))*112)+'%)'}));
 $('#scene-caption').textContent=p<.25?'01 / OPENING TITLES':p<.60?'02 / THROUGH THE LENS':'03 / THE STUDIO';
 $('#hero-progress').textContent=num(Math.round(p*100))+'%';
 const scrollCue=$('.scroll-indicator');scrollCue.style.opacity=String(1-range(p,.7,1));
 const section=$('#home');if(markAlpha>.2&&isNear(section))tryBackground(markVideo);maintainHero();
 }
 if(name==='reel'){
 const spread=ease(range(p,.08,.67)),p2=ease(range(p,.65,1)),base=phone?45:30;
 set($('.reel-screen'),{width:lerp(base,100,spread)+'vw',height:lerp(phone?52:62,100,spread)+'%',maxHeight:'100%',transform:'scale('+(1+p2*.025)+')'});
 const x=(phone?35:110)*spread;set($('.reel-word.left'),{transform:'translate(-'+x+'%,-50%)',opacity:String(1-range(p,.25,.72))});set($('.reel-word.right'),{transform:'translate('+x+'%,-50%)',opacity:String(1-range(p,.25,.72))});
 const idx=Math.min(reelImages.length-1,Math.floor(range(p,.12,.98)*reelImages.length));
 if(reelIndex!==0){reelIndex=0;reelImages.forEach((im,i)=>im.style.opacity=i===0?'1':'0');}
 reelImages.forEach((im,i)=>{if(i===idx)im.style.transform='scale('+(1.14-.11*spread)+') translateX('+((p-.5)*3)+'%)';});
 }
 if(name==='work'){
 const travel=Math.max(0,track.scrollWidth-$('.work-window').clientWidth),x=travel*p;
 set(track,{transform:'translate3d('+(-x)+'px,0,0)'});$('.work-progress i').style.transform='scaleX('+p+')';
 const center=innerWidth*.48;let nearest=0,best=Infinity;
 workCards.forEach((card,i)=>{const d=(card.offsetLeft-x+card.offsetWidth*.5-center)/innerWidth;if(Math.abs(d)<best){best=Math.abs(d);nearest=i;}const el=card.querySelector('.work-open'),im=el.querySelector('img');set(el,{transform:'perspective(1000px) rotateY('+clamp(-d*18,-15,15)+'deg) translateZ('+(-Math.min(1,Math.abs(d))*32)+'px)'});set(im,{transform:'translateX('+clamp(d*8,-6,6)+'%) scale(1.13)'});});activateWork(nearest);
 }
 if(name==='services'){
 const q=p*(serviceCards.length-1),i=Math.round(q);activateService(i);
 serviceCards.forEach((card,j)=>{const d=j-q,older=d<0,behind=Math.max(0,d);let y,sc,rot,op;
 if(older){const a=clamp(-d);y=-a*(phone?28:24);sc=1-a*.12;rot=-a*9;op=1-ease(a);}
 else{y=behind*(phone?100:82);sc=1+Math.min(behind,1)*.02;rot=behind*4;op=1-range(behind,1,1.8);}
 set(card,{transform:'translate3d(0,'+y+'%,0) scale('+sc+') rotateX('+rot+'deg)',opacity:String(op),zIndex:String(10+j),visibility:op<.005?'hidden':'visible'});
 });
 }
 if(name==='optics'){
 const i=Math.min(2,Math.floor(p*3));activateOptic(i);const t=(p*3)%1;
 set($('.optic-copy'),{opacity:String(.85+.15*Math.sin(t*Math.PI))});
 $('.optics-world').style.setProperty('--iris',(p*330)+'deg');
 }
 if(name==='process'){
 $('.process-line i').style.transform='scaleX('+p+')';
 processSteps.forEach((el,i)=>{const v=ease(range(p,i*.19,Math.min(1,.32+i*.19)));set(el,{opacity:String(.22+.78*v),transform:'translateY('+((1-v)*36)+'px)'});});
 }
 if(name==='finale'){
 const a=ease(range(p,.58,.94));set($('.footer-mark'),{opacity:String(a),transform:'translate(-50%,-50%) scale('+(.9+.1*a)+')'});
 }
}
function staticRender(){
 sections.forEach(sec=>{const n=sec.dataset.scene;frames[n]=0;});
 workCards.forEach(c=>set(c.querySelector('.work-open'),{transform:'none'}));
 serviceCards.forEach(c=>set(c,{visibility:'visible',opacity:'1',transform:'none',zIndex:'auto'}));activateService(0);activateWork(0);activateOptic(0);
 set($('.reel-images img'),{opacity:'1'});reelImages.slice(1).forEach(im=>im.style.opacity='0');reelIndex=-1;
 $$('.word-reveal,.parallax-frame img,.cta-line,.process-steps article').forEach(e=>{e.style.removeProperty('clip-path');e.style.removeProperty('transform');e.style.removeProperty('opacity');});
 maintainHero();
}
function setupTriggers(){if(!hasGSAP)return;sections.forEach(sec=>{const name=sec.dataset.scene,s={p:read(sec)};state[name]=s;
 const anim=gsap.fromTo(s,{p:0},{p:1,duration:1,ease:'none',paused:true,immediateRender:false,onUpdate:()=>{if(motion&&isNear(sec)){render(name,s.p);request();}}});
 const st=ScrollTrigger.create({trigger:sec,start:'top top',end:()=>'+='+distance(sec),animation:anim,scrub:0.42,invalidateOnRefresh:true,onRefresh:()=>{if(motion){s.p=read(sec);if(isNear(sec))render(name,s.p);}}});
 triggers.push({st,anim});});ScrollTrigger.refresh();}
function clearTriggers(){triggers.splice(0).forEach(({st,anim})=>{st.kill(false);anim.kill();});}
function request(){if(!scheduled)scheduled=requestAnimationFrame(tick);}
function tick(now){
 scheduled=0;const dt=Math.max(1,Math.min(64,now-lastNow));lastNow=now;
 const docHeight=Math.max(1,root.scrollHeight-innerHeight);$('#page-progress').style.transform='scaleX('+clamp(scrollY/docHeight)+')';
 if(!motion){window.wyldcutMotion={enabled:false,frames,velocity:0};return;}
 let animating=false,active=0;const velocity=(scrollY-prevScroll)/Math.max(1,dt);prevScroll=scrollY;
 sections.forEach((sec,i)=>{if(sec.getBoundingClientRect().top<=innerHeight*.45)active=i;if(!hasGSAP&&isNear(sec)){const name=sec.dataset.scene,tar=read(sec),p=frames[name]??tar,v=lerp(p,tar,1-Math.pow(.001,dt/1000));render(name,Math.abs(v-tar)<.001?tar:v);if(Math.abs(v-tar)>.001)animating=true;}});
 $('#chapter-hud').textContent=num(active+1)+' / '+num(sections.length);
 $$('.word-reveal').forEach(e=>{const r=e.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const v=ease(range(1-r.top/innerHeight,.06,.55));set(e,{clipPath:'inset(0 0 '+(1-v)*100+'% 0)',transform:'translateY('+((1-v)*28)+'px)',opacity:String(.3+.7*v)});}else if(r.bottom<=0)set(e,{clipPath:'inset(0)',transform:'none',opacity:'1'});});
 $$('.parallax-frame img').forEach(im=>{const r=im.parentElement.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const p=clamp((innerHeight-r.top)/(innerHeight+r.height));set(im,{transform:'translate3d(0,'+((p-.5)*10)+'%,0) scale(1.16)'});}});
 const cta=$('.cta'),r=cta.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){const p=ease(clamp((innerHeight-r.top)/(innerHeight+r.height))),m=(1-p)*(innerWidth<=720?32:110);set($('.cta-line'),{transform:'translateX('+(-m)+'px)'});set($('.cta-line.second'),{transform:'translateX('+m+'px)'});}
 if(!isNear($('#home'))){maintainHero();}
 window.wyldcutMotion={enabled:true,frames,velocity};window.dispatchEvent(new Event('wyldcut:frame'));
 if(animating)request();
}
function setMotion(value){motion=value;clearTriggers();root.classList.toggle('no-motion',!motion);if(!motion)staticRender();else{sections.forEach(s=>render(s.dataset.scene,read(s)));setupTriggers();}window.wyldcutMotion={enabled:motion,frames,velocity:0};window.dispatchEvent(new Event('wyldcut:frame'));request();}

addEventListener('scroll',request,{passive:true});addEventListener('resize',request,{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)videoVisible.forEach(v=>v.pause());else{if(motion)render('opening',read($('#home')));request();}});
function setMenu(v){menuOpen=v;$('#menu-toggle').setAttribute('aria-expanded',String(v));$('#menu-overlay').hidden=!v;root.classList.toggle('menu-open',v);if(v&&hasGSAP&&motion)gsap.from('#menu-overlay nav a',{y:28,opacity:0,stagger:.045,duration:.45,ease:'power3.out',clearProps:'all'});}
$('#menu-toggle').addEventListener('click',()=>setMenu(!menuOpen));$$('#menu-overlay a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuOpen)setMenu(false);});
function goWork(i){i=clamp(i,0,workCards.length-1);if(motion){const dx=Math.max(1,track.scrollWidth-$('.work-window').clientWidth);const goal=i===0?0:i===workCards.length-1?1:clamp((workCards[i].offsetLeft-innerWidth*.12)/dx);goto($('#work'),goal);}else workCards[i].scrollIntoView({behavior:'auto',block:'nearest',inline:'center'});activateWork(i);}
$('#prev-work').addEventListener('click',()=>goWork(Math.max(0,workIndex-1)));$('#next-work').addEventListener('click',()=>goWork(Math.min(workCards.length-1,workIndex+1)));
serviceTabs.forEach((b,i)=>b.addEventListener('click',()=>{if(motion)goto($('#services'),i/(serviceCards.length-1));else serviceCards[i].scrollIntoView({block:'center'});activateService(i);}));
track.addEventListener('pointerdown',e=>{if(!motion||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,p:read($('#work')),moved:false};});track.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)){drag.moved=true;try{track.setPointerCapture(e.pointerId)}catch{}goto($('#work'),drag.p-dx/Math.max(1,track.scrollWidth-innerWidth));}});let suppressClick=false;['pointerup','pointercancel','lostpointercapture'].forEach(k=>track.addEventListener(k,()=>{if(drag?.moved){suppressClick=true;setTimeout(()=>suppressClick=false,250);}drag=null;}));
const projectDialog=$('#project-dialog'),reelDialog=$('#reel-dialog');
$$('.work-open').forEach(b=>b.addEventListener('click',()=>{if(suppressClick)return;$('#dialog-title').textContent=b.querySelector('h3').textContent;$('#dialog-category').textContent=b.querySelector('.work-info p').textContent;$('#dialog-image').src=b.querySelector('img').src;projectDialog.showModal();}));
$('#play-reel')?.addEventListener('click',()=>{reelDialog.showModal();const v=$('#dialog-video');v.src=$('#hero-video').dataset.src;v.play().catch(()=>{$('#video-status').textContent='Stock video could not play. The concept montage is available below.';});});
$('#dialog-video').addEventListener('error',()=>{$('#video-status').textContent='Stock video unavailable. Play the illustrative concept montage below.';});
$('#montage-play').addEventListener('click',()=>{clearInterval(manualMontage);$('#dialog-video').pause();const img=$('#montage-image');img.hidden=false;let i=0;img.src=reelImages[0].src;manualMontage=setInterval(()=>{i=(i+1)%reelImages.length;img.src=reelImages[i].src;},1400);});
$$('.dialog-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));reelDialog.addEventListener('close',()=>{$('#dialog-video').pause();clearInterval(manualMontage);$('#montage-image').hidden=true;});
$('#enquiry').addEventListener('submit',e=>{e.preventDefault();const d=new FormData(e.target);const txt=['WYLDCUT MEDIA enquiry draft','Name: '+d.get('name'),'Email: '+d.get('email'),'Company: '+d.get('company'),'Type: '+d.getAll('type').join(', '),'Project: '+d.get('project')].join('\n');const u=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));const a=document.createElement('a');a.href=u;a.download='wyldcut-enquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);$('#form-status').textContent='Enquiry draft saved. No email was sent.';});
const start=performance.now();setInterval(()=>{const t=(performance.now()-start)/1000;$('#timecode').textContent=num(Math.floor(t/3600))+':'+num(Math.floor(t/60)%60)+':'+num(Math.floor(t)%60)+':'+num(Math.floor(t*24)%24);},100);
setMotion(motion);request();
// Opening titles are scroll-driven; advance once on an idle fresh visit.
if(!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let cancelled=false;
 const cancel=()=>{cancelled=true;};
 ['wheel','touchstart','pointerdown','keydown'].forEach(type=>window.addEventListener(type,cancel,{once:true,passive:true}));
 setTimeout(()=>{
  if(cancelled||document.hidden||scrollY>8||!motion)return;
  const target=heroSection.getBoundingClientRect().top+scrollY+distance(heroSection)*.90;
  window.scrollTo({top:target,behavior:'smooth'});
 },2200);
}
document.fonts?.ready.then(()=>{if(hasGSAP&&motion)ScrollTrigger.refresh();request();});
})();