/* SharkLeash Drop Score map: colors the shoreline on the Shark Water map by tonight's (or this morning's) Drop Score.
   Loaded by shark-water.js. Reads the scores the scoring job writes every 2 hours. */
(function(){
if(window.SLH_LOADED)return;window.SLH_LOADED=true;
var BB='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/';
var COAST_URL='https://sharkleashdevelopment.github.io/sharkleash-data/coastline.json';
var SNAMES=['Maine','New Hampshire','Massachusetts','Rhode Island','Connecticut','New York','New Jersey','Delaware','Maryland','Virginia','North Carolina','South Carolina','Georgia','Florida','Alabama','Mississippi','Louisiana','Texas'];
var BUCKETS=[{min:90,col:'#22c55e',label:'90+'},{min:75,col:'#a3e635',label:'75–89'},{min:60,col:'#facc15',label:'60–74'},{min:40,col:'#fb923c',label:'40–59'},{min:-1,col:'#ef4444',label:'Under 40'}];
var BANCOL='#5b6470',REACH_KM=25,BAND=14;
/* same map projection as shark-water.js */
var R=Math.PI/180,P0=27*R,P1=45*R,ROT=84,K=840.0706120349276,TX=283.98253597249266,TY=742.680833262471;
function ty(y){return Math.tan((Math.PI/2+y)/2);}
var N=Math.log(Math.cos(P0)/Math.cos(P1))/Math.log(ty(P1)/ty(P0)),F=Math.cos(P0)*Math.pow(ty(P0),N)/N;
function raw(l,p){var r=F/Math.pow(ty(p),N);return [r*Math.sin(N*l),F-r*Math.cos(N*l)];}
var C0=raw(0,0),DX=TX-K*C0[0],DY=TY+K*C0[1];
function proj(lon,lat){var q=raw((lon+ROT)*R,lat*R);return [DX+K*q[0],DY-K*q[1]];}
function km(a,b,c,d){var x=Math.sin((c-a)*R/2),y=Math.sin((d-b)*R/2);var h=x*x+Math.cos(a*R)*Math.cos(c*R)*y*y;return 12742*Math.asin(Math.sqrt(h));}
function col(b){if(/shark fishing banned/i.test(b.flag||''))return BANCOL;for(var i=0;i<BUCKETS.length;i++)if(b.score>=BUCKETS[i].min)return BUCKETS[i].col;return BANCOL;}
var LINES=[],DATA={pm:null,am:null},mode='temps',win='pm';
try{mode=localStorage.getItem('slh_mode')==='temps'?'temps':'score';/* Dec 21 2026: opens on the Drop Score map unless this phone picked water temps */win=localStorage.getItem('slh_win')==='am'?'am':'pm';}catch(e){}
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();});}
var tick=Math.floor(Date.now()/3e5);
var pCoast=get(COAST_URL).then(function(J){J.coast.split('|').forEach(function(l){var t=l.split('~'),a=0,o=0,line=[];t[1].split(' ').forEach(function(s){var q=s.split(',');a+=+q[0];o+=+q[1];var p=proj(o/100,a/100);line.push([p[0],p[1],a/100,o/100]);});LINES.push(line);});});
function load(w){if(DATA[w])return Promise.resolve(DATA[w]);return get(BB+(w==='am'?'best-mornings.json':'best-beaches.json')+'?t='+tick).then(function(j){return pOwn.then(function(){DATA[w]=j;return j;});});}
function nearest(beaches,la,lo,max){var b=null,bd=max;beaches.forEach(function(x){if(x.score==null)return;var d=km(la,lo,x.lat,x.lon);if(d<bd){bd=d;b=x;}});return b;}
function ready(){return document.getElementById('slm-map')&&document.getElementById('slsw-layer')&&document.getElementById('slsw-ui')&&window.SLSW;}
function start(){if(!ready())return setTimeout(start,400);pCoast.then(setup).catch(function(){});}
var NS='http://www.w3.org/2000/svg',svg,layer,ui,box,leg,info;
function setup(){
svg=document.getElementById('slm-map');ui=document.getElementById('slsw-ui');info=document.getElementById('slsw-info');
layer=document.createElementNS(NS,'g');layer.setAttribute('id','slh-layer');layer.style.display='none';layer.style.pointerEvents='none';
var tl=document.getElementById('slsw-layer');tl.parentNode.insertBefore(layer,tl.nextSibling);
var css=document.createElement('style');css.textContent=
'#slh-box{margin:4px 0 10px}#slh-box .seg{display:flex;gap:6px;flex-wrap:wrap}'+
'#slh-box button{font:inherit;font-size:13px;font-weight:900;color:#fff;background:rgba(255,255,255,.06);border:1px solid rgba(110,231,255,.35);border-radius:999px;padding:7px 12px;min-height:36px;cursor:pointer}'+
'#slh-box button.on{background:linear-gradient(135deg,#ff2b2b,#ff6a00);border-color:transparent}'+
'#slh-box .sub button{font-size:12px;padding:5px 10px;min-height:30px}#slh-box .sub button.on{background:rgba(110,231,255,.18);border-color:#6ee7ff}'+
'#slh-leg{margin-top:8px;font-size:12.5px;font-weight:700;color:rgba(255,255,255,.8)}#slh-leg .row{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:6px}'+
'#slh-leg .k{display:inline-flex;align-items:center;gap:6px}#slh-leg .k i{display:inline-block;width:20px;height:10px;border-radius:3px}'+
'#slh-leg .n{margin-top:6px;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.6)}'+
/* Dec 27 2026: the migration arrows sometimes load after this map and showed on top of it */'#slm.slh-on #slsw-mig{display:none!important}'+
'#slm.slh-on .st,#slm.slh-on .st.sel,#slm.slh-on .st:hover{filter:saturate(.25) brightness(.45)!important}';
document.head.appendChild(css);
box=document.createElement('div');box.id='slh-box';
box.innerHTML='<div class="seg"><button type="button" data-m="temps">🌡️ Shark water</button><button type="button" data-m="score">🎯 Drop Score map</button></div><div id="slh-leg" style="display:none"></div>';
var hd=ui.querySelector('.hd');ui.insertBefore(box,hd?hd.nextSibling:ui.firstChild);leg=box.querySelector('#slh-leg');
box.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;
if(b.dataset.m){mode=b.dataset.m;try{localStorage.setItem('slh_mode',mode);}catch(x){}if(window.gtag)gtag('event','heat_mode',{mode:mode});apply();}
if(b.dataset.w){win=b.dataset.w;try{localStorage.setItem('slh_win',win);}catch(x){}if(window.gtag)gtag('event','heat_window',{window:win});apply();}});
svg.addEventListener('click',onTap,true);
apply();}
function show(el,on){if(el)el.style.display=on?'':'none';}
function apply(){
var sc=mode==='score';
[].forEach.call(box.querySelectorAll('[data-m]'),function(b){b.classList.toggle('on',b.dataset.m===mode);});
show(document.getElementById('slsw-layer'),!sc);show(document.getElementById('slsw-leg'),!sc);show(document.getElementById('slsw-mchk'),!sc);
var mig=document.getElementById('slsw-mig'),chk=document.getElementById('slsw-mig-on');if(mig)mig.style.display=!sc&&(!chk||chk.checked)?'':'none';
var hd=ui.querySelector('.hd');if(hd){if(!hd.dataset.t)hd.dataset.t=hd.textContent;hd.textContent=sc?'🎯 Drop Score map · where conditions line up':hd.dataset.t;}
var slm=document.getElementById('slm');if(slm)slm.classList.toggle('slh-on',sc);
show(layer,sc);show(leg,sc);if(!sc)return;
leg.innerHTML='<div class="sub seg"><button type="button" data-w="pm"'+(win==='pm'?' class="on"':'')+'>Tonight · sunset window</button><button type="button" data-w="am"'+(win==='am'?' class="on"':'')+'>Morning 5–11 AM</button></div><div class="n">Loading scores…</div>';
load(win).then(draw,function(){leg.querySelector('.n').textContent='Couldn’t load the scores right now. Refresh to try again.';});}
/* Dec 27 2026 (David: it named 3 beaches when 18 were at 100; "if it's stretches of beaches, you could say Melbourne to whatever beach").
   When more than 3 beaches tie for the top score, say how many and name them as stretches of coast. A stretch only joins neighbors that are ALL at the
   top score: a lower or banned beach in between, a gap over 60 km or a state line starts a new one. Over 4 stretches (record night: 81 beaches at 100),
   show the 3 nearest this phone's beach and fold the rest by state. MA, RI, VA and MS are listed one by one (islands and bays, so no simple line). */
