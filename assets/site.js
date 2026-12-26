document.addEventListener('DOMContentLoaded',function(){
'use strict';
var root=document.documentElement;
function $(s,c){return (c||document).querySelector(s)}
function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))}
function mk(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;return e}
function clamp(x,a,b){return x<a?a:x>b?b:x}
function lerp(a,b,t){return a+(b-a)*t}
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
var meta=$('meta[name=theme-color]');

/* ── Smooth scroll (Lenis). Falls back to native if the CDN is blocked. ── */
var lenis=null;
if(!reduced&&window.Lenis){lenis=new Lenis({duration:1.15,easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t))}})}

/* ── One animation loop drives every scroll/pointer effect ── */
var hooks=[],sy=scrollY,vel=0,dir=1;
function frame(t){
  if(lenis)lenis.raf(t);
  var ny=scrollY,d=ny-sy;sy=ny;vel=lerp(vel,d,.18);if(Math.abs(d)>.5)dir=d>0?1:-1;
  for(var i=0;i<hooks.length;i++)hooks[i](t,sy,vel);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ── Preloader: greeting words + counter, then the curtain lifts ── */
var pre=$('.pre'),started=false;
function ready(){
  if(started)return;started=true;
  root.classList.remove('loading');root.classList.add('ready');
  if(lenis)lenis.start();
  try{sessionStorage.setItem('seen','1')}catch(e){}
}
if(!root.classList.contains('loading')||!pre){if(pre)pre.remove();root.classList.remove('loading');ready()}
else{
  if(lenis)lenis.stop();
  var words=['Hello','नमस्ते','Hola','Bonjour','こんにちは','Ciao','Hello'],wi=0,t0=performance.now(),DUR=2000;
  var wEl=$('#pre-word'),cEl=$('#pre-count');
  var wt=setInterval(function(){wi=Math.min(wi+1,words.length-1);wEl.textContent=words[wi]},300);
  (function tick(now){
    var p=clamp((now-t0)/DUR,0,1),e=1-Math.pow(1-p,3);
    cEl.textContent=Math.round(e*100);
    if(p<1)return requestAnimationFrame(tick);
    clearInterval(wt);
    setTimeout(function(){pre.classList.add('done');setTimeout(ready,450);setTimeout(function(){pre.remove()},1300)},250);
  })(t0);
  setTimeout(ready,6000); // failsafe
}

/* ── Theme toggle: circular reveal from the button ── */
function setTheme(t){root.dataset.theme=t;try{localStorage.setItem('theme',t)}catch(e){}
  meta.content=t==='light'?'#f5f5f3':'#111111';window.dispatchEvent(new Event('themechange'))}
$('#theme').addEventListener('click',function(e){
  var t=root.dataset.theme==='light'?'dark':'light';
  if(!document.startViewTransition||reduced){setTheme(t);return}
  var x=e.clientX,y=e.clientY,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  document.startViewTransition(function(){setTheme(t)}).ready.then(function(){
    root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},
      {duration:750,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::view-transition-new(root)'})});
});

/* ── Header: blur once scrolled, hide on scroll down, show on scroll up; progress line ── */
var bar=$('.bar'),prog=$('.prog'),drawerOpen=false;
hooks.push(function(t,y,v){
  bar.classList.toggle('scrolled',y>8);
  if(!drawerOpen){if(y>400&&v>1.2)bar.classList.add('away');else if(v<-1.2||y<400)bar.classList.remove('away')}
  var max=document.documentElement.scrollHeight-innerHeight;
  prog.style.transform='scaleX('+(max>0?clamp(y/max,0,1):0)+')';
});

/* ── Drawer ── */
var drawer=$('#drawer'),scrim=$('#scrim'),menu=$('#menu');
function setDrawer(open){
  drawerOpen=open;drawer.classList.toggle('open',open);scrim.classList.toggle('open',open);
  drawer.inert=!open;drawer.setAttribute('aria-hidden',!open);menu.setAttribute('aria-expanded',open);
  if(lenis)open?lenis.stop():lenis.start();
  if(open)$('#close').focus();else if(document.activeElement&&drawer.contains(document.activeElement))menu.focus();
}
menu.addEventListener('click',function(){setDrawer(true)});
$('#close').addEventListener('click',function(){setDrawer(false)});
scrim.addEventListener('click',function(){setDrawer(false)});
addEventListener('keydown',function(e){if(e.key==='Escape')setDrawer(false)});

/* ── Anchor links glide with Lenis ── */
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  var id=a.getAttribute('href').slice(1),el=id==='home'?document.body:document.getElementById(id);if(!el)return;
  if(drawer.contains(a))setDrawer(false);
  if(lenis){e.preventDefault();lenis.scrollTo(id==='home'?0:el,{offset:id==='home'?0:-56,duration:1.6})}
});

/* ── Split text into masked words ── */
function splitWords(el){
  var label=el.textContent.replace(/\s+/g,' ').trim(),n={i:0};
  (function walk(node){
    Array.prototype.slice.call(node.childNodes).forEach(function(c){
      if(c.nodeType===3){
        var f=document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function(tok){
          if(!tok)return;
          if(/^\s+$/.test(tok)){f.appendChild(document.createTextNode(' '));return}
          var w=mk('span','w'),i=mk('span','wi');i.textContent=tok;i.style.setProperty('--i',n.i++);w.appendChild(i);f.appendChild(w)});
        node.replaceChild(f,c);
      }else if(c.nodeType===1&&c.tagName!=='BR')walk(c);
    });
  })(el);
  el.setAttribute('aria-label',label);
  $$('.w',el).forEach(function(w){w.setAttribute('aria-hidden','true')});
}
$$('[data-split]').forEach(splitWords);

