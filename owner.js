/* SharkLeash "Add a known catch" (Dec 27 2026). Only David's phone: conditions.js loads this file only on an owner phone,
   and the reports script checks the phone's id again on every send (Owner.gs), so the button alone gets nobody in.
   Adds one button to the Report sheet. A catch found on Facebook, TikTok, etc. lands on the session tab and in Firestore together. */
(function(){
if(window.__slOwner)return;window.__slOwner=1;
var URL_='https://script.google.com/macros/s/AKfycbzO-9-krA8DIvmFRk1N-uIw6rYV1O75beHxxIi9IRthrOnoGBBSci6MONJU9apbPecACA/exec',FROM='2026-11-22';
var DATA=window.SL_OWN_DATA||'https://sharkleashdevelopment.github.io/sharkleash-data/shark-data.json';
var SP=['Blacktip','Spinner','Bull','Tiger','Lemon','Hammerhead','Sandbar','Nurse','Atlantic sharpnose','Bonnethead','Finetooth','Blacknose','Sand tiger','Dusky','Smooth dogfish','Spiny dogfish'];
function ls(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function post(b){b.type='owner_catch';b.device=ls('sl_device')||'';return fetch(URL_,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(b)}).then(function(r){return r.json();});}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function day(n){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()-n*864e5));}
function nice(d){return new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'});}
var S=null,N={landed:1,lost:0},BE=null;
function css(){if(document.getElementById('slow-css'))return;var c=document.createElement('style');c.id='slow-css';c.textContent=
'#slow{position:fixed;left:0;right:0;bottom:0;z-index:10001;max-height:92vh;overflow:auto;-webkit-overflow-scrolling:touch;background:#061923;border-top:1px solid rgba(110,231,255,.35);border-radius:20px 20px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.6);color:#fff;font-family:-apple-system,Segoe UI,Arial,sans-serif}'+
'#slow *{box-sizing:border-box}#slow h3{margin:0;font-size:22px;font-weight:900;color:#fff;line-height:1.2}#slow .s{margin:4px 0 14px;font-size:13.5px;color:rgba(255,255,255,.65)}'+
'#slow label,#slow .l{display:block;margin:0 0 6px;font-size:14px;font-weight:800;color:#fff}#slow .f{margin:0 0 14px}'+
'#slow select,#slow input,#slow textarea{display:block;width:100%;min-height:48px;margin:0;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:#0f1c26;color:#fff;font:600 16px -apple-system,Segoe UI,Arial,sans-serif;color-scheme:dark}#slow textarea{min-height:74px;resize:vertical}'+
'#slow .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}#slow .n{display:flex;align-items:center;justify-content:space-between;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:#0f1c26}'+
'#slow .n button{width:48px;height:48px;border:none;background:none;color:#6ee7ff;font:800 24px -apple-system,Segoe UI,Arial,sans-serif;cursor:pointer}#slow .n b{font-size:20px;font-weight:900}'+
'#slow .go{display:block;width:100%;min-height:52px;border:none;border-radius:14px;background:linear-gradient(135deg,#ff2b2b,#ff6a00);color:#fff;font:800 17px -apple-system,Segoe UI,Arial,sans-serif;cursor:pointer}#slow .go:disabled{opacity:.5}'+
'#slow .x{display:block;width:100%;min-height:44px;margin-top:6px;border:none;background:none;color:rgba(255,255,255,.65);font:700 15px -apple-system,Segoe UI,Arial,sans-serif;cursor:pointer}'+
'#slow .m{min-height:0;margin:0 0 12px;font-size:14px;font-weight:700;line-height:1.4;color:#ffb020}#slow .m:empty{display:none}#slow .m.ok{color:#7ee787}';document.head.appendChild(c);}
function msg(t,ok){var m=S.querySelector('.m');m.className='m'+(ok?' ok':'');m.textContent=t||'';}
function counts(){S.querySelector('[data-c=landed]').textContent=N.landed;S.querySelector('[data-c=lost]').textContent=N.lost;S.querySelector('#slow-spf').style.display=N.landed?'':'none';}
function beaches(){if(BE)return Promise.resolve(BE);return fetch(DATA).then(function(r){return r.json();}).then(function(d){BE=(d.beaches||[]).map(function(b){return b.name+', '+b.state;});return BE;});}
function fill(){var s=S.querySelector('#slow-b'),cur=ls('slmc_beach')||'';beaches().then(function(L){var by={};L.forEach(function(b){var k=b.slice(-2);(by[k]=by[k]||[]).push(b);});
  s.innerHTML='<option value="">Pick a beach</option>'+Object.keys(by).sort().map(function(k){return'<optgroup label="'+k+'">'+by[k].sort().map(function(b){return'<option'+(b===cur?' selected':'')+'>'+esc(b)+'</option>';}).join('')+'</optgroup>';}).join('');
  }).catch(function(){s.innerHTML='<option value="">No signal: close this and try again</option>';});}
function form(){css();N={landed:1,lost:0};if(!S){S=document.createElement('div');S.id='slow';document.body.appendChild(S);S.addEventListener('click',tap);}
  S.innerHTML='<h3>Add a known catch</h3><p class="s">From Facebook, TikTok or a call. Only your phone can do this.</p>'+
  '<div class="f"><label for="slow-b">Beach</label><select id="slow-b"><option value="">Loading beaches…</option></select></div>'+
  '<div class="f"><label for="slow-d">Night they fished</label><input id="slow-d" type="date" min="'+FROM+'" max="'+day(0)+'" value="'+day(1)+'"></div>'+
  '<div class="two f"><div><div class="l">Landed</div><div class="n"><button type="button" data-n="landed" data-by="-1" aria-label="One less landed">−</button><b data-c="landed">1</b><button type="button" data-n="landed" data-by="1" aria-label="One more landed">+</button></div></div>'+
  '<div><div class="l">Lost</div><div class="n"><button type="button" data-n="lost" data-by="-1" aria-label="One less lost">−</button><b data-c="lost">0</b><button type="button" data-n="lost" data-by="1" aria-label="One more lost">+</button></div></div></div>'+
  '<div class="f" id="slow-spf"><label for="slow-s">Species</label><select id="slow-s"><option value="">Not sure</option>'+SP.map(function(x){return'<option>'+x+'</option>';}).join('')+'</select></div>'+
  '<div class="f"><label for="slow-w">Who caught it, and where you saw it</label><textarea id="slow-w" maxlength="450" placeholder="Name, page or group, anything else"></textarea></div>'+
  '<div class="m" role="status"></div><button type="button" class="go">Save catch</button><button type="button" class="x">Cancel</button>';
  S.style.display='';fill();}
function close(){if(S)S.style.display='none';}
function tap(e){var b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-n')){var k=b.getAttribute('data-n');N[k]=Math.max(0,Math.min(20,N[k]+ +b.getAttribute('data-by')));counts();return;}
  if(b.classList.contains('x')){close();return;}
  if(b.hasAttribute('data-again')){form();return;}
  if(b.classList.contains('go'))save(b);}
function save(b){var be=S.querySelector('#slow-b').value,d=S.querySelector('#slow-d').value;
  if(!be)return msg('Pick a beach first.');if(!d||d<FROM||d>day(0))return msg('Pick a night from Nov 22 to tonight.');if(!N.landed&&!N.lost)return msg('Add at least one shark, landed or lost.');
  b.disabled=true;b.textContent='Saving…';msg('');
  post({beach:be,night:d,landed:N.landed,lost:N.lost,species:S.querySelector('#slow-s').value||'not sure',note:S.querySelector('#slow-w').value}).then(function(j){
    if(!j||!j.ok&&!j.queued){b.disabled=false;b.textContent='Save catch';msg(j&&j.error==='not allowed'?'This phone isn’t set up to add catches.':j&&j.error&&j.error!=='server'&&j.error!=='bad type'?j.error:'Couldn’t save it. Try again.');return;}
    var c=j.cond||{},t=[];if(typeof c.drop_score==='number')t.push('Drop Score '+c.drop_score);if(typeof c.water_f==='number')t.push('water '+c.water_f+'°');if(c.wind&&c.wind!=='skipped')t.push('wind '+c.wind+(c.wind_dir!=='skipped'?' '+c.wind_dir:''));if(c.clarity&&c.clarity!=='skipped')t.push(c.clarity+' water');
    S.innerHTML='<h3>'+(j.queued?'Saved on your phone':j.already?'Already have that one':'Catch saved')+'</h3><p class="s" style="font-size:15px;line-height:1.5;color:#fff">'+esc(be)+', '+nice(d)+(j.queued?'<br>It sends when you have signal.':j.already?'<br>Nothing was added twice.':'<br>'+(t.length?esc(t.join(', ')):'No score on file for that night yet.')+'<br>'+(j.copied?'In the Sheet and Firebase.':'In the Sheet. Firebase gets it tonight.'))+'</p><button type="button" class="go" data-again="1">Add another</button><button type="button" class="x">Done</button>';
  }).catch(function(){b.disabled=false;b.textContent='Save catch';msg('No signal. Try again in a minute.');});}
function add(){var q=document.getElementById('slqr-sheet');if(!q||q.querySelector('[data-own]'))return;var b=document.createElement('button');b.type='button';b.setAttribute('data-own','1');
  b.innerHTML='Add a known catch<span>Only on your phone</span>';b.addEventListener('click',function(e){e.stopPropagation();var x=q.querySelector('[data-go="x"]');if(x)x.click();form();});
  q.insertBefore(b,q.querySelector('.x'));}
function start(){add();window.addEventListener('slhold:ready',add);var n=0,t=setInterval(function(){add();if(++n>30)clearInterval(t);},1000);}
/* the server says yes once; remembered, and forgotten if it ever says no */
if(ls('sl_owner_ok')==='1')start();
post({check:true}).then(function(j){if(j&&j.owner){if(ls('sl_owner_ok')!=='1'){try{localStorage.setItem('sl_owner_ok','1');}catch(e){}start();}}
  else if(j&&j.error==='not allowed'){try{localStorage.removeItem('sl_owner_ok');}catch(e){}var b=document.querySelector('[data-own]');if(b)b.remove();}}).catch(function(){});
})();