function along(b){var s=b.name.slice(-2),a=b.lat,o=b.lon;if(s==='FL'){if(o>-81.6&&a>25.5)return 100-a;if(a<25&&o>-82)return 100-o;if(a<29.2)return 300+a;return 400-o;}return /ME|NY|CT|AL|LA/.test(s)?-o:-(a+o);}
function sn(b){return b.name.replace(/,\s*[A-Z]{2}$/,'');}
function runsOf(bs,top){var by={},out=[];bs.forEach(function(b){var s=b.name.slice(-2);(by[s]=by[s]||[]).push(b);});
Object.keys(by).forEach(function(s){var r=null,p=null;by[s].slice().sort(function(a,b){return along(a)-along(b);}).forEach(function(b){
if(top.indexOf(b)<0){r=null;return;}if(!r||/MA|RI|VA|MS/.test(s)||km(p.lat,p.lon,b.lat,b.lon)>60){r=[];r.st=s;out.push(r);}r.push(b);p=b;});});return out;}
function rn(r){return r.length<3?r.map(sn).join(' · '):sn(r[0])+' to '+sn(r[r.length-1])+' ('+r.length+')';}
/* Dec 27 2026 (David): a flame off the coast beside every stretch of 3 or more neighbors that are
   each having one of their OWN top 10% nights since Nov 2021 (own-best.json) and score 70+. One bar for everybody lit Florida most of the year and Texas
   never. Evenings only: the history is evening scores. MA, RI and MS (islands, bays) count 3 or more within 60 km instead of a line. It takes the nearest open water to the middle
   of the stretch: clear of the shoreline band, land, the drone badges and other flames; no clear spot, no flame. The more beaches in the stretch, the bigger the flame (3 = 16, 14 or more = 32 map units). */