/* ── Reveal on scroll ── */
if('IntersectionObserver' in window&&!reduced){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -10% 0px',threshold:.1});
  $$('[data-reveal],[data-split]').forEach(function(el){io.observe(el)});
}else $$('[data-reveal],[data-split]').forEach(function(el){el.classList.add('in')});

/* ── Active section in nav ── */
var links={};$$('.nav a[href^="#"]').forEach(function(a){links[a.getAttribute('href').slice(1)]=a});
if('IntersectionObserver' in window){
  var so=new IntersectionObserver(function(es){es.forEach(function(e){var a=links[e.target.id];if(a)a.classList.toggle('active',e.isIntersecting)})},{rootMargin:'-45% 0px -50% 0px'});
  Object.keys(links).forEach(function(id){var s=document.getElementById(id);if(s)so.observe(s)});
}

/* ── Hero name: letters rise in; near the pointer they flip to italic ── */
var h1=$('.hero h1'),letters=[];
if(h1){
(function(){
  var parts=['Agrim','Srivastava'],k=0;
  h1.setAttribute('aria-label','Agrim Srivastava');h1.textContent='';
  parts.forEach(function(w,wi){
    var word=mk('span','word');word.setAttribute('aria-hidden','true');
    w.split('').forEach(function(c){var l=mk('span','l'),s=mk('span','ch');s.textContent=c;s.dataset.c=c;s.style.setProperty('--i',k++);l.appendChild(s);word.appendChild(l);letters.push(l)});
    h1.appendChild(word);if(!wi)h1.appendChild(document.createTextNode(' '));
  });
})();
var flowEl=$('#flow'),hero=$('.hero'),heroIn=$('#hero-in'),heroVis=true,pmx=-999,pmy=-999;
if(fine&&!reduced){
  addEventListener('pointermove',function(e){pmx=e.clientX;pmy=e.clientY},{passive:true});
  hooks.push(function(){
    if(!heroVis||pmx<0)return;
    letters.forEach(function(l){var r=l.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      l.classList.toggle('hot',Math.hypot(pmx-cx,pmy-cy)<r.height*.42)});
  });
}
if('IntersectionObserver' in window)new IntersectionObserver(function(es){heroVis=es[0].isIntersecting}).observe(hero);

/* ── Hero parallax ── */
if(!reduced)hooks.push(function(t,y){
  if(!heroVis)return;
  heroIn.style.transform='translate3d(0,'+(y*.22).toFixed(1)+'px,0)';
  heroIn.style.opacity=clamp(1-y/(innerHeight*.85),0,1).toFixed(3);
  flowEl.style.transform='translate3d(0,'+(y*.4).toFixed(1)+'px,0)';
});

/* ── Hero art: a flow field of strands that bend away from the pointer ── */
(function(){
  var cv=$('#flow'),c=cv.getContext('2d');if(!c)return;
  var W,H,dpr,P=[],L=30,mx=-999,my=-999,N=innerWidth<700?230:600;
  function size(){var r=hero.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,1.5);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;c.setTransform(dpr,0,0,dpr,0,0)}
  function spawn(p){p.x=Math.random()*W;p.y=Math.random()*H;p.t=[];p.life=110+Math.random()*220;p.w=Math.random()<.14;return p}
  function field(x,y,t){return (Math.sin(x*.0024+t*.00018)+Math.cos(y*.0031-t*.00013)+Math.sin((x+y)*.0016+t*.0001))*1.05}
  function step(t){
    for(var i=0;i<P.length;i++){var p=P[i],a=field(p.x,p.y,t),vx=Math.cos(a)*1.15,vy=Math.sin(a)*1.15;
      var dx=p.x-mx,dy=p.y-my,d2=dx*dx+dy*dy;
      if(d2<26000){var d=Math.sqrt(d2)||1,f=1-d/161;vx+=dx/d*f*3.2-dy/d*f*2;vy+=dy/d*f*3.2+dx/d*f*2}
      p.x+=vx;p.y+=vy;p.t.push(p.x,p.y);if(p.t.length>L*2)p.t.splice(0,2);
      if(--p.life<0||p.x<-20||p.x>W+20||p.y<-20||p.y>H+20)spawn(p);}
  }
  function draw(){
    c.clearRect(0,0,W,H);var light=root.dataset.theme==='light',ink=light?'30,30,30':'215,215,215',warm=light?'160,120,60':'212,194,161';
    c.lineWidth=1;
    [[0,.34,.07],[.34,.67,.15],[.67,1,.28]].forEach(function(s){
      [false,true].forEach(function(w){
        c.beginPath();
        for(var i=0;i<P.length;i++){var p=P[i];if(p.w!==w||p.t.length<6)continue;var n=p.t.length/2,a=Math.floor(n*s[0]),b=Math.floor(n*s[1]);
          if(b-a<1)continue;c.moveTo(p.t[a*2],p.t[a*2+1]);for(var j=a+1;j<=b&&j<n;j++)c.lineTo(p.t[j*2],p.t[j*2+1])}
        c.strokeStyle='rgba('+(w?warm:ink)+','+(w?s[2]*2.2:s[2])+')';c.stroke();
      });
    });
  }
  size();P=[];for(var i=0;i<N;i++)P.push(spawn({}));
  addEventListener('resize',function(){size()});
  addEventListener('themechange',function(){draw()});
  if(reduced||!('IntersectionObserver' in window)){for(var k=0;k<90;k++)step(k*16);draw();return}
  addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top},{passive:true});
  for(var k=0;k<40;k++)step(0);
  hooks.push(function(t){if(!heroVis||document.hidden)return;step(t);draw()});
})();

}

/* ── Marquee: speeds up with scroll, reverses with direction ── */
(function(){
  var tr=$('#marq'),g=tr&&tr.firstElementChild;if(!g)return;
  var x=0,gw=g.offsetWidth,sign=1;
  addEventListener('resize',function(){gw=g.offsetWidth});
  if(document.fonts)document.fonts.ready.then(function(){gw=g.offsetWidth});
  if(reduced)return;
  hooks.push(function(t,y,v){
    sign=lerp(sign,dir,.06);x-=sign*(.7+Math.abs(v)*.5);
    if(x<-gw)x+=gw;if(x>0)x-=gw;
    tr.style.transform='translate3d('+x.toFixed(1)+'px,0,0)';
  });
})();

/* ── Scroll-scrubbed text: words light up as you read ── */
$$('.scrub').forEach(function(el){
  var words=[],text=el.textContent;el.setAttribute('aria-label',text.trim());el.textContent='';
  text.trim().split(/\s+/).forEach(function(w,i,a){var s=mk('span','sw');s.setAttribute('aria-hidden','true');s.textContent=w;el.appendChild(s);if(i<a.length-1)el.appendChild(document.createTextNode(' '));words.push(s)});
  if(reduced){words.forEach(function(w){w.style.opacity=1});return}
  var last=-1;
  hooks.push(function(){
    var r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
    var p=clamp((innerHeight*.88-r.top)/(r.height+innerHeight*.35),0,1),n=Math.round(p*words.length*1.15);
    if(n===last)return;last=n;words.forEach(function(w,i){w.style.opacity=i<n?1:''});
  });
});