var OWN=null,pOwn=get('https://sharkleashdevelopment.github.io/sharkleash-data/own-best.json?t='+Math.floor(Date.now()/864e5)).then(function(j){OWN=j;}).catch(function(){});
function hot(b){var q=OWN&&OWN.b[b.id],r=b.raw!=null?b.raw:b.score;return !!q&&b.score>=70&&r>=q[OWN.q.indexOf(90)];}
function fireRuns(bs,ok){var top=ok.filter(hot),line=runsOf(bs,top).filter(function(r){return r.length>2;}),left=top.filter(function(b){return /MA|RI|MS/.test(b.name.slice(-2));});
while(left.length){var g=[left.shift()],i=0;for(;i<g.length;i++)left=left.filter(function(b){if(b.name.slice(-2)===g[0].name.slice(-2)&&km(g[i].lat,g[i].lon,b.lat,b.lon)<=60){g.push(b);return false;}return true;});if(g.length>2)line.push(g);}return line;}
function flames(bs,ok){var g=layer.querySelector('.slh-fire');if(g)g.remove();
var rs=win==='pm'?fireRuns(bs,ok).sort(function(a,b){return b.length-a.length;}):[];
if(!rs.length)return 0;g=document.createElementNS(NS,'g');g.setAttribute('class','slh-fire');layer.appendChild(g);
var pts=[],used=[],land=[].slice.call(svg.querySelectorAll('.st,.ctx')),m=svg.getScreenCTM(),I=m&&m.inverse(),pt=svg.createSVGPoint();
LINES.forEach(function(l){l.forEach(function(q){pts.push(q);});});
if(I)[].forEach.call(svg.querySelectorAll('.dbadge'),function(b){var c=b.getBoundingClientRect();if(!c.width)return;pt.x=c.left+c.width/2;pt.y=c.top+c.height/2;var q=pt.matrixTransform(I);used.push([q.x,q.y,18]);});
function free(x,y,z){if(x<z||y<z||x>520-z||y>362-z)return false;
if(used.some(function(u){return Math.hypot(u[0]-x,u[1]-y)<u[2]+z*.9;})||pts.some(function(q){return Math.hypot(q[0]-x,q[1]-y)<12+z;}))return false;
pt.x=x;pt.y=y;return !land.some(function(p){try{return p.isPointInFill(pt);}catch(e){return false;}});}
var n=0;rs.forEach(function(r){var mid=(r.length-1)/2,o=r.slice().sort(function(a,b){return Math.abs(r.indexOf(a)-mid)-Math.abs(r.indexOf(b)-mid);}),hit=null,z=Math.min(32,16+(r.length-3)*1.5)/2;
for(var d=12+z;d<=34+z&&!hit;d+=3)for(var i=0;i<o.length&&!hit;i++){var c=proj(o[i].lon,o[i].lat);for(var a=0;a<24&&!hit;a++){var t=a%2?-(a+1)/2:a/2,x=c[0]+d*Math.cos(t*R*15),y=c[1]+d*Math.sin(t*R*15);if(free(x,y,z))hit=[x,y];}}
if(!hit)return;used.push([hit[0],hit[1],z*.9]);n++;var e=document.createElementNS(NS,'text');e.setAttribute('x',hit[0].toFixed(1));e.setAttribute('y',hit[1].toFixed(1));e.setAttribute('font-size',z*2);e.setAttribute('text-anchor','middle');e.setAttribute('dominant-baseline','central');e.textContent='🔥';g.appendChild(e);});return n;}
function topLine(bs,ok){if(!ok.length)return '';var W='<div class="n" style="color:#fff',top=ok.filter(function(b){return b.score===ok[0].score;});
if(top.length<4)return W+';font-weight:800">Best right now: '+ok.slice(0,3).map(function(b){return sn(b)+' '+b.score;}).join(' · ')+'</div>';
var rs=runsOf(bs,top),nd=top.filter(function(b){return /no drones/i.test(b.flag||'');}).map(sn),
ndl=nd.length?'<div class="n">🚫 '+(nd.length<6?'No drones at '+nd.join(', ')+': kayak or cast.':'Some of these don’t allow drones. Tap the shoreline to check.')+'</div>':'',
h=W+';font-weight:800">'+top.length+' beaches at '+top[0].score+(win==='am'?' in the morning':' tonight')+'</div>';
if(rs.length<5){var ms=rs.some(function(r){return r.st!==rs[0].st;});return h+W+'">'+rs.map(function(r){return rn(r)+(ms?', '+r.st:'');}).join(' · ')+'</div>'+ndl;}
var my=null;try{var mb=localStorage.getItem('slmc_beach')||'';my=bs.filter(function(b){return b.name===mb;})[0]||null;}catch(e){}
function far(r){return Math.min.apply(null,r.map(function(b){return km(my.lat,my.lon,b.lat,b.lon);}));}
if(my)rs.sort(function(a,b){return far(a)-far(b);});
var sts=rs.map(function(r){return r.st;}).filter(function(x,i,a){return a.indexOf(x)===i;});
return h+W+'">'+(my?'Closest to '+sn(my)+': ':'')+rs.slice(0,3).map(function(r){return rn(r)+', '+r.st;}).join(' · ')+'</div><details style="margin:2px 0 10px"><summary style="cursor:pointer;color:#6ee7ff;font-weight:800;font-size:14px;padding:9px 0">See all '+top.length+'</summary><div style="color:#fff;font-size:14px;line-height:1.6">'
+sts.map(function(s){var g=rs.filter(function(r){return r.st===s;}).sort(function(a,b){return along(a[0])-along(b[0]);});return '<div style="margin:0 0 5px"><b style="color:#ffb020">'+s+'</b> '+g.map(rn).join(' · ')+'</div>';}).join('')+ndl+'</div></details>';}
function draw(j){if(mode!=='score')return;
var bs=j.beaches||[],paths={},casing=[];
LINES.forEach(function(l){var prev=null;l.forEach(function(q,i){var b=nearest(bs,q[2],q[3],REACH_KM);
if(b&&prev){var c=col(b),d='M'+prev[0].toFixed(1)+','+prev[1].toFixed(1)+'L'+q[0].toFixed(1)+','+q[1].toFixed(1);(paths[c]=paths[c]||[]).push(d);casing.push(d);}
prev=b?q:null;});});
layer.innerHTML='';
function P(d,stroke,w,op){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',w);if(op)p.setAttribute('stroke-opacity',op);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');layer.appendChild(p);}
/* Dec 21 2026: wider band plus a soft glow so the colors stand out at a glance */
BUCKETS.slice().reverse().forEach(function(b){if(paths[b.col])P(paths[b.col].join(''),b.col,BAND*2.6,.28);});
P(casing.join(''),'#02080d',BAND+4);
[BANCOL].concat(BUCKETS.slice().reverse().map(function(b){return b.col;})).forEach(function(c){if(paths[c])P(paths[c].join(''),c,BAND);});
var up=j.updated?new Date(j.updated).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'',ok=bs.filter(function(b){return !/shark fishing banned/i.test(b.flag||'')&&b.score!=null;}).sort(function(a,b){return b.score-a.score;});
var h=leg.querySelector('.sub').outerHTML+'<div class="row">'+BUCKETS.map(function(b){return '<span class="k"><i style="background:'+b.col+'"></i>'+b.label+'</span>';}).join('')+'<span class="k"><i style="background:'+BANCOL+'"></i>Banned / no drones</span><span class="k"><i style="background:#7fa3b5;height:3px"></i>Not scored (marsh, bay or no beach access)</span></div>';
h+=topLine(bs,ok);
h+='<div class="n">Drop Score out of 100 for '+(win==='am'?'the morning window (5–11 AM)':'tonight (2 hours before sunset to about 4 hours after)')+(up?', updated '+up:'')+'. Tap the shoreline for a beach. Conditions only: the sharks still decide.</div>';
leg.innerHTML=h;
var fl=flames(bs,ok);if(fl){var fk=document.createElement('span');fk.className='k';fk.textContent='🔥 3+ beaches in a row on a top 10% night for them (bigger = more)';leg.querySelector('.row').appendChild(fk);}
setTimeout(function(){if(mode==='score'&&DATA[win]===j)flames(bs,ok);},1500);/* again once the drone badges are drawn */}
function onTap(e){if(mode!=='score'||!DATA[win])return;var m=svg.getScreenCTM();if(!m)return;var pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;var s=pt.matrixTransform(m.inverse());
var lim=36/(Math.abs(m.a)||1),best=null,bd=lim;LINES.forEach(function(l){l.forEach(function(q){var d=Math.hypot(q[0]-s.x,q[1]-s.y);if(d<bd){bd=d;best=q;}});});
if(!best)return;var b=nearest(DATA[win].beaches||[],best[2],best[3],REACH_KM);if(!b)return;
setTimeout(function(){if(!info)return;var old=info.querySelector('.slh-tap');if(old)old.remove();
var bn=/shark fishing banned/i.test(b.flag||'');var t=bn?'<b>'+b.name+'</b>: 🚫 '+b.flag:'🎯 <b>'+b.score+'</b> Drop Score '+(win==='am'?'for the morning':'tonight')+' at <b>'+b.name+'</b>'+(b.w&&b.w.dir?' · '+b.w.dir+' '+b.w.avg+' mph':'')+(b.wv!=null?' · '+Math.round(b.wv*2)/2+' ft':'')+(b.flag?' · 🚫 no drones, kayak or cast':'');
var d=document.createElement('div');d.className='slh-tap';d.style.cssText='margin:0 0 8px;padding:8px 11px;border-radius:10px;background:'+(bn?'rgba(91,100,112,.25)':'rgba(34,197,94,.12)')+';border:1px solid '+col(b)+';font-size:13.5px';d.innerHTML=t;
var nm=info.querySelector('.slsw-nm');if(nm)nm.parentNode.insertBefore(d,nm.nextSibling);else info.insertBefore(d,info.firstChild);
if(!bn&&window.SL_OWN)window.SL_OWN(b.id,b.raw!=null?b.raw:b.score).then(function(p){if(p!=null&&win==='pm'){var o=document.createElement('div');o.style.cssText=p>=90?'margin-top:3px;font-weight:800;color:#ffd54a':'margin-top:1px;font-size:11.5px;font-weight:500;color:rgba(255,255,255,.5)';o.textContent=window.SL_OWN_TXT(p);d.appendChild(o);}});
if(window.gtag)gtag('event','heat_tap',{beach:b.id||b.name,window:win});},30);}
start();
})();