/* ── Timeline: line draws as you scroll, nodes light up ── */
(function(){
  var roles=$('#roles'),tl=$('#tl'),rs=$$('.role',roles);if(!roles)return;
  if(reduced){tl.style.transform='scaleY(1)';rs.forEach(function(r){r.classList.add('on')});return}
  hooks.push(function(){
    var r=roles.getBoundingClientRect();if(r.bottom<-50||r.top>innerHeight+50)return;
    tl.style.transform='scaleY('+clamp((innerHeight*.6-r.top)/r.height,0,1).toFixed(3)+')';
    rs.forEach(function(el){el.classList.toggle('on',el.getBoundingClientRect().top<innerHeight*.62)});
  });
})();

/* ── About: slow-turning rosette tied to scroll ── */
(function(){var s=$('#rosette');if(s&&!reduced)hooks.push(function(t,y){s.style.transform='rotate('+(y*.045).toFixed(2)+'deg)'})})();

/* ── Magnetic buttons ── */
if(fine&&!reduced)$$('[data-mag]').forEach(function(el){
  el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();
    el.style.transition='transform .15s';el.style.transform='translate('+((e.clientX-r.left-r.width/2)*.32).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.32).toFixed(1)+'px)'});
  el.addEventListener('pointerleave',function(){el.style.transition='';el.style.transform=''});
});

/* ── Generative art, one piece per project ── */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function frac(x){return x-Math.floor(x)}
var ART={
  tutorsolve:{bg:'#14110c',fg:'#e6b66a',draw:function(c,w,h,t,fg){ // milestones fill, then release
    for(var i=0;i<4;i++){var y=h*(.2+i*.19),x=w*.14,bw=w*.64,bh=h*.075,p=clamp((((t*.35-i*.2)%1.8)+1.8)%1.8/.9,0,1);
      c.fillStyle='rgba(255,255,255,.07)';rr(c,x,y,bw,bh,bh/2);c.fill();
      c.fillStyle=fg;rr(c,x,y,Math.max(bh,bw*p),bh,bh/2);c.fill();
      c.strokeStyle=fg;c.lineWidth=1.5;c.beginPath();c.arc(x+bw+w*.08,y+bh/2,bh*.55,0,7);c.stroke();
      if(p>=1){c.fillStyle=fg;c.fill();c.strokeStyle='#14110c';c.beginPath();c.moveTo(x+bw+w*.062,y+bh/2);c.lineTo(x+bw+w*.076,y+bh*.72);c.lineTo(x+bw+w*.102,y+bh*.3);c.stroke()}}}},
  inkpage:{bg:'#0f1220',fg:'#9db4ff',draw:function(c,w,h,t,fg){ // pen strokes being written
    c.lineCap='round';c.strokeStyle=fg;
    for(var i=0;i<6;i++){var prog=((t*.22+i*.14)%1.15),y0=h*(.16+i*.13);c.globalAlpha=.3+i*.1;c.beginPath();
      for(var s=0;s<=100;s++){var u=s/100;if(u>prog)break;var x=w*(.08+.84*u),y=y0+Math.sin(u*8+i*1.3+t*.4)*h*.045+Math.sin(u*21+i)*h*.01;s?c.lineTo(x,y):c.moveTo(x,y)}
      c.lineWidth=1+2.2*Math.sin(clamp(prog,0,1)*3.14);c.stroke()}c.globalAlpha=1}},
  traceveil:{bg:'#1a0f12',fg:'#ff9a9a',draw:function(c,w,h,t,fg){ // packets meet the consent veil
    var vx=w*.5,vw=w*.16,g=c.createLinearGradient(vx-vw,0,vx+vw,0);g.addColorStop(0,'rgba(255,154,154,0)');g.addColorStop(.5,'rgba(255,154,154,.2)');g.addColorStop(1,'rgba(255,154,154,0)');
    c.fillStyle=g;c.fillRect(vx-vw,0,vw*2,h);c.strokeStyle='rgba(255,154,154,.35)';c.lineWidth=1;c.beginPath();c.moveTo(vx,h*.06);c.lineTo(vx,h*.94);c.stroke();
    for(var i=0;i<9;i++){var y=h*(.12+i*.095),blocked=i%3===0;c.fillStyle='rgba(255,255,255,.05)';c.fillRect(w*.04,y,w*.92,1);
      for(var k=0;k<5;k++){var u=(t*.1*(.8+i*.04)+k/5+i*.17)%1,x=u*w,a=1;
        if(blocked){if(x>vx-vw*.4)continue;a=clamp((vx-vw*.4-x)/(w*.1),0,1)}
        c.globalAlpha=a;c.fillStyle=fg;c.beginPath();c.arc(x,y,2.4,0,7);c.fill();c.globalAlpha=a*.3;c.fillRect(x-22,y-.5,20,1)}}c.globalAlpha=1}},
  crawler:{bg:'#0b1612',fg:'#7de2b8',draw:function(c,w,h,t,fg){ // a crawler walks the graph
    var N=[[.5,.14],[.2,.42],[.5,.42],[.8,.42],[.1,.78],[.28,.78],[.42,.78],[.58,.78],[.72,.78],[.9,.78]],E=[[0,1,0],[0,2,0],[0,3,0],[1,4,1],[1,5,1],[2,6,1],[2,7,1],[3,8,1],[3,9,1]],st=(t*.5)%3.2,lit={0:1};
    c.lineWidth=1.2;E.forEach(function(e){var a=N[e[0]],b=N[e[1]],q=clamp(st-e[2],0,1);
      c.strokeStyle='rgba(125,226,184,.16)';c.beginPath();c.moveTo(a[0]*w,a[1]*h);c.lineTo(b[0]*w,b[1]*h);c.stroke();
      if(q>0){c.strokeStyle=fg;c.beginPath();c.moveTo(a[0]*w,a[1]*h);c.lineTo(lerp(a[0],b[0],q)*w,lerp(a[1],b[1],q)*h);c.stroke();
        if(q<1){c.fillStyle='#fff';c.beginPath();c.arc(lerp(a[0],b[0],q)*w,lerp(a[1],b[1],q)*h,3,0,7);c.fill()}else lit[e[1]]=1}});
    N.forEach(function(n,i){c.beginPath();c.arc(n[0]*w,n[1]*h,lit[i]?7:5,0,7);c.fillStyle=lit[i]?fg:'#0b1612';c.fill();c.strokeStyle=fg;c.lineWidth=1.2;c.stroke()})}},
  steel:{bg:'#0d0d0d',fg:'#d6d6d6',draw:function(c,w,h,t,fg){ // brushed steel, a scratch, a scanner
    for(var i=0;i<80;i++){c.fillStyle='rgba(255,255,255,'+(.03+.07*frac(Math.sin(i*12.9898)*43758.5)).toFixed(3)+')';c.fillRect(0,i*h/80,w,1)}
    c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.2;c.setLineDash([34,5,14,4]);c.beginPath();c.moveTo(w*.14,h*.28);c.lineTo(w*.82,h*.66);c.stroke();c.setLineDash([]);
    var u=(t*.16)%1,bx=w*(.06+.7*u),by=clamp(h*.28+(bx-w*.14)/(w*.68)*h*.38,h*.18,h*.76)-h*.07,bw=w*.2,bh=h*.2;
    c.strokeStyle=fg;c.lineWidth=1.5;[[0,0,1,1],[1,0,-1,1],[0,1,1,-1],[1,1,-1,-1]].forEach(function(k){var x=bx+k[0]*bw,y=by+k[1]*bh;c.beginPath();c.moveTo(x+k[2]*14,y);c.lineTo(x,y);c.lineTo(x,y+k[3]*14);c.stroke()});
    c.fillStyle=fg;c.font='10px DM Mono,monospace';c.fillText('defect 0.92',bx,by-8)}},
  nutri:{bg:'#18110b',fg:'#ffa25c',draw:function(c,w,h,t,fg){ // a plate of arcs and orbiting ingredients
    var cx=w/2,cy=h/2,R=Math.min(w,h)*.3;c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.beginPath();c.arc(cx,cy,R*1.25,0,7);c.stroke();c.beginPath();c.arc(cx,cy,R*.45,0,7);c.stroke();
    for(var i=0;i<5;i++){c.strokeStyle='hsla('+(18+i*52)+',75%,62%,.9)';c.lineWidth=R*.17;c.lineCap='round';c.beginPath();c.arc(cx,cy,R*.85,t*.25+i*1.2566,t*.25+i*1.2566+.95);c.stroke()}
    for(var j=0;j<9;j++){var a=-t*.4+j*.698;c.fillStyle=j%3?'rgba(255,255,255,.7)':fg;c.beginPath();c.arc(cx+Math.cos(a)*R*1.25,cy+Math.sin(a)*R*1.25,j%3?2.5:4,0,7);c.fill()}}},
  rag:{bg:'#120f1c',fg:'#b8a4ff',draw:function(c,w,h,t,fg){ // retrieve, then cite
    var a=Math.floor(t*.8)%8,b=(a+3)%8,bx=w*.58,by=h*.28,bw=w*.32,bh=h*.44;
    for(var i=0;i<8;i++){var y=h*(.1+i*.105),on=i===a||i===b;c.fillStyle=on?fg:'rgba(255,255,255,.12)';rr(c,w*.08,y,w*.38,h*.036,3);c.fill();
      if(on){var p=frac(t*.8),q=clamp(p*1.6,0,1);c.strokeStyle=fg;c.lineWidth=1.3;c.globalAlpha=1-clamp((p-.7)/.3,0,1);c.beginPath();c.moveTo(w*.46,y+h*.018);
        var ty=by+bh*(i===a?.3:.62);c.bezierCurveTo(w*.52,y,w*.52,ty,lerp(w*.46,bx,q),lerp(y+h*.018,ty,q));c.stroke();c.globalAlpha=1}}
    c.strokeStyle='rgba(184,164,255,.6)';c.lineWidth=1.2;rr(c,bx,by,bw,bh,8);c.stroke();
    for(var k=0;k<4;k++){c.fillStyle='rgba(255,255,255,.35)';rr(c,bx+bw*.1,by+bh*(.14+k*.17),bw*(k===3?.45:.8),h*.024,3);c.fill()}
    c.fillStyle=fg;c.font='10px DM Mono,monospace';c.fillText('[1] [2]',bx,by+bh+18)}},
  study:{bg:'#0b1519',fg:'#6fd3e6',draw:function(c,w,h,t,fg){ // one portal, many microsites
    var cols=5,rows=4,gx=w*.12,gy=h*.14,cw=(w-gx*2)/cols,ch=(h-gy*2)/rows;
    for(var r=0;r<rows;r++)for(var q=0;q<cols;q++){var x=gx+q*cw+cw*.12,y=gy+r*ch+ch*.14,d=Math.hypot(q-2,r-1.5),a=.12+.88*Math.max(0,Math.sin(t*1.4-d*1.1));
      c.fillStyle='rgba(111,211,230,'+(a*.55).toFixed(3)+')';rr(c,x,y,cw*.76,ch*.72,4);c.fill();c.fillStyle='rgba(255,255,255,'+(a*.5).toFixed(3)+')';c.fillRect(x+6,y+7,cw*.3,2)}
    c.strokeStyle=fg;c.lineWidth=1.5;rr(c,w*.38,h*.38,w*.24,h*.24,6);c.fillStyle='#0b1519';c.fill();c.stroke();c.fillStyle=fg;c.fillRect(w*.42,h*.45,w*.16,2);c.fillRect(w*.42,h*.5,w*.1,2)}}
};
function paintArt(canvas,kind,t,dpr){
  var a=ART[kind];if(!a)return;var c=canvas.getContext('2d'),w=canvas.width/dpr,h=canvas.height/dpr;
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle=a.bg;c.fillRect(0,0,w,h);c.save();a.draw(c,w,h,t/1000,a.fg);c.restore();
}

/* ── Projects: accordion + inline art + cursor-following preview ── */
var projs=$$('.proj'),peek=$('#peek'),pcv=$('canvas',peek),peekKind=null,
    ppx=0,ppy=0,ptx=0,pty=0,prot=0,openProj=$('.proj.open');
projs.forEach(function(p){
  var head=$('.proj-head',p);
  head.addEventListener('click',function(){
    var o=!p.classList.contains('open');
    projs.forEach(function(q){q.classList.remove('open');$('.proj-head',q).setAttribute('aria-expanded','false')});
    if(o){p.classList.add('open');head.setAttribute('aria-expanded','true')}
    openProj=o?p:null;setLabel(head);
    if(lenis)setTimeout(function(){lenis.resize()},850);
  });
  if(fine){
    head.addEventListener('pointerenter',function(){peekKind=p.dataset.art;$('#peek-cap').textContent=p.dataset.name;peek.classList.add('on');setLabel(head)});
    head.addEventListener('pointerleave',function(){peek.classList.remove('on')});
  }
});
function setLabel(head){$('#cur-label').textContent=head.getAttribute('aria-expanded')==='true'?'Close':'Open'}
if(fine&&!reduced){
  addEventListener('pointermove',function(e){ptx=e.clientX;pty=e.clientY},{passive:true});
}
hooks.push(function(t){
  if(openProj&&!reduced){var cv=$('.art',openProj),r=cv.getBoundingClientRect();
    if(r.bottom>0&&r.top<innerHeight)paintArt(cv,openProj.dataset.art,t,1)}
  if(peekKind&&peek.classList.contains('on')){
    var W=320,H=400,tx=ptx+36,ty=clamp(pty-H/2,16,innerHeight-H-16);if(tx+W>innerWidth-16)tx=ptx-W-36;
    ppx=lerp(ppx,tx,.14);ppy=lerp(ppy,ty,.14);prot=lerp(prot,clamp((tx-ppx)*.12,-8,8),.2);
    peek.style.transform='translate3d('+ppx.toFixed(1)+'px,'+ppy.toFixed(1)+'px,0) rotate('+prot.toFixed(2)+'deg)';
    paintArt(pcv,peekKind,t,2);
  }
});
/* paint the first open piece once even under reduced motion */
if(openProj)paintArt($('.art',openProj),openProj.dataset.art,2500,1);
if(reduced)projs.forEach(function(p){paintArt($('.art',p),p.dataset.art,2500,1)});
else projs.forEach(function(p){if(p!==openProj)paintArt($('.art',p),p.dataset.art,2500,1)});

/* ── Cursor: a star that spins with motion, grows on links, says "Open" on projects ── */
if(fine&&!reduced){
  var cur=$('.cur'),star=$('svg',cur),cx=-100,cy=-100,tx=-100,ty=-100,rot=0,on=false;
  addEventListener('pointermove',function(e){tx=e.clientX;ty=e.clientY;if(!on){on=true;cx=tx;cy=ty;root.classList.add('cur-on')}},{passive:true});
  document.addEventListener('pointerover',function(e){var t=e.target;
    root.dataset.cur=t.closest('.proj-head')?'row':t.closest('a,button,[data-mag]')?'link':''});
  root.addEventListener('pointerleave',function(){root.classList.remove('cur-on');on=false});
  hooks.push(function(){
    var dx=tx-cx,dy=ty-cy;cx+=dx*.24;cy+=dy*.24;rot+=.5+clamp(dx*.5,-25,25);
    cur.style.transform='translate3d('+cx.toFixed(1)+'px,'+cy.toFixed(1)+'px,0)';
    star.style.rotate=rot.toFixed(1)+'deg';
  });
}

/* ── Technical depth: filter tags by how deeply I use them ── */
(function(){var st=$('#stack-list');if(!st)return;var bs=$$('.lg');
  bs.forEach(function(b){b.addEventListener('click',function(){var on=b.getAttribute('aria-pressed')==='true';
    bs.forEach(function(x){x.setAttribute('aria-pressed','false')});
    if(on)delete st.dataset.f;else{b.setAttribute('aria-pressed','true');st.dataset.f=b.dataset.f}})})})();

/* ── CTA card: a soft glow follows the pointer ── */
$$('.tds-cta').forEach(function(a){a.addEventListener('pointermove',function(e){var r=a.getBoundingClientRect();a.style.setProperty('--mx',(e.clientX-r.left)+'px');a.style.setProperty('--my',(e.clientY-r.top)+'px')})});

/* ── Keep Lenis' height in sync once fonts/art settle ── */
if(lenis)addEventListener('load',function(){lenis.resize()});
});
