/* ===== Shark Water map: satellite water temps from the scoring job (Dec 7, 2026).
   The map embed asks NOAA for 23 satellite tiles, one request each, from every visitor's phone (slow, and some fail).
   The scoring job now saves the same tiles in one file (sst-tiles.json, written by sst.js). This hands the map
   each tile it asks for straight from that file. Any tile missing there or over 36 hours old still goes to NOAA. ===== */
(function(){
var URL='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/sst-tiles.json?t='+Math.floor(Date.now()/36e5),MAX=36*36e5;
var T=null,P=fetch(URL).then(function(r){return r.ok?r.json():null;}).then(function(j){T=j&&j.tiles||{};return T;}).catch(function(){T={};return T;});
var head=document.head,ap=head.appendChild;
head.appendChild=function(n){
  var src=n&&n.tagName==='SCRIPT'&&n.src||'',i=src.indexOf('jplMURSST41F.json?');
  if(i<0)return ap.call(head,n);
  var rest=src.slice(i+18),j=rest.indexOf('&.jsonp='),q,cb;
  try{q=decodeURIComponent(rest.slice(0,j));cb=rest.slice(j+8);}catch(e){return ap.call(head,n);}
  if(j<0)return ap.call(head,n);
  function serve(){var t=T&&T[q];
    if(!t||!t.cells||!t.cells.length||!(Date.now()-new Date(t.at)<MAX)||typeof window[cb]!=='function'){ap.call(head,n);return;}
    window[cb]({table:{columnNames:['time','latitude','longitude','analysed_sst'],rows:t.cells.map(function(c){return [t.day,c[0],c[1],c[2]];})}});}
  /* wait up to 4 s for the file on a slow connection, then fall back to NOAA */
  if(T)setTimeout(serve,0);else Promise.race([P,new Promise(function(r){setTimeout(r,4000);})]).then(serve);
  return n;};
})();
/* ===== Dec 27 2026 (David: tailor it to low reception). NOAA's station lists (tidal current 3.7 MB, water temp 0.6 MB; about 160 KB on the wire) were downloaded on every
   fresh open because Drop Assist and the water temp tile keep them for one session only. They hardly ever change: keep the trimmed copies on the phone for 30 days and hand
   them back at the start of each session. Also: Drop Assist's own wind-grid and tidal-current calls get 6 s, then it draws its plan without them (same as when they fail). ===== */
(function(){var K={sldrop_cs:'sl_keep_cs',slmc_wt:'sl_keep_wt'},DAY=864e5;
  function sync(){try{Object.keys(K).forEach(function(k){var ses=sessionStorage.getItem(k),kept=null;try{kept=JSON.parse(localStorage.getItem(K[k])||'null');}catch(e){}
    var ok=kept&&kept.d&&kept.d.length>200&&Date.now()-kept.t<30*DAY;
    if(!ses&&ok)sessionStorage.setItem(k,kept.d);else if(ses&&ses.length>200&&!ok)localStorage.setItem(K[k],JSON.stringify({t:Date.now(),d:ses}));});}catch(e){}}
  sync();window.addEventListener('slmc:conditions',function(){setTimeout(sync,4000);});
  var of=window.fetch;if(!of||window.__slCurHook)return;window.__slCurHook=1;
  window.fetch=function(u,o){var p=of.apply(this,arguments);if(typeof u!=='string'||(o&&o.slmc)||!/tidesandcurrents\.noaa\.gov\/.*(product=currents_predictions|type=currentpredictions)|api\.weather\.gov\/gridpoints\/[A-Z]+\/\d+,\d+$/.test(u))return p;
    return Promise.race([p,new Promise(function(x,no){setTimeout(function(){no(new Error('slow'));},6000);})]);};
})();
(function(){
var ST=[];
var SPOTS=[];
var $=function(id){return document.getElementById(id)};
var STN={ME:'Maine',NH:'New Hampshire',MA:'Massachusetts',RI:'Rhode Island',CT:'Connecticut',NY:'New York',NJ:'New Jersey',DE:'Delaware',MD:'Maryland',VA:'Virginia',NC:'North Carolina',SC:'South Carolina',GA:'Georgia',FL:'Florida',AL:'Alabama',MS:'Mississippi',LA:'Louisiana',TX:'Texas'};
/* Remembers the last beach on this phone so the picker opens there next time */
var SRC='list',NOMEM=false;
function memBeach(n){if(NOMEM)return;try{localStorage.setItem('slmc_beach',n);}catch(e){}}
/* ?b=<beach> (shared links) or ?alert=<beach> (alert taps; no "a buddy sent you" card): open that beach. Matches "Name, ST" or just "Name", any case. Dec 19 2026 */ function urlBeach(){try{var u=new URLSearchParams(location.search),q=u.get('alert')||u.get('b');if(!q)return -1;q=q.trim().toLowerCase();for(var i=0;i<SPOTS.length;i++){var n=String(SPOTS[i][0]).toLowerCase();var sl=n.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(n===q||n.replace(/,\s*[a-z]{2}$/,'')===q||sl===q||sl.replace(/-[a-z]{2}$/,'')===q)return i;}}catch(e){}return -1;} function lastBeach(){try{var q=urlBeach();if(q>=0){memBeach(SPOTS[q][0]);return q;}var n=localStorage.getItem('slmc_beach');if(!n)return -1;for(var i=0;i<SPOTS.length;i++)if(SPOTS[i][0]===n)return i;}catch(e){}return -1;}
function spotSt(s){var m=/,\s*([A-Z]{2})$/.exec(s[0]);return m?m[1]:'';}
var STATES=[];
var stSel;
function fillSpots(st,pick){sel.innerHTML='<option value="">'+(st?'Pick a beach in '+(STN[st]||st):'Then a beach')+'</option>';
  SPOTS.forEach(function(s,i){if(spotSt(s)!==st)return;var o=document.createElement('option');o.value=i;o.textContent=s[0].replace(/,\s*[A-Z]{2}$/,'');sel.appendChild(o);});
  sel.disabled=!st;sel.value=pick!==undefined&&pick!==null?pick:'';}
function syncPicker(lat,lon,state){if(!stSel)return;var st=STATES.indexOf(state)>-1?state:'';
  var bi=null,bd=1e9;SPOTS.forEach(function(s,i){var d=km(lat,lon,s[1],s[2]);if(d<bd){bd=d;bi=i;}});
  if(bi!==null&&bd<25&&(!st||spotSt(SPOTS[bi])===st))st=spotSt(SPOTS[bi]);else bi=null;
  if(!st)return;stSel.value=st;fillSpots(st,bi===null?'':String(bi));if(bi!==null)memBeach(SPOTS[bi][0]);}
var ROOT=(function(){var a=document.querySelectorAll('[id="slmc"]');return a[a.length-1];})();
var out,sel;
var DIRS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
function km(a,b,c,d){var r=Math.PI/180,x=Math.sin((c-a)*r/2),y=Math.sin((d-b)*r/2);var h=x*x+Math.cos(a*r)*Math.cos(c*r)*y*y;return 12742*Math.asin(Math.sqrt(h));}
/* Dec 13 2026: same station rule as the scoring job and the beach pages, so the app, the Drop Score and the beach pages show the same tide:
   the nearest listed station (tide-stations.json) within 30 km, else the nearest other NOAA prediction station within 30 km, else the nearest station of either kind. */
var ST_LIST=[],ST_NOAA=[];
function nearIn(L,lat,lon){var best=null,bd=1e9;for(var i=0;i<L.length;i++){var d=km(lat,lon,L[i][2],L[i][3]);if(d<bd){bd=d;best=L[i];}}return [best,bd];}
/* Dec 22 2026: ocean-side stations. The nearest station is sometimes inside a lagoon, sound or creek (Melbourne Beach was reading the Indian River: 0.2 ft, hours off). tide-stations.json "beaches" names the open-coast station for those beaches; the app, the scoring job and the beach pages all read it. A GPS fix within 2 km of one of those beaches uses it too. */
var ST_BEACH={};function nearest(lat,lon,label){var o=label&&ST_BEACH[label];if(!o&&!label&&SPOTS.length){var bk=null,bd2=2;SPOTS.forEach(function(s){if(!ST_BEACH[s[0]])return;var d=km(lat,lon,s[1],s[2]);if(d<bd2){bd2=d;bk=s[0];}});if(bk)o=ST_BEACH[bk];}if(o)return [o,km(lat,lon,o[2],o[3])];if(!ST_LIST.length)return nearIn(ST,lat,lon);var a=nearIn(ST_LIST,lat,lon);if(a[0]&&a[1]<=30)return a;var b=nearIn(ST_NOAA,lat,lon);if(b[0]&&b[1]<=30)return b;return b[0]&&b[1]<a[1]?b:a;}
function ymd(d){return d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2);}
function fmtT(s){var p=s.split(/[- :]/),h=+p[3],m=p[4],ap=h>=12?'PM':'AM',h12=h%12||12;var d=new Date(+p[0],p[1]-1,+p[2]),t=new Date();var day=(d.toDateString()===t.toDateString())?'Today':(d.getDate()===new Date(t.getTime()+864e5).getDate()?'Tomorrow':d.toLocaleDateString(undefined,{weekday:'short'}));return {t:h12+':'+m+' '+ap,day:day,date:new Date(+p[0],p[1]-1,+p[2],h,+m)};}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function getJSON(u,o){return fetch(u,o).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();});}
/* Dec 29 2026: a beach pin can land in a water-only NWS square, which has no hourly forecast (Crescent Beach FL, the Mississippi islands and others): build the same hourly
   list from that square's own raw NWS numbers, so the wind is the wind at the beach and not a town inland */
function gridP(g,tz,n){var V={},H=36e5,D16=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
["windSpeed","windDirection","temperature","skyCover","probabilityOfPrecipitation","weather"].forEach(function(k){var o=V[k]={};((g[k]&&g[k].values)||[]).forEach(function(v){var a=v.validTime.split('/'),m=/P(?:(\d+)D)?(?:T(?:(\d+)H)?)?/.exec(a[1]||'')||[],t=Math.floor(Date.parse(a[0])/H),c=(+m[1]||0)*24+(+m[2]||0)||1;for(var i=0;i<c;i++)o[t+i]=v.value;});});
var F=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}),P=[],two=function(x){return ('0'+x).slice(-2);};
var iso=function(ms){var p={};F.formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value;});var h=+p.hour%24,o=Math.round((Date.UTC(+p.year,+p.month-1,+p.day,h,+p.minute,+p.second)-ms)/6e4),a=Math.abs(o);return p.year+'-'+p.month+'-'+p.day+'T'+two(h)+':'+p.minute+':'+p.second+(o<0?'-':'+')+two(Math.floor(a/60))+':'+two(a%60);};
for(var t=Math.floor(Date.now()/H),e=t+(n||156);t<e;t++){var w=V.windSpeed[t],d=V.windDirection[t],c=V.temperature[t];if(w==null||d==null||c==null){if(P.length)break;continue;}
var s=iso(t*H),hr=+s.slice(11,13),day=hr>=6&&hr<18,k=V.skyCover[t],pop=V.probabilityOfPrecipitation[t],wx=((V.weather[t]||[])[0]||{}).weather;if(pop==null)pop=null;
var sky=wx&&pop>=15?(pop<55?'Chance ':'')+String(wx).replace(/_/g,' ').replace(/\b[a-z]/g,function(x){return x.toUpperCase();}):k==null?'':k<=12?(day?'Sunny':'Clear'):k<=37?(day?'Mostly Sunny':'Mostly Clear'):k<=62?(day?'Partly Sunny':'Partly Cloudy'):k<=87?'Mostly Cloudy':'Cloudy';
P.push({startTime:s,endTime:iso((t+1)*H),isDaytime:day,temperature:Math.round(c*9/5+32),temperatureUnit:'F',windSpeed:Math.round(w/1.609344)+' mph',windDirection:D16[Math.round(d/22.5)%16],shortForecast:sky,probabilityOfPrecipitation:{value:pop}});}
return P;}
function wind(lat,lon){
return getJSON('https://api.weather.gov/points/'+lat.toFixed(4)+','+lon.toFixed(4),{headers:{Accept:'application/geo+json'}}).then(function(p){
var rl=p.properties.relativeLocation&&p.properties.relativeLocation.properties;
return getJSON(p.properties.forecastHourly,{headers:{Accept:'application/geo+json'}}).catch(function(e){if(!/^4\d\d$/.test(e&&e.message))throw e;
return getJSON(p.properties.forecastGridData,{headers:{Accept:'application/geo+json'}}).then(function(x){var P=gridP(x.properties,p.properties.timeZone);if(!P.length)throw e;return {properties:{periods:P}};});}).then(function(f){
return wNow({town:rl?rl.city+', '+rl.state:'',state:rl?rl.state:'',grid:p.properties.forecastGridData,cwa:p.properties.cwa||p.properties.gridId,zone:(p.properties.forecastZone||'').split('/').pop(),P:f.properties.periods});
});
});
}
/* the hour we're in, from a list of hourly periods (live or saved on the phone). null when the list has run out */
function wNow(b){var now=Date.now(),P=b.P||[],per=P.find(function(x){return new Date(x.endTime).getTime()>now;});if(!per){if(b.saved||!P.length)return null;per=P[0];}
var nxt=P[P.indexOf(per)+3],pop=per.probabilityOfPrecipitation&&per.probabilityOfPrecipitation.value;
return {temp:per.temperature,unit:per.temperatureUnit||'F',sky:per.shortForecast||'',day:per.isDaytime!==false,pop:(pop===null||pop===undefined)?null:pop,dir:per.windDirection,spd:per.windSpeed,next:nxt?{dir:nxt.windDirection,spd:nxt.windSpeed,t:new Date(nxt.startTime)}:null,town:b.town||'',state:b.state||'',grid:b.grid,cwa:b.cwa,zone:b.zone,P:P};}
function wvNow(o){var now=Date.now(),a=waveAt(o.vals,now),b=waveAt(o.vals,now+3*36e5);if(a===null||a<=0)return null;if(b!==null&&b<=0)b=null;return {now:a*o.k,in3:b===null?null:b*o.k,vals:o.vals,k:o.k,pv:o.pv,dv:o.dv,gu:o.gu,off:o.off};}
function tNow(full){var now=new Date(),up=full.filter(function(p){return p.date>now;});if(!up.length)return null;return {hi:up.find(function(p){return p.type==='H'}),lo:up.find(function(p){return p.type==='L'}),first:up[0],all:up,full:full};}
/* ===== Dec 27 2026 (David: last plan saved on the phone for weak signal): the wind, waves and tides for the last 5 beaches, kept on this phone.
   Used only while the live numbers are loading or when they can't be reached, always with the time they were saved. Rip current risk and NWS warnings are
   never kept: an old "all clear" could hurt somebody. ===== */
var PLK='sl_plans',PLMAX=36*36e5;
function plFavs(){try{var a=JSON.parse(localStorage.getItem('sl_favs')||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function plAll(){try{var a=JSON.parse(localStorage.getItem(PLK)||'{}');return a&&typeof a==='object'?a:{};}catch(e){return {};}}
function plSave(key,w,t,wv){try{var A=plAll(),o=A[key]||{},n=Date.now(),lim=n+7.5*864e5;
  if(w&&w.P)o.w={at:n,town:w.town,state:w.state,grid:w.grid,cwa:w.cwa,zone:w.zone,P:w.P.map(function(x){var q=x.probabilityOfPrecipitation;return {startTime:x.startTime,endTime:x.endTime,temperature:x.temperature,temperatureUnit:x.temperatureUnit,isDaytime:x.isDaytime,windSpeed:x.windSpeed,windDirection:x.windDirection,shortForecast:x.shortForecast,probabilityOfPrecipitation:q?{value:q.value}:null};})};
  if(wv&&wv.vals){var cut=function(v){return v?v.filter(function(x){return new Date(x.validTime.split('/')[0]).getTime()<lim;}):null;};o.v={at:n,vals:cut(wv.vals),k:wv.k,pv:cut(wv.pv),dv:cut(wv.dv),gu:cut(wv.gu),off:wv.off};}
  if(t&&t.full)o.t={at:n,f:t.full.map(function(p){return [p.date.getTime(),p.type,p.v];})};
  o.at=n;A[key]=o;var fv=plFavs(),ks=Object.keys(A).filter(function(k){return fv.indexOf(k)<0;}).sort(function(a,b){return A[b].at-A[a].at;});ks.slice(4).forEach(function(k){delete A[k];});/* starred beaches (max 5) are always kept, plus the last 4 others */
  try{localStorage.setItem(PLK,JSON.stringify(A));}catch(e){var one={};one[key]=o;localStorage.setItem(PLK,JSON.stringify(one));}}catch(e){}}
function plGet(key){var o=plAll()[key],R={},n=Date.now();if(!o)return R;try{
  if(o.w&&n-o.w.at<PLMAX){o.w.saved=1;var w=wNow(o.w);if(w)R.w={at:o.w.at,v:w};}
  if(o.v&&n-o.v.at<PLMAX){var v=wvNow(o.v);if(v)R.v={at:o.v.at,v:v};}
  if(o.t){var z=function(x){return ('0'+x).slice(-2);},t=tNow(o.t.f.map(function(p){var d=new Date(p[0]),f=fmtT(d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate())+' '+z(d.getHours())+':'+z(d.getMinutes()));f.type=p[1];f.v=p[2];return f;}));if(t)R.t={at:o.t.at,v:t,pred:1};}/* tide predictions don't go stale */
}catch(e){}return R;}
function hhmm(t){var d=new Date(t),s=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});return d.toDateString()===new Date().toDateString()?s:d.toLocaleDateString([],{weekday:'short'})+' '+s;}
/* our own data files: if the network hangs (one bar), use the copy offline.js keeps on the phone after ms */
function orSaved(p,url,ms){return new Promise(function(ok,no){var done=0;p.then(function(v){if(!done){done=1;ok(v);}},function(e){if(!done){done=1;no(e);}});
  setTimeout(function(){if(done)return;try{var c=JSON.parse(localStorage.getItem('sl_c:'+url)||'null');if(c&&c.d){var v=JSON.parse(c.d);v.__saved=c.t;done=1;ok(v);}}catch(e){}},ms);});}
function durMs(d){var m=/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(d)||[];return ((+m[1]||0)*24*36e5)+((+m[2]||0)*36e5)+((+m[3]||0)*6e4);}
function waveAt(vals,t){for(var i=0;i<vals.length;i++){var p=vals[i].validTime.split('/'),s0=new Date(p[0]).getTime(),e=s0+durMs(p[1]);if(t>=s0&&t<e)return vals[i].value;}return null;}
function waveFrom(grid){return getJSON(grid,{slmc:1,headers:{Accept:'application/geo+json'}}).then(function(g){var wh=g.properties.waveHeight;var k=(wh&&wh.uom&&/ft|foot/i.test(wh.uom))?1:3.28084;var vals=wh&&wh.values?wh.values.filter(function(v){return v.value!==null;}):[];var gv=function(n){var x=g.properties[n];return x&&x.values?x.values.filter(function(v){return v.value!==null;}):[];},pv=gv('wavePeriod'),dv=gv('waveDirection'),gu=gv('windGust');if(!dv.length)dv=gv('primarySwellDirection');if(!vals.length||vals.every(function(v){return v.value<=0;}))return null;return wvNow({vals:vals,k:k,pv:pv.length?pv:null,dv:dv.length?dv:null,gu:gu.length?gu:null});});}
function gridFor(lat,lon){return getJSON('https://api.weather.gov/points/'+lat.toFixed(4)+','+lon.toFixed(4),{headers:{Accept:'application/geo+json'}}).then(function(p){return p.properties.forecastGridData;});}
function waves(lat,lon,grid){
return waveFrom(grid).then(function(r){if(r)return r;
var OFF=[[0,0.05],[-0.05,0],[0,-0.05],[0,0.12],[-0.12,0],[0,-0.12]];
return Promise.all(OFF.map(function(o){return gridFor(lat+o[0],lon+o[1]).then(waveFrom).catch(function(){return null;});})).then(function(rs){
for(var i=0;i<rs.length;i++){if(rs[i]){rs[i].off=true;return rs[i];}}return null;});
}).catch(function(){return null;});
}
/* wave period + direction text, e.g. " · 8s · from SE" (direction = where the waves come from) */
function wvMeta(p,d){var t='';if(p>0)t+=' · '+Math.round(p)+'s';if(d!=null&&!isNaN(d))t+=' · from '+DIRS[Math.round(((+d%360)+360)%360/22.5)%16];return t;}
function ftTxt(f){if(f<0.5)return '<1';return f<10?(Math.round(f*2)/2).toFixed(1).replace('.0',''):Math.round(f)+'';}
function tides(st){
var b=new Date();b.setHours(0,0,0,0);
var u='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=SharkLeash&datum=MLLW&interval=hilo&units=english&time_zone=lst_ldt&format=json&range=192&station='+st[0]+'&begin_date='+ymd(b);
return getJSON(u).then(function(j){
if(!j.predictions)throw new Error('no predictions');
return tNow(j.predictions.map(function(p){var f=fmtT(p.t);f.type=p.type;f.v=(+p.v).toFixed(1);return f;}));
});
}
var WT=null;
function wtStations(){
if(WT)return Promise.resolve(WT);
try{var c=sessionStorage.getItem('slmc_wt');if(c){WT=JSON.parse(c);return Promise.resolve(WT);}}catch(e){}
return getJSON('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=watertemp').then(function(j){
WT=(j.stations||j.stationList||[]).map(function(s){return [s.id,s.name,+s.lat,+s.lng];}).filter(function(s){return !isNaN(s[2])&&!isNaN(s[3]);});
try{sessionStorage.setItem('slmc_wt',JSON.stringify(WT));}catch(e){}
return WT;
});
}
function waterTemp(lat,lon){
return wtStations().then(function(list){
var c=list.map(function(s){return [s,km(lat,lon,s[2],s[3])];}).filter(function(x){return x[1]<150;}).sort(function(a,b){return a[1]-b[1];}).slice(0,6);
return Promise.all(c.map(function(x){
var s=x[0];
return getJSON('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=water_temperature&application=SharkLeash&units=english&time_zone=lst_ldt&format=json&range=24&station='+s[0]).then(function(j){
var d=(j.data||[]).filter(function(r){return r.v!==''&&!isNaN(parseFloat(r.v))&&parseFloat(r.v)>32&&parseFloat(r.v)<90;});
if(!d.length)return null;
var last=d[d.length-1],ft=fmtT(last.t),age=(Date.now()-ft.date.getTime())/36e5;
return {f:parseFloat(last.v),name:s[1],mi:Math.round(x[1]*0.621),at:(age>3?(ft.day==='Today'?'':ft.day+' ')+ft.t:ft.t),old:age>3};
}).catch(function(){return null;});
})).then(function(rs){for(var k=0;k<rs.length;k++){if(rs[k])return rs[k];}return null;});
}).catch(function(){return null;});
}
function jsonp(u){return new Promise(function(res,rej){var cb='slmcJ'+Date.now()+Math.floor(Math.random()*1e4),sc=document.createElement('script'),done=false;
function end(){try{delete window[cb];}catch(e){window[cb]=undefined;}if(sc.parentNode)sc.parentNode.removeChild(sc);}
window[cb]=function(d){done=true;end();res(d);};
sc.onerror=function(){if(!done){done=true;end();rej(new Error('jsonp'));}};
setTimeout(function(){if(!done){done=true;end();rej(new Error('timeout'));}},12000);
sc.src=u+'&.jsonp='+cb;document.head.appendChild(sc);});}
function buoyTemp(lat,lon){
var q=['station,latitude,longitude,time,WTMP','time>=now-1days','latitude>='+(lat-1.3).toFixed(2),'latitude<='+(lat+1.3).toFixed(2),'longitude>='+(lon-1.3).toFixed(2),'longitude<='+(lon+1.3).toFixed(2),'WTMP!=NaN','orderByMax("station,time")'].map(encodeURIComponent).join('&');
return jsonp('https://coastwatch.pfeg.noaa.gov/erddap/tabledap/cwwcNDBCMet.json?'+q).then(function(j){
var cn=j.table.columnNames,ix=function(n){return cn.indexOf(n);},best=null,bd=1e9;
j.table.rows.forEach(function(r){var v=r[ix('WTMP')];if(v===null||isNaN(v))return;var vf=v*9/5+32;if(vf<=32||vf>=90)return;var d=km(lat,lon,r[ix('latitude')],r[ix('longitude')]);if(d<bd&&d<150){bd=d;best=r;}});
if(!best)return null;
var t=new Date(best[ix('time')]),age=(Date.now()-t.getTime())/36e5,today=t.toDateString()===new Date().toDateString();
var tt=t.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
return {f:best[ix('WTMP')]*9/5+32,name:'Buoy '+best[ix('station')],mi:Math.round(bd*0.621),at:(today?'':t.toLocaleDateString([], {weekday:'short'})+' ')+tt,old:age>3};
}).catch(function(){return null;});
}
function satTemp(lat,lon){var d=.12,q='analysed_sst[(last)][('+(lat-d).toFixed(2)+'):1:('+(lat+d).toFixed(2)+')][('+(lon-d).toFixed(2)+'):1:('+(lon+d).toFixed(2)+')]';
return jsonp('https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41F.json?'+encodeURIComponent(q)).then(function(j){var c=j.table.columnNames,I=function(n){return c.indexOf(n);},b=null,bd=1e9;
j.table.rows.forEach(function(r){var v=r[I('analysed_sst')];if(v===null||isNaN(v)||v<40||v>95)return;var k=km(lat,lon,r[I('latitude')],r[I('longitude')]);if(k<bd){bd=k;b=r;}});
return b?{f:b[I('analysed_sst')],name:'Nearshore satellite',mi:Math.max(1,Math.round(bd*.621)),at:new Date(b[I('time')]).toLocaleDateString([],{month:'short',day:'numeric'}),sat:1}:null;}).catch(function(){return null;});}
function wxIcon(t,day){
t=(t||'').toLowerCase();
if(/thunder|t-storm|tstorm/.test(t))return '⛈️';
if(/snow|flurr|sleet|freezing|ice|wintry/.test(t))return '🌨️';
if(/rain|shower|drizzle/.test(t))return /chance|slight|partly|isolated|scattered/.test(t)&&day?'🌦️':'🌧️';
if(/fog|haze|smoke|mist/.test(t))return '🌫️';
if(/mostly cloudy|overcast|^cloudy/.test(t))return '☁️';
if(/partly/.test(t))return day?'⛅':'☁️';
if(/mostly sunny|mostly clear/.test(t))return day?'🌤️':'🌙';
if(/sunny|clear|fair/.test(t))return day?'☀️':'🌙';
if(/wind|breez|blustery/.test(t))return '🌬️';
return day?'🌤️':'🌙';
}
function ugcHas(txt,zone){ var m=/^([A-Z]{2})Z(\d{3})$/.exec(zone);if(!m)return false;var st=m[1],n=+m[2],cur=null,ok=false;
txt.replace(/\s/g,'').split('-').forEach(function(t){var a=/^([A-Z]{2})Z(\d{3})(?:>(\d{3}))?$/.exec(t),b=/^(\d{3})(?:>(\d{3}))?$/.exec(t);
if(a){cur=a[1];if(cur===st&&n>=+a[2]&&n<=+(a[3]||a[2]))ok=true;}else if(b&&cur===st&&n>=+b[1]&&n<=+(b[2]||b[1]))ok=true;});return ok;}
var ALERTS=[];
/* many beach points sit just offshore in a marine zone, which misses land alerts (floods, rip currents); shark-data.json gives each beach its land zone + county (nws) */
function nwsZones(lat,lon){var b=null,bd=15;(FC_BEACH||[]).forEach(function(x){if(!x.nws)return;var d=km(lat,lon,x.lat,x.lon);if(d<bd){bd=d;b=x;}});return b?b.nws:null;}
function rip(lat,lon,w){
var H={headers:{Accept:'application/geo+json'}},nz=nwsZones(lat,lon),zone=nz?nz[0]:(w&&w.zone);ALERTS=[];
var q=function(u){return getJSON('https://api.weather.gov/alerts/active?'+u,H).catch(function(){return {features:[]};});};
return Promise.all([q('point='+lat.toFixed(4)+','+lon.toFixed(4)),nz?q('zone='+nz.join(',')):{features:[]}]).then(function(rs){
var a={features:(rs[0].features||[]).concat(rs[1].features||[])};
var seen={};(a.features||[]).forEach(function(x){var p=x.properties||{};if(!p.event||seen[p.event])return;seen[p.event]=1;ALERTS.push({ev:p.event,sev:/extreme|severe/i.test(p.severity||'')});});
var f=(a.features||[]).map(function(x){return x.properties.event;}).filter(function(e){return /rip current|beach hazard|high surf/i.test(e);});
if(f.some(function(e){return /rip current/i.test(e);}))return {risk:'High',src:'NWS '+f[0]+' in effect'};
return null;}).catch(function(){return null;}).then(function(al){
if(al)return al;if(!w||!w.cwa)return null;
return getJSON('https://api.weather.gov/products/types/SRF/locations/'+w.cwa+'/latest',H).then(function(p){
var txt=p.productText||'',segs=txt.split('$$'),seg=null;
for(var i=0;i<segs.length;i++){var head=(segs[i].match(/^[A-Z]{2}Z[\d>\-\s]+?-\d{6}-/m)||[''])[0];if(head&&ugcHas(head,zone)){seg=segs[i];break;}}
if(!seg)return {risk:null,src:'NWS '+w.cwa+' surf forecast doesn\u2019t cover this exact spot',old:(Date.now()-new Date(p.issuanceTime))/864e5>2};
var m=/rip current risk[^\n.]*?\.{2,}\s*([a-z]+)/i.exec(seg);
var age=(Date.now()-new Date(p.issuanceTime))/864e5;
if(!m)return null;return {risk:m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase(),src:'NWS surf zone forecast',old:age>2};
}).catch(function(){return null;});});
}
/* ===== Tide curve: the day's rise and fall from NOAA's high/low predictions, tonight's drop window (2 h before sunset on) shaded, a dot for now ===== */
function tideTile(t,lat,lon){
  if(!document.getElementById('slmc-tide-css')){var c=document.createElement('style');c.id='slmc-tide-css';
    c.textContent='#slmc .tile.tide{grid-column:span 2}@media(max-width:640px){#slmc .tile.tide{grid-column:auto}}'
      +'#slmc .tide svg{display:block;width:100%;height:auto;margin:6px 0 2px}#slmc .tide .tdn{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13.5px;font-weight:700;color:rgba(255,255,255,.85)}#slmc .tide .tdn b{color:#fff}';
    document.head.appendChild(c);}
  var hi=t&&t.hi,lo=t&&t.lo,E=t&&(t.full||t.all)||[];
  var lab='<div class="lab">Tides <span style="opacity:.6">· predicted</span></div>';
  if(!E.length)return '<div class="tile tide">'+lab+'<div class="big">--</div><div class="small err">Tide unavailable</div></div>';
  var now=Date.now(),t0=now-3*36e5,t1=now+21*36e5;
  var P=E.map(function(e){return {x:e.date.getTime(),v:+e.v,type:e.type,t:e.t};}).sort(function(a,b){return a.x-b.x;});
  /* before the first known turn: assume the opposite turn about 6.2 h earlier */
  while(P[0].x>t0-36e5){var a=P[0],b=P[1]||P[0];P.unshift({x:a.x-6.21*36e5,v:a===b?a.v:b.v,type:a.type==='H'?'L':'H',est:1});}
  var lv=function(x){for(var i=0;i<P.length-1;i++){var a=P[i],b=P[i+1];if(x>=a.x&&x<=b.x){var k=(x-a.x)/(b.x-a.x);return a.v+(b.v-a.v)*(1-Math.cos(Math.PI*k))/2;}}return P[P.length-1].v;};
  var W=320,H=96,top=26,bot=80,vs=[];/* top leaves a lane above the curve for the drop window label, so it never sits on a high-tide label */for(var x=t0;x<=t1;x+=12*6e4)vs.push(lv(x));
  var mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs),pad=(mx-mn)*.12||.3;mn-=pad;mx+=pad;
  var X=function(x){return (x-t0)/(t1-t0)*W;},Y=function(v){return bot-(v-mn)/(mx-mn)*(bot-top);};
  var pts=[];for(var x2=t0;x2<=t1;x2+=12*6e4)pts.push(X(x2).toFixed(1)+','+Y(lv(x2)).toFixed(1));
  var g='';
  /* drop windows (2 h before sunset to ~4 h after) that fall inside the chart */
  for(var d=-1;d<=1;d++){var day=new Date(now+d*864e5);var w0=eveS(lat,lon,day),w1=w0+6*36e5;
    var a0=Math.max(w0,t0),a1=Math.min(w1,t1);if(a1>a0)g+='<rect x="'+X(a0).toFixed(1)+'" y="'+top+'" width="'+(X(a1)-X(a0)).toFixed(1)+'" height="'+(bot-top)+'" fill="rgba(126,231,135,.16)"/>'+(a1-a0>2*36e5?'<text x="'+((X(a0)+X(a1))/2).toFixed(1)+'" y="10" fill="#7ee787" font-size="9" font-weight="800" text-anchor="middle">'+eveLbl(w0).replace(/\u00a0/g,' ')+'</text>':'');}
  g+='<polygon points="0,'+bot+' '+pts.join(' ')+' '+W+','+bot+'" fill="rgba(110,231,255,.18)"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="#6ee7ff" stroke-width="2"/>';
  /* turn labels */
  P.forEach(function(p){if(p.est||p.x<t0+20*6e4||p.x>t1-20*6e4)return;var px=X(p.x),py=Y(p.v),up=p.type==='H';
    g+='<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="2.6" fill="#fff"/><text x="'+px.toFixed(1)+'" y="'+(up?py-5:py+11).toFixed(1)+'" fill="#fff" font-size="9" font-weight="800" text-anchor="middle">'+(up?'H ':'L ')+p.t.replace(':00','').replace(' AM','a').replace(' PM','p')+'</text>';});
  /* now */
  var nx=X(now),ny=Y(lv(now)),rising=lv(now+15*6e4)>lv(now);
  g+='<line x1="'+nx.toFixed(1)+'" y1="'+top+'" x2="'+nx.toFixed(1)+'" y2="'+bot+'" stroke="rgba(255,255,255,.35)" stroke-dasharray="2 3"/><circle cx="'+nx.toFixed(1)+'" cy="'+ny.toFixed(1)+'" r="4" fill="#ff4444" stroke="#fff" stroke-width="1.5"/><text x="'+nx.toFixed(1)+'" y="'+(H-2)+'" fill="rgba(255,255,255,.7)" font-size="9" font-weight="800" text-anchor="middle">now · '+(rising?'rising':'falling')+'</text>';
  var nxt='';if(hi)nxt+='<span>⬆️ High <b>'+hi.t+'</b> '+(hi.day==='Today'?'':hi.day+' ')+'· '+hi.v+' ft</span>';if(lo)nxt+='<span>⬇️ Low <b>'+lo.t+'</b> '+(lo.day==='Today'?'':lo.day+' ')+'· '+lo.v+' ft</span>';
  return '<div class="tile tide">'+lab+'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Tide curve for the next day">'+g+'</svg><div class="tdn">'+nxt+'</div></div>';}
function sunTimes(d,lat,lon){var R=Math.PI/180,J=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate(),12)/864e5+2440587.5,n=Math.round(J-2451545+0.0008-lon/360),
Js=2451545+0.0009-lon/360+n,M=(357.5291+0.98560028*(Js-2451545))%360,C=1.9148*Math.sin(M*R)+0.02*Math.sin(2*M*R)+0.0003*Math.sin(3*M*R),L=(M+C+180+102.9372)%360,
Jt=Js+0.0053*Math.sin(M*R)-0.0069*Math.sin(2*L*R),dec=Math.asin(Math.sin(L*R)*Math.sin(23.44*R)),
w=Math.acos((Math.sin(-0.833*R)-Math.sin(lat*R)*Math.sin(dec))/(Math.cos(lat*R)*Math.cos(dec)))/R/360,toD=function(j){return new Date((j-2440587.5)*864e5);};
return {rise:toD(Jt-w),set:toD(Jt+w)};}
function bestWindow(tl,lat,lon){
if(!tl||!tl.all||!tl.all.length)return null;var now=Date.now(),end=now+30*36e5,sun=[];
for(var k=-1;k<=2;k++){var d=new Date(now+k*864e5);sun.push(sunTimes(d,lat,lon));}
function dark(t){for(var i=0;i<sun.length-1;i++){if(t>sun[i].set.getTime()&&t<sun[i+1].rise.getTime())return true;}return false;}
function nearDusk(t){return sun.some(function(s){return Math.abs(t-s.set.getTime())<75*6e4||Math.abs(t-s.rise.getTime())<75*6e4;});}
var best=null;
tl.all.forEach(function(p){var turn=p.date.getTime();if(turn>end)return;var a=Math.max(turn-2*36e5,now),b=turn+1*36e5;if(b<=now)return;
var sc=0;for(var t=a;t<b;t+=15*6e4){sc+=dark(t)?2:0;sc+=nearDusk(t)?1.5:0;}sc+=1;
if(!best||sc>best.sc)best={sc:sc,a:a,b:b,p:p,dark:dark((a+b)/2)||dark(turn),dusk:nearDusk(a)||nearDusk(turn)||nearDusk(b)};});
return best;}
function hmr(a,b){var x=hm(a),y=hm(b),pa=x.slice(-2),pb=y.slice(-2);return (pa===pb&&/[AP]M$/.test(pa)?x.slice(0,-3):x)+'–'+y;}
/* evening drop window: from the hour nearest 2 h before sunset, 6 hours (same as the scoring job). Anglers set baits an hour or two before dark. */
function eveS(lat,lon,day){var s=sunTimes(day,lat,lon).set.getTime();return Math.round((s-2*36e5)/36e5)*36e5;}
function eveNext(lat,lon,now){now=now||Date.now();for(var k=-1;k<=3;k++){var S=eveS(lat,lon,new Date(now+k*864e5));if(S+6*36e5>now)return S;}return null;}
function eveLbl(S){return hmr(S,S+6*36e5);}
function hm(t){return new Date(t).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}).replace(':00','').replace(' ','\u00a0');}
function moon(d){
var SYN=29.530588853,ref=Date.UTC(2000,0,6,18,14),age=((d.getTime()-ref)/864e5)%SYN;if(age<0)age+=SYN;
var ill=Math.round((1-Math.cos(2*Math.PI*age/SYN))/2*100);
var names=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'],icons=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'];
var k=Math.floor((age/SYN)*8+0.5)%8;
var toFull=(SYN/2-age+SYN)%SYN,toNew=SYN-age;
var fmt=function(n){var x=new Date(d.getTime()+n*864e5);return x.toLocaleDateString([], {month:'short',day:'numeric'});};
var next=toFull<toNew?'Full moon ~'+fmt(toFull):'New moon ~'+fmt(toNew);
if(k===4)next='New moon ~'+fmt(toNew);if(k===0)next='Full moon ~'+fmt(toFull);
return {name:names[k],icon:icons[k],ill:ill,next:next,age:age,syn:SYN};
}
function arrowSVG(dir){var i=DIRS.indexOf(dir);var deg=i<0?0:i*22.5+180;return '<svg class="arrow" viewBox="0 0 24 24" style="transform:rotate('+deg+'deg)" aria-hidden="true"><path d="M12 2l6 14-6-3-6 3z" fill="#e4572e"/></svg>';}

/* ===== 7-evening outlook: same scoring as Best Beaches (wind, surf, water temp, sharks running, deep water, front) ===== */
var FC_SPM={},FC_BEACH=[],FC_BBP=null,FC_DIRS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
var FC_SPX={sk:[70,88],bn:[70,88],sb:[58,82],st:[55,76],du:[62,80],bt:[68,86],sp:[68,86],sn:[66,88],bo:[68,90],ft:[70,88],bu:[70,92],le:[70,90],ti:[72,90],nu:[72,90],sh:[72,88],gh:[72,88],sm:[50,72],sd:[40,64],wh:[54,75]};
var FC_ROWS=null,FC_REG={};function fcLv(code,st,mo,lat){var rows=FC_ROWS||FC_SPM[st]||[];for(var i=0;i<rows.length;i++)if(rows[i][0]===code){var P=rows[i][1];if(code==='bu'&&st==='FL'&&lat<27.6)P='222333333222';return +P.charAt(mo);}return 0;}
/* Dec 3 2026: same wave math as the nightly Drop Score job. Long-period swell (over 9 s) counts as taller by (period/9)^0.4, the breaker-height rule (Komar & Gaylord);
   a swell running along the beach or from behind it counts less (head-on 1, side-on 0.6, from behind 0.4); short chop under 5 s at 2 ft+ is -2. */
function fcDirF(from,faces){if(from==null||isNaN(from)||faces==null)return 1;var d=Math.abs(from-faces)%360;if(d>180)d=360-d;return d<=45?1:d<=90?1-0.4*(d-45)/45:0.6-0.2*Math.min(1,(d-90)/45);}
/* Dec 4 2026: same as the nightly job: sharks 15 + bait 10 where the region has a bait calendar (bait scaled by the temp score), and +5 when a high tide falls in the evening window. */
var FC_BAIT={};
/* Dec 4 2026: only land-based targets count (same list as the nightly job); no target running at all (even occasional) at this water temp caps the score at 50 */
/* Dec 7 2026: dusky counts too; tiger gets full points from 75 to 84 F, half points at the edges of its range (same as the nightly job) */
var FC_TGT=['bt','sp','bu','ti','le','gh','sh','sb','st','nu','du','wh'],FC_NOTGT_CAP=50,FC_PREF={ti:[75,84]};
function fcPrefF(c,wt,t){var p=FC_PREF[c];if(!p||wt==null||(wt>=p[0]&&wt<=p[1]))return 1;return wt<p[0]?1-0.5*Math.min(1,(p[0]-wt)/Math.max(1,p[0]-t[0])):1-0.5*Math.min(1,(wt-p[1])/Math.max(1,t[1]-p[1]));}
/* Dec 13 2026: same as the nightly job: gusts (scored wind = average + half the gap up to the gusts), onshore wind (up to -14 at 16 mph+ straight onshore)
   and wind against the tide (incoming tide with wind blowing off the land, every beach; up to -5). Gusts of 35 mph+ count as too windy to fly. */
var FC_DIRDEG={};FC_DIRS.forEach(function(d,i){FC_DIRDEG[d]=i*22.5;});
function fcOnF(from,faces){if(from==null||isNaN(from)||faces==null)return 0;var d=Math.abs(from-faces)%360;if(d>180)d=360-d;return d>=90?0:Math.cos(d*Math.PI/180);}
function fcScore(st,lat,w,wv,wt,dp,mo,wp,wd,faces,rk,hiTide,ex){var b={};ex=ex||{};
  var v=w?(w.gust!=null&&w.gust>w.avg?w.avg+0.5*(w.gust-w.avg):w.avg):null;b.wind=v===null?10:v<5?10+3*v:v<=12?25:v>=29?0:Math.round(25*(29-v)/17);
  var on=w?fcOnF(w.dirDeg!=null?w.dirDeg:FC_DIRDEG[w.dir],faces):0;b.onshore=v==null?0:-Math.round(14*on*Math.max(0,Math.min(1,(v-8)/8)));
  var dg=w?(w.dirDeg!=null?w.dirDeg:FC_DIRDEG[w.dir]):null,off=dg==null?0:fcOnF((dg+180)%360,faces),ag=ex.fall==null?0:(1-ex.fall)*off;
  b.tidewind=v!=null?-Math.round(5*ag*Math.max(0,Math.min(1,(v-8)/10))):0;
  var we=wv==null?null:wv*fcDirF(wd,faces)*(wp>9?Math.pow(Math.min(wp,20)/9,0.4):1);
  b.waves=we==null?8:we<1?9:we<=3?15:we<=5?Math.round(15-5*(we-3)):Math.max(-40,Math.round(5-15*(we-5)));if(we!=null&&wp>0&&wp<5&&we>=2&&b.waves>0)b.waves=Math.max(0,b.waves-2);
  b.temp=wt==null?4:(wt>=66&&wt<=82)?10:Math.max(0,Math.round(10-(wt<66?66-wt:wt-82)));
  var sum=0,tgt=0;(FC_ROWS||FC_SPM[st]||[]).forEach(function(r){if(FC_TGT.indexOf(r[0])<0)return;var l=fcLv(r[0],st,mo,lat),t=FC_SPX[r[0]];if(!l||!t)return;/* smooth fade at the edges of each shark's temp range, same as the nightly job */var ff=wt==null?1:1/(1+Math.exp(t[0]-wt))*1/(1+Math.exp(wt-t[1]));if(ff<0.1)return;sum+=(l===3?3:l===2?2:0.5)*fcPrefF(r[0],wt,t)*ff;tgt=Math.max(tgt,ff);});
  var bt=FC_BAIT[rk]||FC_BAIT[st],bsum=0;
  if(bt){bt.forEach(function(r){var l=+String(r[1]).charAt(mo);if(l)bsum+=l===3?3:l===2?2:0.5;});b.sharks=Math.round(25*Math.min(1,sum/8));b.bait=Math.round(10*Math.min(1,bsum/8)*b.temp/10);}
  else b.sharks=Math.round(35*Math.min(1,sum/8));
  var d=dp?dp.d10:'';b.deep=dp&&dp.c==='i'?12:!d?7:d.charAt(0)==='+'||+d>800?2:+d<=150?15:Math.round(15-10*Math.min(1,(+d-150)/450));
  b.front=w&&w.front?5:0;b.tide=hiTide?5:0;var tot=Math.max(0,b.wind+b.waves+b.temp+b.sharks+(b.bait||0)+b.deep+b.front+b.tide+b.onshore+b.tidewind);
  if(w&&(w.avg>=25||(w.gust!=null&&w.gust>=35))){b.nofly=1;tot=Math.min(tot,40);}if(we!=null&&we>5.5){var rc=we>=6.5?40:Math.round(100-60*(we-5.5)/1);if(rc<tot){b.rough=1;tot=rc;}}if(!tgt)b.notarget=1;if(tgt<1&&tot>FC_NOTGT_CAP)tot=Math.round(FC_NOTGT_CAP+(tot-FC_NOTGT_CAP)*tgt);return {tot:tot,b:b};}
/* Dec 29 2026 (David: "a strong headwind going out is better than a strong tailwind going out"; "I just want it to be a warning"; "make sure you're on a full battery"): wind off the land pushes a drone out
   easy, then it fights that wind home on a low battery. Warning only, the score is not changed. Uses the wind the Drop Score used and the way the beach faces: 15 mph or more, within 45 degrees of straight off the land.
   Over 20 mph (or gusts of 35) it says best not to fly. Quiet where drones or shark fishing are banned, and once that night's window is over. */
/* the drone from David's Gen 2 bag topper, tipped into the wind: orange = full battery, red = best not to fly */
var TWI=['data:image/png;base64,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','data:image/png;base64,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'];
function fcTail(b,faces,noDr,now){var w=b&&b.w;if(!w||w.avg==null||w.avg<15||faces==null||noDr||/drone|shark fishing banned/i.test(b.flag||''))return null;
  var st=Date.parse(w.start);if(!st||st+6*36e5<now)return null;var dg=w.dirDeg!=null?w.dirDeg:FC_DIRDEG[w.dir];if(dg==null||isNaN(dg)||fcOnF((dg+180)%360,faces)<0.707)return null;
  return {st:st,big:w.avg>20||(w.gust!=null&&w.gust>=35),txt:esc(w.dir)+' '+w.avg+' mph'+(w.gust&&w.gust>w.avg+3?', gusts '+w.gust:'')};}
function fcNearBeach(lat,lon){var b=null,bd=1e9;FC_BEACH.forEach(function(x){var d=km(lat,lon,x.lat,x.lon);if(d<bd){bd=d;b=x;}});return bd<=15?b:null;}
function fcDeep(b){if(!b||!b.depth)return null;var d=b.depth,C={high:'h',medium:'m',low:'l',inlet:'i'};return {d10:d.to10ftYd==null?'':String(d.to10ftYd).replace(/^>\s*/,'+'),c:C[d.confidence]||'m'};}
var BB_URL='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/best-beaches.json';function fcBB(){if(!FC_BBP)FC_BBP=fetch(BB_URL+'?t='+Math.floor(Date.now()/3e5)).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});return FC_BBP;}
/* thunderstorms in the forecast between window start S and 6 hours later: {pop, from} or null */
function fcStorm(P,S){if(!P||S==null)return null;var now=Date.now(),a=Math.max(S,now-36e5),hit=P.filter(function(p){var t=new Date(p.startTime).getTime();return t>=a&&t<S+6*36e5&&/thunder|t-storm/i.test(p.shortForecast||'');});if(!hit.length)return null;
  var pop=0;hit.forEach(function(p){var v=p.probabilityOfPrecipitation&&p.probabilityOfPrecipitation.value;if(v>pop)pop=v;});
  return {pop:pop||null,from:new Date(hit[0].startTime).toLocaleTimeString([],{hour:'numeric'})};}
function fcMax(p){var m=String(p.windSpeed).match(/\d+/g)||[0];return Math.max.apply(null,m.map(Number));}
function fcDays(P,lat,lon){var now=Date.now(),out=[],seen={},S0=eveNext(lat,lon,now);if(S0==null)return out;
  for(var k=0;k<8&&out.length<7;k++){var S=eveS(lat,lon,new Date(S0+k*864e5+2*36e5)),i=-1;for(var j=0;j<P.length;j++){var tj=new Date(P[j].startTime).getTime();if(tj>=now-36e5&&tj>=S&&tj<S+6*36e5){i=j;break;}}if(i<0)continue;
    var t=new Date(P[i].startTime),key=new Date(S).toDateString();if(seen[key])continue;seen[key]=1;
    var W=P.slice(i,i+6);if(W.length<3)break;var sp=W.map(fcMax),avg=sp.reduce(function(a,b){return a+b;},0)/sp.length;
    var A=P.slice(i,i+36),t0=A[0].temperature,n=0;A.forEach(function(p){var d=FC_DIRS.indexOf(p.windDirection);if((d>=13||d<=2)&&t0-p.temperature>=8)n++;});
    var before=P.slice(i,i+4).every(function(p){var d=FC_DIRS.indexOf(p.windDirection);return d>=5&&d<=11;});
    var vx=0,vy=0;W.forEach(function(p,k){var dg=FC_DIRDEG[p.windDirection];if(dg==null)return;vx+=sp[k]*Math.sin(dg*Math.PI/180);vy+=sp[k]*Math.cos(dg*Math.PI/180);});
    out.push({storm:W.some(function(p){return /thunder|t-storm/i.test(p.shortForecast||'');}),start:t,avg:Math.round(avg),dir:W[0].windDirection,dirDeg:vx||vy?(Math.atan2(vx,vy)*180/Math.PI+360)%360:null,front:n>=2&&before});}
  return out;}
function fcWhy(b,v,wv,wt){if(!b)return '';if(b.notarget)return '🦈 no target sharks';if(b.rough)return '🌊 too rough to hold bottom';var r=[['wind',b.wind/25],['waves',wv==null?1:b.waves/15],['temp',wt==null?1:b.temp/10],['sharks',(b.sharks+(b.bait||0))/35],['deep',b.deep/15]].sort(function(x,y){return x[1]-y[1];})[0];if(r[1]>=0.6)return '';
  return r[0]==='wind'?(v!=null&&v<5?'🍃 very light wind':'💨 windy'):r[0]==='waves'?(wv!=null&&wv<1?'🏖️ flat surf':'🌊 rough surf'):r[0]==='temp'?(wt!=null&&wt>82?'🔥 hot water':'🥶 cold water'):r[0]==='sharks'?'🦈 few sharks':'📏 deep water far';}
function fcCol(v){return v>=80?'#7ee787':v>=60?'#ffb020':'#ff6a6a';}
/* ===== Past years (TEST): this night in past seasons + best weeks, from the backfill files in the public repo (data/past/<beach>.json) ===== */
var PAST_BASE='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/past/',PAST_C={};
var PAST_MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function pastSlug(n){return String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
function pastGet(fid){if(!PAST_C[fid])PAST_C[fid]=fetch(PAST_BASE+fid+'.json?t='+Math.floor(Date.now()/36e5)).then(function(r){return r.ok?r.json():null;})
  .then(function(j){/* Dec 15 2026: scores show out of 100, never more */if(j&&j.days)Object.keys(j.days).forEach(function(k){var r=j.days[k];if(Array.isArray(r)&&r[0]>100)r[0]=100;});return j;}).catch(function(){return null;});return PAST_C[fid];}
/* week of the year, 0-51 (Dec 31 and Feb 29 fold into their neighbors) */
function pastWk(md){var m=+md.slice(0,2),d=+md.slice(3,5),doy=Math.round((Date.UTC(2025,m-1,Math.min(d,m===2?28:31))-Date.UTC(2025,0,1))/864e5);return Math.min(51,Math.floor(doy/7));}
function pastWkLabel(w){var a=new Date(Date.UTC(2025,0,1+w*7)),b=new Date(Date.UTC(2025,0,1+w*7+6));if(w===51)b=new Date(Date.UTC(2025,11,31));
  return PAST_MON[a.getUTCMonth()]+' '+a.getUTCDate()+'–'+(b.getUTCMonth()!==a.getUTCMonth()?PAST_MON[b.getUTCMonth()]+' ':'')+b.getUTCDate();}
/* pure math, no page access: what the panel shows */
function pastCalc(p,now){if(!p||!p.days)return null;var D=p.days,md=('0'+(now.getMonth()+1)).slice(-2)+'-'+('0'+now.getDate()).slice(-2);
  var y0=+p.from.slice(0,4),y1=+p.to.slice(0,4),nights=[];
  var tk=now.getFullYear()+'-'+md;for(var y=y1;y>=y0;y--){var r=D[y+'-'+md];if(r&&y+'-'+md!==tk)nights.push({y:y,sc:r[0],mph:r[1],dir:r[2],wv:r[3],wt:r[4],hi:r[5]});}
  var S=[],N=[];for(var i=0;i<52;i++){S.push(0);N.push(0);}
  var W={},tideFrom=null;for(var k in D){if(D[k][5]&&(!tideFrom||k<tideFrom))tideFrom=k;var w=pastWk(k.slice(5)),v=D[k][0];(W[w]=W[w]||[]).push(k);if(v==null)continue;S[w]+=v;N[w]++;}
  var avg=S.map(function(s,i){return N[i]?Math.round(s/N[i]):null;}),cur=pastWk(md);
  /* consistency: each year's average for the week; a year is "good" when that average is 80+ (green) */
  var YW={};for(var k2 in D){var v2=D[k2][0];if(v2==null)continue;var w2=pastWk(k2.slice(5)),y2=k2.slice(0,4);YW[w2]=YW[w2]||{};(YW[w2][y2]=YW[w2][y2]||[]).push(v2);}
  var gd=avg.map(function(v,i){var Y=YW[i]||{},ys=Object.keys(Y).sort().map(function(y){var a=Y[y],t=0;a.forEach(function(x){t+=x;});t=Math.round(t/a.length);return {y:+y,a:t,ok:t>=80};});
    var g=ys.filter(function(x){return x.ok;}).length,L=ys.length,note='',gap=0;
    if(L>=4){var r2=(ys[L-1].a+ys[L-2].a)/2,e=0;for(var j=0;j<L-2;j++)e+=ys[j].a;gap=r2-e/(L-2);}
    if(L>=4&&!ys[L-1].ok&&!ys[L-2].ok&&g>=2&&gap<=-8)note='The last 2 years were weaker this week than the years before. That could be a shift, so check recent reports.';
    else if(L>=4&&ys[L-1].ok&&ys[L-2].ok&&g<=L-2&&gap>=8)note='The last 2 years were better this week than the years before.';
    return {g:g,n:L,ys:ys,note:note};});
  var order=avg.map(function(v,i){return [i,v];}).filter(function(x){return x[1]!=null;}).sort(function(a,b){var A=gd[a[0]],B=gd[b[0]],ra=A.n>=3?A.g/A.n:-1,rb=B.n>=3?B.g/B.n:-1;return rb-ra||b[1]-a[1];});
  var rank=0;order.forEach(function(x,i){if(x[0]===cur)rank=i+1;});
  return {md:md,nights:nights,avg:avg,cur:cur,curAvg:avg[cur],rank:rank,of:order.length,best:order.slice(0,3),gd:gd,W:W,tideFrom:tideFrom,years:Math.round((Date.parse(p.to)-Date.parse(p.from))/(365.25*864e5))};}
(function(){if(document.getElementById('slmc-past-css'))return;var s=document.createElement('style');s.id='slmc-past-css';
  s.textContent='#slmc .ph .phr{display:flex;flex-direction:column;gap:6px;margin:0 0 10px}'
  +'#slmc .ph .phy{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:12px;flex-wrap:wrap;row-gap:2px;padding:8px 12px;font-size:13px;font-weight:700;color:rgba(255,255,255,.82)}'
  +'#slmc .ph .phy b{font-size:13px;color:rgba(255,255,255,.6);min-width:38px}'
  +'#slmc .ph .phy .phs{font-size:22px;font-weight:900;min-width:44px;text-align:right}'
  +'#slmc .ph .phy span{white-space:nowrap}'
  +'#slmc .ph .phb{display:flex;align-items:flex-end;gap:2px;height:56px;margin:6px 0 2px}'
  +'#slmc .ph .phb i{flex:1;border-radius:2px 2px 0 0;opacity:.55;min-height:2px}'
  +'#slmc .ph .phb i.now{opacity:1;outline:2px solid #6ee7ff;outline-offset:1px}'
  +'#slmc .ph .phm{display:flex;justify-content:space-between;font-size:10.5px;color:rgba(255,255,255,.45);font-weight:800;margin:0 0 10px}'
  +'#slmc .ph .phw{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}'
  +'#slmc .ph .phw span{background:rgba(126,231,135,.1);border:1px solid rgba(126,231,135,.4);border-radius:999px;padding:5px 11px;font-size:12.5px;font-weight:800;color:#fff}'
  +'#slmc .ph .phw span b{color:#7ee787;margin-left:4px}#slmc .ph .phw span small{color:rgba(255,255,255,.6);font-size:11px;font-weight:700;margin-left:5px}'
  +'#slmc .ph details{background:rgba(110,231,255,.06);border:1px solid rgba(110,231,255,.45);border-radius:16px;padding:0 14px;box-shadow:0 0 0 1px rgba(110,231,255,.08),0 10px 30px rgba(0,0,0,.25)}'
  +'#slmc .ph summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:13px 0;min-height:48px}'
  +'#slmc .ph summary::-webkit-details-marker{display:none}'
  +'#slmc .ph .pht{font-size:13.5px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ff4444}'
  +'#slmc .ph .phs2{font-size:12.5px;font-weight:700;color:rgba(255,255,255,.7);flex:1}'
  +'#slmc .ph .phx{margin-left:auto;display:inline-flex;align-items:center;gap:6px;background:rgba(110,231,255,.16);border:1px solid rgba(110,231,255,.6);color:#6ee7ff;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:900;white-space:nowrap}'
  +'#slmc .ph summary:hover .phx{background:rgba(110,231,255,.28)}'
  +'#slmc .ph .phx i{font-style:normal;display:inline-block;font-size:17px;line-height:1;transition:transform .2s}#slmc .ph details[open] .phx i{transform:rotate(180deg)}'
  +'#slmc .ph details:not([open]) .phl::before{content:"Show history"}#slmc .ph details[open] .phl::before{content:"Hide"}'
  +'#slmc .ph .phc{padding:0 0 12px}'
  +'#slmc .ph .phb{cursor:pointer}#slmc .ph .phb i.pick{opacity:1;box-shadow:0 0 0 2px #fff}'
  +'#slmc .ph .pwh{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13.5px;font-weight:800;margin:6px 0 0}'
  +'#slmc .ph .pwh button{min-height:38px;min-width:42px;padding:0;border-radius:10px;font-size:20px;line-height:1;cursor:pointer}'
  +'#slmc .ph .pwr{display:flex;align-items:center;gap:4px;margin:0 0 4px}'
  +'#slmc .ph .pwr b{font-size:12px;color:rgba(255,255,255,.55);min-width:38px;flex:none}'
  +'#slmc .ph .pwr button{flex:1 1 0;min-width:0;min-height:42px;padding:3px 0;border-radius:8px;font-size:15px;font-weight:900;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;cursor:pointer}'
  +'#slmc .ph .pwr button small{font-size:9.5px;color:rgba(255,255,255,.5);font-weight:700;white-space:nowrap}'
  +'#slmc .ph .pwr button.on{border-color:#6ee7ff;background:rgba(110,231,255,.14)}'
  +'#slmc .ph .pwn{font-size:12.5px;color:rgba(255,255,255,.82);font-weight:600;margin:6px 0 10px;min-height:1.2em}'
  +'#slmc .ph .phv{margin:16px 0 0;font-size:15px;font-weight:900;color:#fff}'
  +'#slmc .ph h4{margin:12px 0 6px;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ff4444}';
  document.head.appendChild(s);})();
/* El Nino / La Nina wave dial (David, Dec 29 2026): blue La Nina on the left, orange El Nino on the right.
   The shark fin is NOAA's index, -2.5 to +2.5, riding from one side to the other. */
/* David, Dec 29: "it's in the shape of an eye. Instead of a circle." / "It's more like a yin yang." / "That can be your small visual." So: a round yin-yang. */
var ENSO_S='M60,4 A28,28 0 0 1 60,60 A28,28 0 0 0 60,116';
function ensoYin(v,px,label){var x=60+Math.max(-2.5,Math.min(2.5,v))/2.5*36;
 return '<svg viewBox="0 0 120 120" width="'+px+'" height="'+px+'" style="flex:none;display:block"'+(label?' role="img" aria-label="'+label+'"':' aria-hidden="true"')+'><circle cx="60" cy="60" r="56" fill="#ff7a24"/><path d="'+ENSO_S+' A56,56 0 0 1 60,4 Z" fill="#1674d1"/>'
 +'<path d="'+ENSO_S+'" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><circle cx="60" cy="60" r="56" fill="none" stroke="#fff" stroke-width="3.5"/>'
 +'<path transform="translate('+x.toFixed(1)+',62) scale('+(px<30?1.3:.95)+')" d="M-18,14 C-10,7 -4,-10 10,-19 C6,-7 9,6 16,14 C7,11 -8,11 -18,14 Z" fill="#fff" stroke="#07121f" stroke-width="6" stroke-linejoin="round" paint-order="stroke"/></svg>';}
function ensoDial(v,label){return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;font-size:14px;font-weight:800"><span style="color:#6ee7ff">La Niña</span>'+ensoYin(v,132,label)+'<span style="color:#ff9f43">El Niño</span></div>';}
/* David, Dec 29: "I think we need to do a better job of explaining what this could do for anglers" / "well, what does that matter?" One "For you" line by state, season and type.
   The numbers are ours: share of Dec-Feb nights with wind under 12 mph and waves under 4 ft, the 2023-24 El Nino winter against the average of the four La Nina winters
   (2021-22, 2022-23, 2024-25, 2025-26). Shown only where the gap was 8 points or more. One El Nino winter, so the words stay "can". Storm, tide and hurricane tendencies are NOAA's. */
var ENSO_CALM={FL:[59,72],AL:[52,63],GA:[59,68],SC:[69,77]};
function ensoWhy(E,st){var n=E&&E.now||{},t=n.type,m=new Date().getMonth()+1,win=m>=10||m<=4,trop=m>=6&&m<=9,c=ENSO_CALM[st],south=/^(NC|MS|LA|TX)$/.test(st),mid=/^(VA|MD|DE|NJ)$/.test(st),five=function(p){return Math.round(p/10);};
  var o={say:'no push either way right now. Go by tonight’s score.',more:'Nothing in the Pacific is pushing your beach one way or the other right now, so the nightly score is the thing to watch.'};
  if(t==='nino'||t==='nina')o={say:'this matters most in winter and hurricane season. Go by tonight’s score.',more:'El Niño and La Niña push our weather hardest in winter and in hurricane season. Right now they’re not doing much at your beach.'};
  if(t==='nino'&&win){
    if(c)o={say:'this winter could bring fewer calm nights. When a good one shows up, go.',more:'NOAA says El Niño steers more storms across the South. In our records for this state, about '+five(c[0])+' in 10 nights were calm enough to fish easy in the 2023–24 El Niño winter. In the four La Niña winters around it, about '+five(c[1])+' in 10 were. That’s one El Niño winter, so it’s a lean, not a promise.'};
    else if(south)o={say:'storms can roll through more often. Check all 7 evenings before you drive.',more:'NOAA says El Niño steers more storms across the South. Our own nights here didn’t show a clear change in the last El Niño winter, so watch the week ahead, not the season.'};
    else if(mid)o={say:'more coastal storms are possible, and water can run higher than the tide chart. Set up farther back.',more:'NOAA says El Niño often steers storms toward the mid-Atlantic and can push tides higher than predicted. Our own nights here were no rougher in the last El Niño winter, so watch for the odd storm, but don’t expect a rough winter from this alone.'};
    else o={say:'no clear change here. Go by tonight’s score.',more:'In our records, nights here were no rougher in the last El Niño winter than in the La Niña winters around it.'};
  }else if(t==='nina'&&win){o=c?{say:'calm nights can come more often than in an El Niño winter.',more:'In our records for this state, about '+five(c[1])+' in 10 winter nights were calm enough to fish easy in four La Niña winters, against about '+five(c[0])+' in 10 in the 2023–24 El Niño winter.'}:{say:'no clear change here. Go by tonight’s score.',more:'Our records don’t show a clear La Niña change at beaches in this state.'};}
  else if(trop&&t==='nino')o={say:'usually fewer Atlantic hurricanes. It only takes one, so keep checking.',more:'NOAA says El Niño makes it harder for hurricanes to form in the Atlantic. That can mean fewer long stretches of storm swell in late summer.'};
  else if(trop&&t==='nina')o={say:'usually a busier hurricane season. Watch for storm swell.',more:'NOAA says La Niña makes it easier for hurricanes to form in the Atlantic. Big swell can reach your beach days ahead of a storm.'};
  return o;}
function ensoFacts(E){var n=E&&E.now;if(!n||n.index==null||Date.now()-Date.parse(n.month+'-15T12:00:00Z')>120*864e5)return null;var v=+n.index,a=Math.abs(v),k=n.type==='nino'?'El Niño':n.type==='nina'?'La Niña':'',m=+n.month.slice(5,7)-1,M=function(i){return PAST_MON[(i+12)%12];};
  return {v:v,k:k,t:k?(a>=2?'Very strong':a>=1.5?'Strong':a>=1?'Moderate':'Weak')+' '+k:'Neutral',col:k==='El Niño'?'#ff9f43':k?'#6ee7ff':'#fff',idx:'NOAA index '+(v>0?'+':v<0?'−':'')+(Math.round(a*10)/10).toFixed(1)+', '+M(m-1)+' to '+M(m+1)+' average'};}
/* David, Jan 1 2027: "I didn't realize it had a clickable function." The name was orange with a small arrow, so it read as a status. Same cyan "... \u203a" line as the other taps in the app. */
function ensoTile(E,st){var f=ensoFacts(E);if(!f)return '';
  return '<button type="button" class="slensoq" data-st="'+(st||'')+'" aria-haspopup="dialog" aria-label="'+f.t+': why it matters" style="display:flex;align-items:center;width:100%;min-height:48px;margin:6px 0 0;padding:0;background:none;border:none;color:'+f.col+';font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer">'+ensoMini(f.v,46)+'<span style="line-height:1.25;margin-left:10px"><span style="font-size:15.5px;font-weight:900">'+(f.k||'Neutral')+'</span>'+(f.k?'<br><span style="font-size:12.5px;color:rgba(255,255,255,.75)">'+f.t.replace(' '+f.k,'')+'</span>':'')+'<br><span style="display:inline-block;margin-top:4px;color:#6ee7ff;font-size:13.5px">Why it matters ›</span></span></button>';}
function ensoHead(E,st){var f=ensoFacts(E);return f?ensoDial(f.v,f.t)+'<div style="margin:4px 0 10px;font-size:14.5px;line-height:1.5"><b style="color:'+f.col+'">'+f.t+'</b><br><span style="color:rgba(255,255,255,.65);font-size:13px">'+f.idx+'</span></div><p style="margin:0 0 10px;font-size:16px;line-height:1.45"><b>For you:</b> '+ensoWhy(E,st).say+'</p>':'';}
/* Dec 29 2026 (David: "Let's do it"): El Nino / La Nina label on each past year, from NOAA's own list (enso.js in the scoring job writes data/enso.json). Label only, no score uses it. */
var ENSO_P=null;function ensoGet(){if(!ENSO_P)ENSO_P=Promise.race([fetch('https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/enso.json').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}),new Promise(function(ok){setTimeout(function(){ok(null);},2500);})]);return ENSO_P;}
/* David, Dec 29: "Yes. Go ahead and add it." / "I just want it to be understood what it is." A small copy of the wave dial beside each year, the fin at that month's index, with the strength in words. */
function ensoMini(v,w){w=w||24;return ensoYin(v,w);}
window.SLENSO={get:ensoGet,why:ensoWhy,head:ensoHead};
function ensoTag(E,ym){var x=E&&E.months&&E.months[ym];if(!x||x[0]==null)return '';var a=Math.abs(x[0]),t=x[1],w=a>=2?'Very strong':a>=1.5?'Strong':a>=1?'Moderate':'Weak';
  return '<span style="display:flex;align-items:center;gap:7px;white-space:nowrap;flex:0 0 100%;color:'+(t==='nino'?'#ff9f43':t==='nina'?'#6ee7ff':'rgba(255,255,255,.7)')+'">'+ensoMini(x[0])+(t==='nino'?w+' El Niño':t==='nina'?w+' La Niña':'Neutral')+'</span>';}
function pastPanel(key,id){
  if(!key||!out)return; /* Dec 16 2026: past years show on banned beaches too */
  var box=document.createElement('div');box.className='fc ph';box.innerHTML='<p class="msg"><i class="sp"></i>Loading past years…</p>';
  var rig=out.querySelector('.rig');if(rig)out.insertBefore(box,rig);else out.appendChild(box);
  Promise.all([pastGet(id||pastSlug(key)),ensoGet()]).then(function(pe){var p=pe[0],EN=pe[1];if(!box.isConnected)return;var c=pastCalc(p,new Date());if(!c||!c.of){box.remove();return;}
    var nm=esc(key.replace(/,\s*[A-Z]{2}$/,'')),today=PAST_MON[+c.md.slice(0,2)-1]+' '+(+c.md.slice(3,5));
    var po=clStore('slmc_past_open')==='1',teaser=c.curAvg!=null?'This week usually <b style="color:'+fcCol(c.curAvg)+'">'+c.curAvg+'</b> · best '+pastWkLabel(c.best[0][0]):'';
    var h='<details class="phd"'+(po?' open':'')+'><summary><span class="pht">📅 Past years at '+nm+'</span><span class="phs2">'+teaser+'</span><span class="phx"><span class="phl"></span><i aria-hidden="true"><svg viewBox="0 0 12 12" width="15" height="15" style="display:block"><path d="M2.5 4.5l3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></i></span></summary><div class="phc">';
    if(c.nights.length){h+='<h4>'+today+' in past years</h4><div class="phr">'+c.nights.map(function(n){
        return '<div class="phy"><b>'+n.y+'</b><span class="phs" style="color:'+fcCol(n.sc)+'">'+n.sc+'</span>'
          +'<span>'+(n.mph==null?'wind n/a':(n.mph<2||!n.dir?'Calm':esc(n.dir)+' '+n.mph+' mph'))+'</span>'
          +'<span>'+(n.wv!=null?ftTxt(n.wv)+' ft':'surf n/a')+'</span>'
          +'<span>'+(n.wt!=null?n.wt+'°F':'')+'</span>'+(n.hi?'<span>⬆️ high tide</span>':'')+ensoTag(EN,n.y+'-'+c.md.slice(0,2))+'</div>';}).join('')+'</div>'+(EN&&EN.months?'<p class="fcx" style="margin-bottom:0">Circles show the Pacific that month: blue La Niña, orange El Niño. The farther the fin sits from the middle, the stronger it was. Source: NOAA Climate Prediction Center.</p><button type="button" class="slensoq" aria-haspopup="dialog" style="display:block;margin:0;padding:10px 0;min-height:44px;background:none;border:none;color:#6ee7ff;font:inherit;font-size:13.5px;font-weight:700;text-align:left;cursor:pointer">Why it matters ›</button>':'');}
    h+='<p class="phv">Planning a vacation? 🏖️✈️</p><h4 style="margin-top:4px">Best weeks of the year</h4><div class="phw">'+c.best.map(function(x){var g=c.gd[x[0]];return '<span>'+pastWkLabel(x[0])+'<b>'+x[1]+'</b><small>'+g.g+' of '+g.n+' yrs</small></span>';}).join('')+'</div><p class="fcx" style="margin:0 0 6px">Ranked by how many years the week was good (80+), then by average.</p>';
    var lo=Math.min.apply(null,c.avg.filter(function(v){return v!=null;})),hi=Math.max.apply(null,c.avg.filter(function(v){return v!=null;})),hp=function(v){return hi>lo?Math.round(15+85*(v-lo)/(hi-lo)):60;};
    h+='<div class="phb">'+c.avg.map(function(v,i){return '<i'+(i===c.cur?' class="now"':'')+' title="'+pastWkLabel(i)+': '+(v==null?'no data':v)+'" style="height:'+(v==null?2:hp(v))+'%;background:'+(v==null?'rgba(255,255,255,.15)':fcCol(v))+'"></i>';}).join('')+'</div>';
    h+='<div class="phm"><span>Jan</span><span>Apr</span><span>Jul</span><span>Oct</span><span>Dec</span></div><div class="pwk"></div>';
    if(c.curAvg!=null)h+='<p class="fcx">This week ('+pastWkLabel(c.cur)+') averages <b style="color:'+fcCol(c.curAvg)+'">'+c.curAvg+'</b> here, #'+c.rank+' of '+c.of+' weeks.</p>';
    h+='<p class="fcn">Each year’s week average shows under the year; ✓ = good (80+). Average Drop Score by week over '+c.years+' years ('+esc(p.from)+' to '+esc(p.to)+'), re-scored with today’s Drop Score math from archived wind, buoy and satellite readings. Past fronts and tides are counted; bait reports and water clarity didn’t exist yet. A guide to when this beach usually lines up, not a forecast.</p>';
    h+='</div></details>';box.innerHTML=h;var dt=box.querySelector('details');
    var bars=box.querySelector('.phb'),pw=box.querySelector('.pwk'),sel=-1;
    function dl(k){return PAST_MON[+k.slice(5,7)-1]+' '+(+k.slice(8,10));}
    function night(k){var r=p.days[k];return '<b>'+dl(k)+', '+k.slice(0,4)+'</b> · <span style="color:'+fcCol(r[0])+';font-weight:900">'+r[0]+'</span> · '+(r[1]==null?'wind n/a':(r[1]<2||!r[2]?'Calm':esc(r[2])+' '+r[1]+' mph'))+' · '+(r[3]!=null?ftTxt(r[3])+' ft surf':'surf n/a')+(r[4]!=null?' · '+r[4]+'°F water':'')+(r[5]?' · ⬆️ high tide in the window':'');}
    function showWk(w){if(w<0)w=51;if(w>51)w=0;sel=w;bars.querySelectorAll('i').forEach(function(b,i){b.classList.toggle('pick',i===w);});
      var ks=(c.W[w]||[]).slice().sort(),Y={},n=0,sw=0,nw=0,sv=0,nv=0,stt=0,nt=0,hi=0,th=0;
      ks.forEach(function(k){var r=p.days[k];(Y[k.slice(0,4)]=Y[k.slice(0,4)]||[]).push(k);n++;if(r[1]!=null){sw+=r[1];nw++;}if(r[3]!=null){sv+=r[3];nv++;}if(r[4]!=null){stt+=r[4];nt++;}if(c.tideFrom&&k>=c.tideFrom){th++;if(r[5])hi++;}});
      var q='<div class="pwh"><button type="button" data-d="-1" aria-label="Previous week">‹</button><span><b>'+pastWkLabel(w)+'</b>'+(c.avg[w]!=null?' · avg <b style="color:'+fcCol(c.avg[w])+'">'+c.avg[w]+'</b>':'')+(c.gd[w].n?' · good <b style="color:'+(c.gd[w].g>=c.gd[w].n-1?'#7ee787':c.gd[w].g*2>=c.gd[w].n?'#ffb020':'#ff6a6a')+'">'+c.gd[w].g+' of '+c.gd[w].n+'</b> yrs':'')+'</span><button type="button" data-d="1" aria-label="Next week">›</button></div>';
      if(n)q+='<p class="fcx" style="margin:4px 0 8px">Typical: '+(nw?Math.round(sw/nw)+' mph wind':'')+(nv?' · '+ftTxt(sv/nv)+' ft surf':'')+(nt?' · '+Math.round(stt/nt)+'°F water':'')+(th>=10?' · high tide in the window '+Math.round(100*hi/th)+'% of nights':'')+'</p>';
      if(c.gd[w].note)q+='<p class="fcx" style="margin:0 0 8px;color:#ffb020">'+c.gd[w].note+'</p>';
      var YA={};c.gd[w].ys.forEach(function(x){YA[x.y]=x;});
      q+=Object.keys(Y).sort().reverse().map(function(y){var ya=YA[+y];return '<div class="pwr"><b title="'+(ya?'week avg '+ya.a:'')+'">'+y+(ya?'<i style="font-style:normal;display:block;font-size:10px;color:'+(ya.ok?'#7ee787':'#ff6a6a')+'">'+(ya.ok?'✓ ':'')+ya.a+'</i>':'')+'</b>'+Y[y].map(function(k){var v=p.days[k][0];return '<button type="button" data-k="'+k+'" style="color:'+fcCol(v)+'"><small>'+dl(k)+'</small>'+v+'</button>';}).join('')+'</div>';}).join('')||'<p class="fcn">No nights on record for this week.</p>';
      pw.innerHTML=q+'<div class="pwn">Tap a score for that night’s conditions.</div>';}
    bars.addEventListener('click',function(e){var r=bars.getBoundingClientRect();showWk(Math.max(0,Math.min(51,Math.floor((e.clientX-r.left)/r.width*52))));if(window.gtag)gtag('event','past_week_tap',{beach:key});});
    pw.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.getAttribute('data-d'))showWk(sel+(+b.getAttribute('data-d')));else if(b.getAttribute('data-k')){pw.querySelectorAll('.pwr button').forEach(function(x){x.classList.toggle('on',x===b);});pw.querySelector('.pwn').innerHTML=night(b.getAttribute('data-k'));}});
    showWk(c.cur);
    dt.addEventListener('toggle',function(){clStore('slmc_past_open',dt.open?'1':'0');if(dt.open&&window.gtag)gtag('event','past_years_open',{beach:key});});
    if(window.gtag)gtag('event','past_years_view',{beach:key,open:po?1:0});});}
/* Local shark-fishing bans (localBan in shark-data.json). A beach picked from the list matches exactly; a GPS or map spot uses the nearest listed beach within 8 km. */
/* a local ban with banMonths (1-12, e.g. [5,6,7,8,9]) only applies in those months, Eastern time */
function banOn(b){if(!b||!b.localBan)return false;var m=b.banMonths;if(!m||!m.length)return true;var mo=+new Intl.DateTimeFormat('en-US',{month:'numeric',timeZone:'America/New_York'}).format(new Date());return m.indexOf(mo)>=0;}
var BAN_NOW=null,SEAS_NOW=null;function banNear(lat,lon,label){SEAS_NOW=null;var b=null;if(label)FC_BEACH.forEach(function(x){if(x.name+', '+x.state===label)b=x;});
  if(!b){var bd=1e9,nb=null;FC_BEACH.forEach(function(x){var d=km(lat,lon,x.lat,x.lon);if(d<bd){bd=d;nb=x;}});if(nb&&bd<=8)b=nb;else return null;}
  if(!b||!b.localBan)return null;var r={name:b.name,rule:b.localBan,exact:!!label,partial:!!b.partialBan};if(!banOn(b)){SEAS_NOW=r;return null;}return r;}
function bbRank(bb,bm){if(!bb||!bm)return null;var BANF=function(x){return /shark fishing banned/i.test(x.flag||'');};if(BANF(bm)||bm.redtide)return {out:BANF(bm)?bm.flag.replace(/\s*\(.*\)\s*$/,''):'red tide reported '+bm.redtide.mi+' mi away'};var rv=function(x){return x.raw!=null?x.raw:x.score;};
  var ok=(bb.beaches||[]).filter(function(x){return !BANF(x)&&!x.redtide&&rv(x)!=null;}).sort(function(a,b){return rv(b)-rv(a);}),i=ok.indexOf(bm);return i<0?null:{n:i+1,of:ok.length};}
function bbMatch(lat,lon,label,bb){var near=null;if(label)FC_BEACH.forEach(function(x){if(x.name+', '+x.state===label)near=x;});if(!near)near=fcNearBeach(lat,lon);
  var m=null;if(bb&&near){var nm=near.name+', '+near.state;(bb.beaches||[]).forEach(function(x){if(x.name===nm)m=x;});}return {near:near,match:m};}
/* ===== Rules: when this state's rules were last checked, plus "Rule wrong or changed?" reports (type "rule" in the report Sheet) ===== */
var FC_STATES=[],RULE_V=[['outdated','Rule is out of date'],['new_rule','There’s a new rule'],['drone','Drone rule is wrong'],['other','Something else']];
function ruleDate(ab){var s=null;FC_STATES.forEach(function(x){if(x.ab===ab)s=x;});if(!s||!s.lastVerified)return null;var d=new Date(s.lastVerified+'T12:00:00');return {name:s.name,d:isNaN(d)?s.lastVerified:d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})};}
/* Dec 4 2026: posted-law check per beach (shark-data.json localRules / rulesStatus / rulesChecked) */
function localRulesLine(nb,exact){if(!nb||!nb.rulesStatus)return '';var mo=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(nb.rulesChecked||''),dt=m?mo[+m[2]-1]+' '+(+m[3])+', '+m[1]:'';
  var who=exact?'':'Near '+esc(nb.name)+': ';
  if(nb.rulesStatus==='none'&&!nb.localRules)return '<div style="margin-top:6px">📜 '+who+'No local shark-fishing or drone rule found in posted code'+(dt?' (checked '+dt+')':'')+'. State rules still apply.</div>';
  return '<div style="margin-top:6px">📜 <b style="color:#fff">'+who+(nb.rulesStatus==='unverified'?'Local rules not verified':'Local rules')+':</b> '+esc(nb.localRules||'')+(dt?' <span style="opacity:.6">(checked '+dt+')</span>':'')+'</div>';}
/* Dec 14 2026 (David): one tap to speak up. Each state's saltwater agency (official public phone/email from the agency's own site) plus a find-your-lawmakers lookup.
   Shown under the beach rules line. */
var SPEAK={"ME":["Maine Dept. of Marine Resources","2076246550",""],"NH":["NH Fish & Game Marine Division","6038681095",""],"MA":["Mass. Division of Marine Fisheries","6176261520","marine.fish@mass.gov"],"RI":["RI DEM Marine Fisheries","4014231920","DEM.MarineFisheries@dem.ri.gov"],"CT":["CT DEEP Marine Fisheries","8604346043","deep.marine.fisheries@ct.gov"],"NY":["NY DEC Marine Resources","6314440430","fw.marine@dec.ny.gov"],"NJ":["NJ Fish & Wildlife Marine Fisheries","6097482020",""],"DE":["DNREC Fisheries Section","3027399914",""],"MD":["Maryland DNR Fishing & Boating","4102608300","customerservice.dnr@maryland.gov"],"VA":["Virginia Marine Resources Commission","7572472200",""],"NC":["NC Division of Marine Fisheries","2525155500",""],"SC":["SCDNR Marine Resources","8439539300",""],"GA":["Georgia DNR Coastal Resources","9122647218",""],"FL":["FWC Marine Fisheries","8504870554","Marine@MyFWC.com"],"AL":["Alabama Marine Resources Division","2518612882","Marine.Resources@dcnr.alabama.gov"],"MS":["Mississippi Dept. of Marine Resources","2283745000","info@dmr.ms.gov"],"LA":["Louisiana Wildlife & Fisheries","2257652800",""],"TX":["Texas Parks & Wildlife","5123894800",""]};
function speakRow(ab,bn){var c=SPEAK[ab];if(!c)return '';var sn='';(FC_STATES||[]).forEach(function(x){if(x.ab===ab)sn=x.name;});sn=sn||ab;
  var t=c[1],bs='display:inline-block;margin:6px 6px 0 0;padding:7px 11px;border-radius:999px;background:rgba(110,231,255,.14);border:1px solid rgba(110,231,255,.45);color:#fff;font-weight:800;text-decoration:none;font-size:12.5px';
  var body='To '+c[0]+',\n\nI fish '+(bn||sn)+' and I am writing about shore-based shark fishing in '+sn+'.\n\n[Your message, in your own words]\n\nName:\nCity, State:\n';
  return '<div class="slspk" style="margin-top:8px">📣 <b style="color:#fff">Speak up for shark fishing in '+esc(sn)+':</b><br>'
    +'<a href="tel:+1'+t+'" data-sp="call" style="'+bs+'">📞 Call '+esc(c[0])+'</a>'
    +(c[2]?'<a href="mailto:'+c[2]+'?subject='+encodeURIComponent('Shark fishing in '+sn)+'&body='+encodeURIComponent(body)+'" data-sp="email" style="'+bs+'">✉️ Email them</a>':'')
    +'<a href="https://openstates.org/find_your_legislator/" target="_blank" rel="noopener" data-sp="legis" style="'+bs+'">🏛️ Find your state lawmakers ↗</a></div>';}
function ruleRow(ab,nb,exact){var r=ruleDate(ab);if(!r&&!REPORT_URL&&!(nb&&nb.rulesStatus)&&!SPEAK[ab])return '';
  return '<div id="slmc-rule" style="margin:0 0 10px;padding:7px 12px;border-radius:10px;background:rgba(255,255,255,.05);font-size:13px">'
    +'<div>⚖️ '+(r?'<a href="#slm-panel" class="rll" style="color:#fff;font-weight:800;text-decoration:underline">'+esc(r.name)+' rules</a> checked <b>'+esc(r.d)+'</b>':'Local rules')+(REPORT_URL?' · <a href="#" class="rlo" style="color:#6ee7ff;font-weight:800">Wrong? Tell us</a>':'')+'</div>'+localRulesLine(nb,exact)
    /* Florida: shore-based shark fishing needs FWC's free Shark-Smart course + Shore-based Shark Fishing permit, renewed every year */
    +(ab==='FL'?'<div style="margin-top:6px">🦈 Sharking from shore in Florida? You need FWC’s free <a href="https://myfwc.com/sharkcourse" target="_blank" rel="noopener" onclick="try{window.gtag&&gtag(\'event\',\'fl_shark_course_click\')}catch(e){}" style="color:#6ee7ff;font-weight:800;text-decoration:underline">Shark-Smart course and shore-based shark permit</a>, renewed every year.</div>':'')
    +speakRow(ab,nb&&exact?nb.name+', '+ab:'')
    +(REPORT_URL?'<div class="rlf" style="display:none;margin-top:8px"><div class="clb rlb" style="flex-wrap:wrap">'+RULE_V.map(function(v){return '<button type="button" data-v="'+v[0]+'">'+v[1]+'</button>';}).join('')+'</div>'
      +'<textarea class="rlt" maxlength="300" rows="2" placeholder="What changed? A link to the new rule helps (optional)" style="width:100%;box-sizing:border-box;margin-top:8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;padding:8px;font:inherit"></textarea>'
      +'<button type="button" class="rls" disabled style="margin-top:6px;padding:8px 14px;border-radius:8px;border:0;background:#ff3b1f;color:#fff;font-weight:800">Send</button>'
      +'<div class="small rlm" style="margin-top:6px;color:#6ee7ff"></div><div class="small" style="margin-top:4px;opacity:.65">&#128274; Sent under the beach name only. Never your location or your name.</div></div>':'')+'</div>';}
function ruleWire(beachKey,ab){var el=out&&out.querySelector('#slmc-rule');if(!el)return;
  el.querySelectorAll('a[data-sp]').forEach(function(k){k.addEventListener('click',function(){try{window.gtag&&gtag('event','speak_up_'+k.getAttribute('data-sp'),{beach_state:ab||'',beach:beachKey||'unlisted'});}catch(x){}});});
  /* "<State> rules" opens that state on the laws map panel and scrolls to it */
  var ll=el.querySelector('.rll');if(ll)ll.addEventListener('click',function(e){var p=$('slm-panel')||$('slm');if(!p)return;e.preventDefault();
    try{if(ab&&window.slmSelectState)window.slmSelectState(ab);}catch(x){}window.scrollTo({top:p.getBoundingClientRect().top+window.pageYOffset-150,behavior:'smooth'});/* clears the sticky toolbar */if(window.gtag)gtag('event','rules_link_click',{beach_state:ab||''});});
  if(!REPORT_URL)return;var pick='',f=el.querySelector('.rlf'),send=el.querySelector('.rls');
  el.querySelector('.rlo').addEventListener('click',function(e){e.preventDefault();f.style.display=f.style.display==='none'?'':'none';if(window.gtag)gtag('event','rule_report_open',{beach:beachKey||'unlisted'});});
  el.querySelectorAll('.rlb button').forEach(function(b){b.addEventListener('click',function(){pick=b.getAttribute('data-v');el.querySelectorAll('.rlb button').forEach(function(x){x.style.outline=x===b?'2px solid #6ee7ff':'';});send.disabled=false;});});
  send.addEventListener('click',function(){if(!pick)return;send.disabled=true;var m=el.querySelector('.rlm');
    var p={type:'rule',beach:beachKey||'unlisted',value:pick,device:clDevice(),tester:clStore('sl_tester')||'',app:SL_APP,extra:{comment:String(el.querySelector('.rlt').value||'').slice(0,300),state:ab||'',app:SL_APP}};
    fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(p)}).then(function(r){return r.json();})
      .then(function(j){m.textContent=j.queued?'Saved on your phone. It’ll post on its own when you have signal.':j.ok?'Thanks! We check every rule report and fix the app when it’s confirmed.':(j.error==='already reported'?'You already sent a report for this beach today. Thanks!':'Couldn’t send that. Try again later.');if(!j.ok&&j.error!=='already reported')send.disabled=false;})
      .catch(function(){m.textContent='Couldn’t send that. Try again later.';send.disabled=false;});
    if(window.gtag)gtag('event','rule_report',{beach:beachKey||'unlisted',reason:pick,beach_state:ab||''});});}
/* ===== Water clarity: outlook from the scoring job; angler reports override it (see REPORT_URL) ===== */
var SL_APP=!!window.SL_APP;/* set site-wide in the head code */
var REPORT_URL='https://script.google.com/macros/s/AKfycbzO-9-krA8DIvmFRk1N-uIw6rYV1O75beHxxIi9IRthrOnoGBBSci6MONJU9apbPecACA/exec';/* paste the Apps Script /exec URL here to turn on the report buttons */
var CL={clean:['Clean','#7ee787'],stained:['Stained','#ffb020'],dirty:['Dirty','#ff6a6a']},CL_REP=null;
function clStore(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}}
function clDevice(){var d=clStore('sl_device');if(!d){d=Math.random().toString(36).slice(2)+Date.now().toString(36);clStore('sl_device',d);}return d;}
(function(){var m=location.search.match(/[?&]tester=([^&]+)/);if(m)clStore('sl_tester',decodeURIComponent(m[1]));})();
function clReports(){if(!REPORT_URL)return Promise.resolve(null);if(!CL_REP)CL_REP=getJSON(REPORT_URL+'?type=clarity').catch(function(){return null;});return CL_REP;}
function clAgo(t){var m=Math.round((Date.now()-t)/6e4);return m<60?m+' min ago':Math.round(m/60)+' hr ago';}
function clDecide(o,r){if(!r||!r.counts)return null;var W=r.w||r.counts,top=null,wn=0;for(var k in W)if(W[k]>wn){top=k;wn=W[k];}var n=r.counts[top]||0;if(r.trusted){top=r.trusted;n=Math.max(r.counts[top]||0,1);wn=Math.max(W[top]||0,1);}if(!CL[top])return null;
  if(o&&top===o.rating)return {rating:top,line:'Confirmed by '+n+(n>1?' anglers':' angler')+' · '+clAgo(r.latest),strong:true};
  /* v15: reports are weighted by where the phone was (on the beach 1, nearby .85, location off .75, far away .25); 1.5 = two solid reports */
  if(r.trusted||wn>=1.5)return {rating:top,line:'Reported by '+(r.trusted?'a SharkLeash tester':n+' anglers')+' · '+clAgo(r.latest)+(o?' · outlook said '+CL[o.rating][0]:''),strong:true};
  return {rating:o?o.rating:top,line:(n>1?n+' anglers say ':'1 angler says ')+CL[top][0]+' ('+clAgo(r.latest)+')',strong:false};}
/* ===== Dec 7 2026: grass / weed reports (type "grass" in the report Sheet, Apps Script v17). None / Some / Heavy, shown on the
   clarity tile for 8 hours, weighted by where the phone was (same as clarity). Display only: not in the Drop Score. ===== */
var GR={none:['No grass','#7ee787'],some:['Some grass','#ffb020'],heavy:['Heavy grass','#ff6a6a']},GR_REP=null;
function grReports(){if(!REPORT_URL)return Promise.resolve(null);if(!GR_REP)GR_REP=getJSON(REPORT_URL+'?type=grass').catch(function(){return null;});return GR_REP;}
function grDecide(r){if(!r||!r.counts)return null;var W=r.w||r.counts,top=null,wn=0;for(var k in W)if(W[k]>wn){top=k;wn=W[k];}if(r.trusted){top=r.trusted;wn=Math.max(W[top]||0,1);}if(!GR[top])return null;
  var n=r.counts[top]||0,tot=0;for(var k2 in r.counts)tot+=r.counts[k2];
  return {v:top,strong:!!r.trusted||wn>=1.5,line:GR[top][0]+' · '+(r.trusted?'a SharkLeash tester':n+(n>1?' anglers':' angler'))+(tot>n?' ('+tot+' reports)':'')+' · '+clAgo(r.latest)};}
function grWire(el,beachKey){if(!el||!beachKey)return;var row=el.querySelector('.grr');
  grReports().then(function(j){var d=grDecide(j&&j.beaches?j.beaches[beachKey]:null);if(!d||!row||!el.isConnected)return;
    row.innerHTML='🌿 <b style="color:'+GR[d.v][1]+'">'+esc(d.line.split(' · ')[0])+'</b> · '+esc(d.line.split(' · ').slice(1).join(' · '))+(d.strong?'':' <span style="opacity:.6">· unconfirmed</span>');row.style.display='';
    if(window.SLMC_LAST&&window.SLMC_LAST.beach===beachKey)window.SLMC_LAST.grass=d.strong?d.v:null;});
  el.querySelectorAll('.clb[data-k="gr"] button').forEach(function(btn){btn.addEventListener('click',function(){
    el.querySelectorAll('.clb[data-k="gr"] button').forEach(function(x){x.disabled=true;});var msg=el.querySelector('.grt');
    var p={type:'grass',beach:beachKey,value:btn.getAttribute('data-v'),device:clDevice(),tester:clStore('sl_tester')||'',app:SL_APP,extra:{app:SL_APP}};
    fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(p)}).then(function(r){return r.json();})
      .then(function(j){msg.textContent=j.queued?'Saved on your phone. It’ll post on its own when you have signal.':j.ok?'Thanks! Anglers checking '+beachKey.replace(/,\s*[A-Z]{2}$/,'')+' will see it for the next 8 hours.':(j.error==='already reported'?(SL_APP?'You already reported grass here in the last hour.':'You already reported grass here recently.'):'Couldn’t log that. Try again later.');GR_REP=null;})
      .catch(function(){msg.textContent='Couldn’t log that. Try again later.';});
    if(window.gtag)gtag('event','grass_report',{beach:beachKey,reported:p.value});});});}
/* ===== v15: on the beach or not? Every clarity, bait, rule and stamp report gets a "where" tag: on_site (within 1 mile of
   the beach it's about), nearby (10 miles), far, or unknown. Only the tag is sent, never the location. It uses the fix from
   "Use my location", or a fresh one ONLY if this phone already allowed location for the site: it never pops a permission ask. */
var SL_FIX=null;function slFixSet(p){try{SL_FIX={lat:p.coords.latitude,lon:p.coords.longitude,t:Date.now()};}catch(e){}}
function slFix(){if(SL_FIX&&Date.now()-SL_FIX.t<2*3600e3)return Promise.resolve(SL_FIX);
  if(!navigator.geolocation||!navigator.permissions||!navigator.permissions.query)return Promise.resolve(null);
  return navigator.permissions.query({name:'geolocation'}).then(function(st){if(!st||st.state!=='granted')return null;
    return new Promise(function(ok){navigator.geolocation.getCurrentPosition(function(p){slFixSet(p);ok(SL_FIX);},function(){ok(null);},{enableHighAccuracy:false,timeout:3000,maximumAge:600000});});}).catch(function(){return null;});}
function slWhere(beach){var b=null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===beach)b=x;});if(!b||b.lat==null)return Promise.resolve('unknown');
  var t=new Promise(function(ok){setTimeout(function(){ok(null);},3500);});
  return Promise.race([slFix(),t]).then(function(f){if(!f)return 'unknown';var d=km(f.lat,f.lon,+b.lat,+b.lon);return d<=1.7?'on_site':d<=16.1?'nearby':'far';}).catch(function(){return 'unknown';});}
(function(){var of=window.fetch;if(!of||window.__slWhereHook)return;window.__slWhereHook=1;
  window.fetch=function(u,o){var self=this,args=arguments;try{if(typeof u==='string'&&u.indexOf('script.google.com/macros/s/')>=0&&o&&o.method==='POST'&&typeof o.body==='string'){
    var b=JSON.parse(o.body);if(b&&/^(clarity|bait|grass|rule|stamp|session)$/.test(b.type)&&!b.where&&b.beach){
      /* a trip report sent while the page is closing (keepalive) must go right now: waiting for a location fix would lose it */
      if(b.type==='session'&&o.keepalive)return of.apply(self,args);
      return slWhere(b.beach).then(function(w){
        /* Dec 28 2026: trip reports were left off this list, so every one said "unknown". They are often sent from home that night or the next day,
           so being far away says nothing about the trip: only on_site and nearby count for them, never far. */
        if(b.type==='session'&&w==='far')w='unknown';b.where=w;var o2={};for(var k in o)o2[k]=o[k];o2.body=JSON.stringify(b);
        try{if(window.gtag)gtag('event','report_where',{report_type:b.type,where:w});}catch(x){}return of.call(self,u,o2);});}}}catch(e){}
    return of.apply(self,args);};})();
/* ===== Book a local guide: charter cards from charters.json on the beaches each charter fishes. Hidden unless the charter is
   live:true, or this phone is in preview (?charters=1 once; ?charters=0 to stop). Never shown on a beach with a localBan. ===== */
(function(){var q=location.search,PV=false,GQ=((/[?&]guide=([a-z0-9_-]{2,40})(&|$)/i.exec(q)||[])[1]||'').toLowerCase(),GDONE=false;try{if(/[?&]charters=1(&|$)/.test(q))localStorage.setItem('sl_charters','1');if(/[?&]charters=0(&|$)/.test(q))localStorage.removeItem('sl_charters');PV=localStorage.getItem('sl_charters')==='1';}catch(e){}
  var CH=null;function load(){if(!CH)CH=fetch('https://sharkleashdevelopment.github.io/sharkleash-data/charters.json?t='+Math.floor(Date.now()/3e5)).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});return CH;}
  function E(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function show(){var L=window.SLMC_LAST,old=document.getElementById('slch');if(old)old.remove();if(!L||!L.beach)return;
    var b=null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===L.beach)b=x;});if(!b||b.localBan)return;
    var bid=b.id||(b.name+'-'+b.state).toLowerCase().replace(/[^a-z0-9]+/g,'-'),beach=L.beach;
    load().then(function(J){if(!J||!J.charters||!window.SLMC_LAST||window.SLMC_LAST.beach!==beach||document.getElementById('slch'))return;
      var list=J.charters.filter(function(c){return (c.live||PV)&&(c.beaches||[]).indexOf(bid)>=0&&(/^https:\/\//.test(c.url||'')||/^https:\/\//.test(c.dm||'')||String(c.phone||'').replace(/[^0-9]/g,'').length===10);});list.sort(function(a,b){var pa=+a.pin>0?+a.pin:1e9,pb=+b.pin>0?+b.pin:1e9;return pa-pb||String(a.name).localeCompare(String(b.name));});if(!list.length)return;
      /* Dec 23 2026 (David): guide links. ?b=<beach>&guide=<id> puts that guide's card first, highlights it and scrolls to it once. Everyone else sees the page unchanged. */
      var GH=null;if(GQ&&!GDONE){list.forEach(function(c,i){if(String(c.id).toLowerCase()===GQ)GH=i;});if(GH!==null)list.unshift(list.splice(GH,1)[0]);}
      var d=document.createElement('div');d.id='slch';d.style.cssText='margin:12px 0 0;padding:10px 12px;border-radius:12px;background:rgba(110,231,255,.07);border:1px solid rgba(110,231,255,.3);font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.9)';
      d.innerHTML='<div style="position:relative;height:120px;max-width:560px;border-radius:10px;overflow:hidden;margin:0 0 8px;background:#000 url(https://sharkleashdevelopment.github.io/sharkleash-data/tiger-banner.jpg) 60% 80%/cover"><div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.75),rgba(0,0,0,.1) 70%)"></div><div style="position:absolute;left:14px;bottom:10px;font-weight:900;font-size:28px;letter-spacing:-.01em;color:#fff;text-shadow:0 2px 6px #000">Book the Bite</div></div><div style="font-weight:900;color:#6ee7ff;margin-bottom:6px">&#127907; Book a local guide'+(PV&&!list.every(function(c){return c.live;})?' <span style="color:#ffb020;font-weight:800">(preview, hidden from everyone else)</span>':'')+'</div>'
        +list.map(function(c){var hasU=/^https:\/\//.test(c.url||''),u=hasU?c.url+(c.url.indexOf('?')<0?'?':'&')+'utm_source=sharkleash&utm_medium=app&utm_campaign=guide_card':'';
          var img=/^https:\/\//.test(c.photo||'')?'<img src="'+E(c.photo)+'" alt="'+E(c.name)+' catch" loading="lazy" style="display:block;width:100%;max-width:280px;aspect-ratio:5/4;object-fit:cover;border-radius:10px;margin:2px 0 6px">':'',
            ph=img&&hasU?'<a href="'+E(u)+'" target="_blank" rel="noopener" data-c="'+E(c.id)+'">'+img+'</a>':img;
          var tel=String(c.phone||'').replace(/[^0-9]/g,''),pn=tel.length===10?' <a href="tel:+1'+tel+'" data-call="'+E(c.id)+'" style="color:#6ee7ff;font-weight:800;white-space:nowrap">&#128222; '+tel.slice(0,3)+'-'+tel.slice(3,6)+'-'+tel.slice(6)+'</a>':'';
          return '<div data-g="'+E(c.id)+'" style="margin:4px 0">'+ph+(hasU?'<a href="'+E(u)+'" target="_blank" rel="noopener" data-c="'+E(c.id)+'" style="color:#fff;font-weight:900;text-decoration:underline">'+E(c.name)+'</a>':'<span style="color:#fff;font-weight:900">'+E(c.name)+'</span>')+pn+(c.blurb?'<div style="color:rgba(255,255,255,.72);font-size:12.5px">'+E(c.blurb)+'</div>':'')+'</div>';}).join('');
      d.__guides=list;d.addEventListener('click',function(e){var k=e.target.closest&&e.target.closest('a[data-call]');if(k&&window.gtag)try{gtag('event','charter_call',{charter:k.getAttribute('data-call'),beach:beach});}catch(x){}
        var a=e.target.closest&&e.target.closest('a[data-c]');if(a&&window.gtag)try{gtag('event','charter_click',{charter:a.getAttribute('data-c'),beach:beach});}catch(x){}});
      var at=document.getElementById('slmc-rule'),out=document.getElementById('slmc-out');
      if(at&&at.parentNode)at.parentNode.insertBefore(d,at.nextSibling);else if(out)out.appendChild(d);else return;
      if(GH!==null){GDONE=true;var gc=d.querySelector('[data-g="'+list[0].id+'"]');if(gc){gc.style.cssText+=';padding:8px;border-radius:10px;border:2px solid #ffd54a;box-shadow:0 0 14px rgba(255,213,74,.45);background:rgba(255,213,74,.06)';setTimeout(function(){try{d.scrollIntoView({behavior:'smooth',block:'start'});}catch(x){}},400);}if(window.gtag)try{gtag('event','guide_link_open',{charter:list[0].id,beach:beach});}catch(x){}}
      if(window.gtag)try{gtag('event','charter_card_shown',{beach:beach,count:list.length,preview:PV});
        /* one charter_impression per guide on screen, so reports can show views per guide (custom dimension "charter") */
        list.forEach(function(c){gtag('event','charter_impression',{charter:c.id,beach:beach,preview:PV});});}catch(x){}});}
  window.addEventListener('slmc:conditions',function(){setTimeout(show,500);});})();
/* ===== Book the Bite: "Get listed free" for guides (Dec 22, 2026, David). One quiet line at the bottom of the guide card
   (or by itself on beaches with no guide yet). Tapping it opens a short form; it posts to the Reports script (type guide_signup),
   David gets an email with a one-tap Approve, and an hourly GitHub Action (guides-sync.yml) adds approved guides to charters.json.
   Nothing is public until David approves. ?getlisted=1 opens the form (links from DMs and the beach pages).
   GL_LIVE=true (Dec 22 2026, David's yes after his end-to-end test): everyone sees it. ===== */
(function(){var GL_LIVE=true,PVW=false,q=location.search;
  try{if(/[?&]getlisted=preview(&|$)/.test(q))localStorage.setItem('sl_glpv','1');if(/[?&]getlisted=off(&|$)/.test(q))localStorage.removeItem('sl_glpv');PVW=localStorage.getItem('sl_glpv')==='1';}catch(e){}
  if(!GL_LIVE&&!PVW)return;
  var OPEN=/[?&]getlisted=(1|preview)(&|$)/.test(q);
  function E(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  /* widest distance in miles between any two picked beaches (rule: a guide's beaches must sit within 200 miles of each other) */
  function glSpan(ids){var pts=(FC_BEACH||[]).filter(function(x){return ids.indexOf(bidOf(x))>=0;}),m=0;
    pts.forEach(function(p){pts.forEach(function(r){var d=km(p.lat,p.lon,r.lat,r.lon)*0.621;if(d>m)m=d;});});return m;}
  var GL_ST={ME:'Maine',NH:'New Hampshire',MA:'Massachusetts',RI:'Rhode Island',CT:'Connecticut',NY:'New York',NJ:'New Jersey',DE:'Delaware',MD:'Maryland',VA:'Virginia',NC:'North Carolina',SC:'South Carolina',GA:'Georgia',FL:'Florida',AL:'Alabama',MS:'Mississippi',LA:'Louisiana',TX:'Texas'};
  function bidOf(b){return b.id||(b.name+'-'+b.state).toLowerCase().replace(/[^a-z0-9]+/g,'-');}
  function cur(){var L=window.SLMC_LAST,b=null;if(!L||!L.beach)return null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===L.beach)b=x;});return b&&!b.localBan?b:null;}
  var LN='color:#6ee7ff;font-weight:800;font-size:12.5px;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;font-family:inherit';
  function line(){return '<div class="slgl" style="margin:8px 0 0;font-size:12.5px;color:rgba(255,255,255,.6)">&#127907; Guide on this beach? <button type="button" class="slgl-go" style="'+LN+'">Get listed free &rarr;</button><div class="slgl-f"></div></div>';}
  function place(last){var b=cur();if(!b)return;var card=document.getElementById('slch'),solo=document.getElementById('slgl');
    if(card){if(solo)solo.remove();if(!card.querySelector('.slgl'))card.insertAdjacentHTML('beforeend',line());}
    else if(!solo){var d=document.createElement('div');d.id='slgl';d.innerHTML=line();var at=document.getElementById('slmc-rule'),out=document.getElementById('slmc-out');
      if(at&&at.parentNode)at.parentNode.insertBefore(d,at.nextSibling);else if(out)out.appendChild(d);else return;}
    if(OPEN&&(document.getElementById('slch')||last)){OPEN=false;var g=document.querySelector('.slgl-go');if(g){form(g.parentNode.querySelector('.slgl-f'));setTimeout(function(){g.scrollIntoView({behavior:'smooth',block:'center'});},300);}}}
  var IN='width:100%;box-sizing:border-box;font-size:16px;line-height:1.3;font-family:inherit;padding:8px 10px;margin:2px 0 8px;border-radius:8px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#fff';
  function form(box){if(!box)return;if(box.innerHTML){box.innerHTML='';return;}var b=cur();if(!b)return;
    var near=(FC_BEACH||[]).filter(function(x){return !x.localBan;}).map(function(x){return [km(b.lat,b.lon,x.lat,x.lon),x];}).sort(function(p,r){return p[0]-r[0];}).slice(0,14);
    box.innerHTML='<div style="margin:8px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(110,231,255,.25);color:rgba(255,255,255,.9);font-size:13.5px">'
      +'<div style="font-weight:900;color:#fff;margin-bottom:4px">Get your guide service on Book the Bite</div>'
      +'<div style="font-size:12.5px;color:rgba(255,255,255,.7);margin-bottom:8px">Free through May 2027. Anglers on your beaches see your card and can text, DM or visit you with their night and its Drop Score already filled in. Every listing is checked before it goes live.</div>'
      +'<label>Your name<input class="gl-n" maxlength="60" style="'+IN+'"></label>'
      +'<label>Business name (shown on your card)<input class="gl-b" maxlength="80" style="'+IN+'"></label>'
      +'<div style="margin:2px 0 4px">Beaches you guide on</div><input class="gl-s" placeholder="&#128269; Add any beach: type a beach or state name" autocomplete="off" style="'+IN+'"><div class="gl-sr"></div><div class="gl-list" style="max-height:170px;overflow:auto;margin:0 0 8px;padding:4px 6px;border:1px solid rgba(255,255,255,.15);border-radius:8px">'
      +near.map(function(p){var x=p[1];return '<label style="display:block;padding:3px 0"><input type="checkbox" class="gl-x" value="'+E(bidOf(x))+'"'+(x===b?' checked':'')+'> '+E(x.name)+', '+E(x.state)+'</label>';}).join('')+'</div>'
      +'<div style="margin:2px 0 4px">How anglers reach you (one is enough)</div>'
      +'<input class="gl-p" type="tel" inputmode="tel" placeholder="Phone for texts (10 digits)" maxlength="20" style="'+IN+'">'
      +'<input class="gl-i" placeholder="Instagram @handle (for DMs)" maxlength="40" autocapitalize="off" style="'+IN+'">'
      +'<input class="gl-u" type="url" placeholder="Website (https://...)" maxlength="200" autocapitalize="off" style="'+IN+'">'
      +'<label>One line about your trips<input class="gl-l" maxlength="160" placeholder="e.g. Land-based shark trips from Melbourne to Sebastian. Gear included." style="'+IN+'"></label>'
      +'<label>Catch photo link (optional, https)<input class="gl-ph" type="url" maxlength="200" autocapitalize="off" style="'+IN+'"></label>'
      +'<label>Email (never shown; your guide code is sent here when you\'re approved)<input class="gl-e" type="email" maxlength="120" autocapitalize="off" style="'+IN+'"></label>'
      +'<input class="gl-hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">'
      +'<label style="display:block;margin:2px 0 10px"><input type="checkbox" class="gl-ok"> I run land-based shark trips on these beaches.</label>'
      +'<div style="font-size:11.5px;color:rgba(255,255,255,.55);margin:0 0 10px">Listings are completely free through May 2027. After that, listings may move to a small monthly fee. We\u2019ll tell you before anything changes, and you can leave anytime with no charge.</div>'+'<button type="button" class="gl-send" style="font:inherit;font-weight:900;padding:9px 16px;border-radius:10px;border:0;color:#fff;cursor:pointer;background:linear-gradient(135deg,#ff2b2b,#ff6a00)">Send for review</button>'
      +'<div class="gl-m" style="margin-top:8px;font-weight:700"></div></div>';
    /* search any beach in any state; picking one adds it to the checked list */
    var sIn=box.querySelector('.gl-s'),sR=box.querySelector('.gl-sr'),lst=box.querySelector('.gl-list');
    sIn.oninput=function(){var t=sIn.value.trim().toLowerCase();if(t.length<2){sR.innerHTML='';return;}
      var have={};[].forEach.call(lst.querySelectorAll('.gl-x'),function(c){have[c.value]=1;});
      var hits=(FC_BEACH||[]).filter(function(x){return !x.localBan&&!have[bidOf(x)]&&(x.name+' '+x.state+' '+(GL_ST[x.state]||'')).toLowerCase().indexOf(t)>=0;}).slice(0,12);
      sR.innerHTML=hits.length?hits.map(function(x){return '<button type="button" class="gl-add" data-id="'+E(bidOf(x))+'" data-n="'+E(x.name+', '+x.state)+'" style="display:block;width:100%;text-align:left;font:inherit;font-size:14px;padding:6px 8px;margin:0 0 4px;border-radius:8px;border:1px solid rgba(110,231,255,.3);background:rgba(110,231,255,.08);color:#fff;cursor:pointer">+ '+E(x.name)+', '+E(x.state)+'</button>';}).join(''):'<div style="font-size:12.5px;color:rgba(255,255,255,.6);margin:-4px 0 8px">No match. Try part of the name.</div>';};
    sR.onclick=function(e){var a=e.target.closest&&e.target.closest('.gl-add');if(!a)return;
      lst.insertAdjacentHTML('afterbegin','<label style="display:block;padding:3px 0"><input type="checkbox" class="gl-x" value="'+E(a.getAttribute('data-id'))+'" checked> '+E(a.getAttribute('data-n'))+'</label>');
      lst.scrollTop=0;sIn.value='';sR.innerHTML='';};
    try{if(window.gtag)gtag('event','guide_signup_open',{beach:b.name+', '+b.state});}catch(x){}
    box.querySelector('.gl-send').onclick=function(){var s=this,m=box.querySelector('.gl-m'),v=function(c){return (box.querySelector(c).value||'').trim();};
      var g={name:v('.gl-n'),business:v('.gl-b'),beaches:[].filter.call(box.querySelectorAll('.gl-x'),function(c){return c.checked;}).map(function(c){return c.value;}),
        phone:v('.gl-p'),ig:v('.gl-i'),url:v('.gl-u'),blurb:v('.gl-l'),photo:v('.gl-ph'),email:v('.gl-e')};
      var tel=g.phone.replace(/[^0-9]/g,'').replace(/^1(\d{10})$/,'$1'),err=!g.name?'Add your name.':!g.business?'Add your business name.':!g.beaches.length?'Check at least one beach.':
        !/^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i.test(g.email)?'Add your email. Your guide code is sent there when you\'re approved.':
        !(tel.length===10||/^@?[A-Za-z0-9._]{2,30}$/.test(g.ig)||/^https:\/\//.test(g.url))?'Add a 10-digit phone, an Instagram handle, or a website starting with https://':
        (g.url&&!/^https:\/\//.test(g.url))?'The website needs to start with https://':(g.photo&&!/^https:\/\//.test(g.photo))?'The photo link needs to start with https://':
        glSpan(g.beaches)>200?'Those beaches are more than 200 miles apart. Pick the stretch of coast you actually fish (you can ask about more later).':g.beaches.length>25?'Pick up to 25 beaches.':
        !box.querySelector('.gl-ok').checked?'Tick the box to confirm you guide on these beaches.':'';
      if(err){m.style.color='#ffb020';m.textContent=err;return;}
      s.disabled=true;s.textContent='Sending\u2026';m.textContent='';
      fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({type:'guide_signup',device:clDevice(),app:SL_APP,hp:v('.gl-hp'),g:g})})
        .then(function(r){return r.json();}).then(function(j){
          if(j&&j.ok){box.innerHTML='<div style="margin:8px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(126,231,135,.1);border:1px solid rgba(126,231,135,.4);color:#7ee787;font-weight:800">&#9989; Got it, thanks! David checks every listing by hand. Once it\u2019s approved, your card shows up on your beaches within the hour.</div>';
            try{if(window.gtag)gtag('event','guide_signup_sent',{beach:b.name+', '+b.state,beaches:g.beaches.length});}catch(x){}}
          else{s.disabled=false;s.textContent='Send for review';m.style.color='#ffb020';m.textContent=j&&j.error==='already sent'?'We already have your sign-up. Thanks!':'Couldn\u2019t send that. Check the boxes above and try again.';}})
        .catch(function(){s.disabled=false;s.textContent='Send for review';m.style.color='#ffb020';m.textContent='Couldn\u2019t send that. Try again later.';});};}
  document.addEventListener('click',function(e){var g=e.target.closest&&e.target.closest('.slgl-go');if(g)form(g.parentNode.querySelector('.slgl-f'));});
  window.addEventListener('slmc:conditions',function(){var old=document.getElementById('slgl');if(old)old.remove();[900,2500,5000,9000].forEach(function(t){setTimeout(function(){place(t===9000);},t);});});
})();
/* ===== Rules on the table: pending rules that could change fishing at a beach (rules-watch.json in sharkleash-data).
   Only items with verified:true show (posted law / official agenda only); ?rules=1 once on a phone previews unverified ones (?rules=0 to stop).
   An item matches a beach by id (beaches:[...]) or a whole state (states:[...]). One-tap email opens the angler's own mail app. ===== */
(function(){var q=location.search,PV=false;try{if(/[?&]rules=1(&|$)/.test(q))localStorage.setItem('sl_rules','1');if(/[?&]rules=0(&|$)/.test(q))localStorage.removeItem('sl_rules');PV=localStorage.getItem('sl_rules')==='1';}catch(e){}
  var RW=null;function load(){if(!RW)RW=fetch('https://sharkleashdevelopment.github.io/sharkleash-data/rules-watch.json?t='+Math.floor(Date.now()/3e5)).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});return RW;}
  function E(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function fd(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?MO[+m[2]-1]+' '+(+m[3])+', '+m[1]:E(d);}
  if(!document.getElementById('slrw-css')){var c=document.createElement('style');c.id='slrw-css';
    c.textContent='#slrw{margin:0 0 12px}#slrw .it{border:1px solid rgba(255,176,32,.7);background:rgba(255,176,32,.1);border-radius:14px;margin:0 0 8px;overflow:hidden}'
      +'#slrw summary{list-style:none;cursor:pointer;padding:12px 14px;display:block}#slrw summary::-webkit-details-marker{display:none}'
      +'#slrw .hl{font-size:16px;font-weight:900;color:#fff;line-height:1.3}#slrw .sb{font-size:13px;font-weight:700;color:#ffb020;margin-top:3px}'
      +'#slrw .more{font-size:12.5px;font-weight:900;color:#6ee7ff;margin-top:6px}#slrw details[open] .more{display:none}'
      +'#slrw .bd{padding:0 14px 12px;font-size:13.5px;line-height:1.45;color:rgba(255,255,255,.88)}#slrw .bd b{color:#fff}#slrw .bd p{margin:6px 0}'
      +'#slrw .go{display:block;text-align:center;margin:10px 0 6px;padding:12px;border-radius:12px;background:#ff3b1f;color:#fff;font-weight:900;font-size:15px;text-decoration:none}'
      +'#slrw .src{font-size:12px;color:rgba(255,255,255,.65)}#slrw .src a{color:#6ee7ff}#slrw .pv{color:#ffb020;font-weight:800}';
    document.head.appendChild(c);}
  function mail(it,beach){var to=(it.contacts||[]).map(function(x){return x.email;}).filter(Boolean).join(',');if(!to)return '';
    var sub=it.emailSubject||('Public comment: '+it.title),body='To '+(it.decides||'the decision-makers')+',\n\nI fish '+beach+' and I am writing about '+it.title+(it.date?' (on the agenda '+fd(it.date)+')':'')+'.\n\n[Why this matters to you, in your own words]\n\nName:\nCity, State:\n';
    return 'mailto:'+encodeURIComponent(to).replace(/%2C/g,',')+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);}
  function show(){var L=window.SLMC_LAST,old=document.getElementById('slrw');if(old)old.remove();if(!L||!L.beach)return;
    var b=null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===L.beach)b=x;});if(!b)return;var beach=L.beach,nm=b.name;
    load().then(function(J){if(!J||!J.items||!window.SLMC_LAST||window.SLMC_LAST.beach!==beach||document.getElementById('slrw'))return;
      var today=new Date().toISOString().slice(0,10);
      var list=J.items.filter(function(it){return (it.verified||PV)&&(!it.until||it.until>=today)&&((it.beaches||[]).indexOf(b.id)>=0||(it.states||[]).indexOf(b.state)>=0);});if(!list.length)return;
      var d=document.createElement('div');d.id='slrw';
      d.innerHTML=list.map(function(it){var m=mail(it,nm),lead=it.headline||('Want to keep fishing here? '+(it.date?'A vote on '+fd(it.date)+' could change that.':'A proposed rule could change that.'));
        return '<details class="it" data-id="'+E(it.id)+'"><summary><div class="hl">⚠️ '+E(lead)+'</div><div class="sb">'+E(it.title)+(it.status?' · '+E(it.status):'')+(it.verified?'':' <span class="pv">(preview, not verified)</span>')+'</div><div class="more">See details ›</div></summary><div class="bd">'
          +(it.what?'<p><b>What’s proposed:</b> '+E(it.what)+'</p>':'')+(it.changes?'<p><b>What changes if it passes:</b> '+E(it.changes)+'</p>':'')
          +(it.decides?'<p><b>Who decides:</b> '+E(it.decides)+'</p>':'')+(it.date?'<p><b>Date:</b> '+fd(it.date)+(it.when?' · '+E(it.when):'')+'</p>':'')
          +(it.deadline?'<p><b>Comments due:</b> '+fd(it.deadline)+'</p>':'')+(it.howTo?'<p><b>How to speak up:</b> '+E(it.howTo)+'</p>':'')
          +(m?'<a class="go" href="'+E(m)+'" data-act="email">✉️ Email the decision-makers</a>':'')+(it.contacts||[]).filter(function(x){return String(x.phone||'').replace(/[^0-9]/g,'').length>=10;}).slice(0,3).map(function(x){var t=String(x.phone).replace(/[^0-9]/g,'').slice(-10);return '<a class="go" style="background:#0f6b8a" href="tel:+1'+t+'" data-act="call">📞 Call '+E(x.name||x.role||'them')+'</a>';}).join('')+(it.commentUrl?'<a class="go" style="background:#0f6b8a" href="'+E(it.commentUrl)+'" target="_blank" rel="noopener" data-act="comment">Submit a public comment ↗</a>':'')
          +(it.source?'<div class="src">Official source: <a href="'+E(it.source.url)+'" target="_blank" rel="noopener">'+E(it.source.title||it.source.url)+'</a>'+(it.checked?' · checked '+fd(it.checked):'')+'</div>':'')
          +'<a class="go" style="background:#0e7490" href=https://www.sharkleashfishing.com/alerts?b='+encodeURIComponent(b.id)+'&src=rules" data-act="alerts">🔔 Email me when this changes</a><div class="src" style="text-align:center">Rules watch for your area, plus Drop Score alerts · $5.99/mo</div>'
          +'</div></details>';}).join('');
      var out=document.getElementById('slmc-out'),w=out&&out.querySelector('.where');if(w&&w.parentNode)w.parentNode.insertBefore(d,w.nextSibling);else if(out)out.insertBefore(d,out.firstChild);else return;
      d.addEventListener('toggle',function(e){var t=e.target;if(t.open&&window.gtag)try{gtag('event','rule_watch_open',{beach:beach,item:t.getAttribute('data-id')});}catch(x){}},true);
      d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-act]');if(a&&window.gtag)try{gtag('event','rule_watch_'+a.getAttribute('data-act'),{beach:beach,item:a.closest('details').getAttribute('data-id')});}catch(x){}});
      if(window.gtag)try{gtag('event','rule_watch_shown',{beach:beach,count:list.length,preview:PV});}catch(x){}});}
  window.addEventListener('slmc:conditions',function(){setTimeout(show,300);});})();
/* ===== Alerts nudge (Dec 4 2026): after a beach loads, one line offering SharkLeash Alerts for it.
   Suggested score comes from alert-suggest.json (same math as the /alerts page). Beaches with a shark fishing ban get a rules-watch offer instead.
   Subscribers on this device (sl_alerts_t saved by the /alerts page) see a small "Your alerts" link instead. ===== */
(function(){var AL='https://www.sharkleashfishing.com/alerts',SG=null,MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function E(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function load(){if(!SG)SG=fetch('https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-data/main/alert-suggest.json').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});return SG;}
  function suggest(J,id){var s=J&&J.areas&&J.areas[id+'|b'];if(!s)return null;var n=J.thresholds.length,all=[];
    for(var m=0;m<12;m++){var seg=s.substr(m*n,n);if(seg.length<n||seg.indexOf('_')>=0)continue;var r=seg.split('').map(function(c){return parseInt(c,36)/4;});all.push({r:r,hi:r[n-1]+r[n-2]+r[n-3]+r[n-4]});}
    if(!all.length)return null;var pk=all.sort(function(a,b){return b.hi-a.hi;}).slice(0,3),best=0;
    for(var i=0;i<n;i++){var a=0;pk.forEach(function(p){a+=p.r[i];});if(a/pk.length>=2&&J.thresholds[i]<=100)best=i;}return J.thresholds[best];} /* the Drop Score tops out at 100 */
  if(!document.getElementById('slal-n-css')){var c=document.createElement('style');c.id='slal-n-css';
    c.textContent='#slaln{display:block;margin:0 0 12px;padding:11px 14px;border-radius:14px;border:1px solid rgba(110,231,255,.45);background:rgba(14,116,144,.18);color:#fff;text-decoration:none}'
      +'#slaln b{font-size:15px;font-weight:900}#slaln small{display:block;font-size:12.5px;color:rgba(255,255,255,.75);margin-top:2px}#slaln .ar{color:#6ee7ff;font-weight:900}'
      +'#slaln.mine{padding:6px 12px;font-size:13px;border-color:rgba(255,255,255,.2);background:transparent;display:inline-block}';
    document.head.appendChild(c);}
  function show(){var L=window.SLMC_LAST,old=document.getElementById('slaln');if(old)old.remove();if(!L||!L.beach||L.fromMapSync)return;
    var b=null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===L.beach)b=x;});if(!b||!b.id)return;var beach=L.beach;
    var mine=null;try{mine=localStorage.getItem('sl_alerts_t');}catch(e){}
    var ban=!!(BAN_NOW&&BAN_NOW.exact),DS=typeof L.ds==='number'?Math.round(L.ds):null,MOOD=DS==null?'':DS>=90?'hot':DS<=50?'slow':'';
    load().then(function(J){if(!window.SLMC_LAST||window.SLMC_LAST.beach!==beach||document.getElementById('slaln'))return;
      var a=document.createElement('a');a.id='slaln';a.href=AL+'?b='+encodeURIComponent(b.id)+'&src=nudge';
      if(mine){a.className='mine';a.href=AL+'?src=nudge';a.innerHTML='🔔 Your SharkLeash alerts <span class="ar">›</span>';}
      else if(ban)a.innerHTML='<b>🔔 Get an email if shark fishing rules change at '+E(b.name)+'</b> <span class="ar">›</span><small>Rules watch: proposed, up for a vote, or passed, with who to contact · $5.99/mo</small>';
      else{var t=suggest(J,b.id);
        /* Dec 20 2026: sell the feeling. Tonight's live score sets the pitch: 90+ = don't miss the next one, 50 or under = save the drive. Web only; the store app keeps its line. */
        var nat=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
        a.innerHTML=nat
          ?'<b>📧 Email alerts for every beach near you</b> <span class="ar">›</span><small>When any of them hits your score: what changed and why, plus shark fishing rule changes for your area · $5.99/mo. '+(function(){var on=false;try{on=localStorage.getItem('sl_push_on')==='1';}catch(e){}return on?'Your free phone alert covers one beach.':'Phone notifications for one beach are free: tap 🔔 Free Drop Score alerts.';})()+'</small>'
          :(MOOD==='hot'?'<b>🔥 '+E(b.name)+' is a '+DS+' tonight. Never miss the next one.</b> <span class="ar">›</span><small>We’ll email you the moment it lines up again, so you’re on the sand, not hearing about it tomorrow · $5.99/mo</small>'
          :MOOD==='slow'?'<b>😴 '+E(b.name)+' is a '+DS+' tonight. Save the drive.</b> <span class="ar">›</span><small>We’ll email you when it turns'+(t?' and hits '+t:'')+', so you only go on the good nights · $5.99/mo</small>'
          :'<b>🔔 Get an email when '+E(b.name)+' hits '+(t||'your score')+'</b> <span class="ar">›</span><small>What changed and why, plus shark fishing rule changes for your area · $5.99/mo</small>');}
      var out=document.getElementById('slmc-out');if(!out)return;
      var at=out.querySelector('.rank')||document.getElementById('slrw')||out.querySelector('.where');
      if(at&&at.parentNode)at.parentNode.insertBefore(a,at.nextSibling);else out.insertBefore(a,out.firstChild);
      a.addEventListener('click',function(){try{if(window.gtag)gtag('event',mine?'alerts_nudge_manage':'alerts_nudge_click',{beach:beach,ban:ban,mood:MOOD||'plain'});}catch(x){}});
      try{if(window.gtag&&!mine)gtag('event','alerts_nudge_shown',{beach:beach,ban:ban,mood:MOOD||'plain'});}catch(x){}});}
  window.addEventListener('slmc:conditions',function(){setTimeout(show,400);});})();
function clTile(beachKey,o){if(!o&&!REPORT_URL)return '';
  var h='<div class="tile" id="slmc-cl"><div class="lab">Water clarity <span style="opacity:.6">· outlook</span></div>';
  h+=o?'<div class="big" style="color:'+CL[o.rating][1]+'">'+CL[o.rating][0]+'</div><div class="small">~'+o.vis[0]+'–'+o.vis[1]+' ft visibility · '+esc(o.why)+'</div>':'<div class="big">--</div><div class="small">No outlook for this spot yet</div>';
  h+='<div class="small clr" style="color:#6ee7ff"></div>';
  if(REPORT_URL&&beachKey)h+='<div class="clq">How’s the water right now?</div><div class="clb" data-k="cl"><button type="button" data-v="clean">Clean</button><button type="button" data-v="stained">Stained</button><button type="button" data-v="dirty">Dirty</button></div><div class="clt"></div>'
    +'<div class="small grr" style="display:none;margin-top:8px"></div><div class="clq">🌿 Grass or weed in the water?</div><div class="clb" data-k="gr"><button type="button" data-v="none">None</button><button type="button" data-v="some">Some</button><button type="button" data-v="heavy">Heavy</button></div><div class="clt grt"></div>'
    +'<div class="small" style="margin-top:6px;opacity:.65">&#128274; Shared under the beach name only. Never your exact spot or your name.</div>';
  return h+'</div>';}
function clWire(beachKey,o){var el=out&&out.querySelector('#slmc-cl');if(!el||!beachKey)return;
  clReports().then(function(j){var r=j&&j.beaches?j.beaches[beachKey]:null,d=clDecide(o,r);if(!d||!el.isConnected)return;
    if(d.strong){var b=el.querySelector('.big');b.textContent=CL[d.rating][0];b.style.color=CL[d.rating][1];el.querySelector('.lab span').textContent=' · angler reports';if(o&&d.rating!==o.rating){var sm=el.querySelector('.small');if(sm)sm.style.display='none';}}
    el.querySelector('.clr').textContent=d.line;});
  el.querySelectorAll('.clb[data-k="cl"] button').forEach(function(btn){btn.addEventListener('click',function(){
    el.querySelectorAll('.clb[data-k="cl"] button').forEach(function(x){x.disabled=true;});var msg=el.querySelector('.clt:not(.grt)');
    var p={type:'clarity',beach:beachKey,value:btn.getAttribute('data-v'),device:clDevice(),tester:clStore('sl_tester')||'',predicted:o?o.rating:'',predictedVisFt:o?(o.vis[0]+o.vis[1])/2:'',app:SL_APP,extra:{app:SL_APP}};
    fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(p)}).then(function(r){return r.json();})
      .then(function(j){msg.textContent=j.queued?'Saved on your phone. It’ll post on its own when you have signal.':j.ok?'Thanks! Anglers checking '+beachKey.replace(/,\s*[A-Z]{2}$/,'')+' will see your report for the next 8 hours.':(j.error==='already reported'?(SL_APP?'You already reported this beach in the last hour.':'You already reported this beach recently.'):'Couldn’t log that. Try again later.');CL_REP=null;})
      .catch(function(){msg.textContent='Couldn’t log that. Try again later.';});
    if(window.gtag)gtag('event','clarity_report',{beach:beachKey,reported:p.value,predicted:p.predicted||'none'});});});
  try{grWire(el,beachKey);}catch(e){}}
function fcStrip(lat,lon,w,wv,wt,t,label){
  var g=out&&out.querySelector('.grid');if(!g||!w||!w.P)return;
  /* Dec 16 2026 (David): a local ban no longer hides the outlook. Bans like Martin County's cover only part of the shore (the guarded parks), so show the 7 evenings with a note; the beach stays out of Top 5. */
  var banNote=BAN_NOW?'<p class="fcn" style="color:#ffd27a;font-weight:700">🚫 Shark fishing is banned at '+esc(BAN_NOW.name)+' itself ('+esc(BAN_NOW.rule)+'). These scores are for this stretch of coast: fish only where it\u2019s allowed.'+(BAN_NOW.partial?'':' It\u2019s left out of Top 5 Drop Spots.')+'</p>':'';
  /* too far from any listed beach (inland or offshore tap): no Drop Score, point them to the nearest beach instead */
  if(!label){var nb=null,nd=1e9;FC_BEACH.forEach(function(x){var d=km(lat,lon,x.lat,x.lon);if(d<nd){nd=d;nb=x;}});
    if(nb&&nd>25){var ix=document.createElement('div');ix.className='fc';ix.innerHTML='<p class="fcn">🦈 No SharkLeash Drop Score here: you\u2019re about '+Math.round(nd*0.621)+' miles from the nearest beach we score ('+esc(nb.name+', '+nb.state)+'). Pick a beach above to see its score.</p>';g.parentNode.insertBefore(ix,g.nextSibling);return;}}
  var box=document.createElement('div');box.className='fc';box.innerHTML='<p class="msg"><i class="sp"></i>Loading the 7-evening outlook…</p>';g.parentNode.insertBefore(box,g.nextSibling);
  fcBB().then(function(bb){if(!box.isConnected)return;
    var days=fcDays(w.P,lat,lon);if(!days.length){box.remove();return;}
    var st=w.state||'',BM=bbMatch(lat,lon,label,bb),near=BM.near;FC_ROWS=near&&near.speciesRegion?(FC_REG[near.speciesRegion]||null):null;var dp=fcDeep(near),wtf=wt&&wt.f!=null?+wt.f:null,match=null,wtJob=false;
    match=BM.match;if(match&&match.wt!=null){wtf=+match.wt;wtJob=true;}
    var today=new Date().toDateString(),tiles=days.map(function(d,i){
      var mid=d.start.getTime()+3*36e5,wf=wv&&wv.vals?waveAt(wv.vals,mid):null;wf=wf!=null&&wf>0?wf*wv.k:null;var wpF=wv&&wv.pv?waveAt(wv.pv,mid):null,wdF=wv&&wv.dv?waveAt(wv.dv,mid):null,wfb=false;if(wf==null&&i===0&&match&&match.wv!=null&&match.w&&new Date(match.w.start).toDateString()===d.start.toDateString()){wf=match.wv;wfb=true;}
      if(wfb){wpF=match.wp;wdF=match.wd;}
      /* a forecast swell from behind the beach (more than 90 degrees off the way it faces) can't reach it: treat the direction as bad data and use the latest buoy direction for this beach, or none */
      if(wdF!=null&&!isNaN(wdF)&&near&&near.faces!=null){var dd=Math.abs(wdF-near.faces)%360;if(dd>180)dd=360-dd;if(dd>90)wdF=match&&match.wd!=null?match.wd:null;}
      var hiT=(t&&t.all||[]).some(function(e){var x=e.date.getTime();return e.type==='H'&&x>=d.start.getTime()&&x<=d.start.getTime()+6*36e5;});
      /* gusts over the window (NWS gridpoint, km/h) and how much of the window the tide is going out */
      if(wv&&wv.gu){var gs=[];for(var h=0;h<6;h++){var gx=waveAt(wv.gu,d.start.getTime()+h*36e5+18e5);if(gx!=null)gs.push(gx*0.621371);}d.gust=gs.length?Math.round(gs.reduce(function(a,b){return a+b;},0)/gs.length):null;}
      var TE=(t&&(t.full||t.all)||[]).filter(function(e){return e.type==='H'||e.type==='L';}),nf=0,nh=0;for(var h2=0;h2<6;h2++){var tt=d.start.getTime()+h2*36e5+18e5,last=null;TE.forEach(function(e){var x=e.date.getTime();if(x<=tt&&(!last||x>last.date.getTime()))last=e;});if(last){nh++;if(last.type==='H')nf++;}}
      var ex={fall:nh?nf/nh:null};
      var S=fcScore(st,lat,d,wf,wtf,dp,d.start.getMonth(),wpF,wdF,near&&near.faces,near&&near.speciesRegion,hiT,ex),sc=S.tot,why=fcWhy(S.b,d.avg,wf,wtf),useBB=false;
      if(i===0&&match&&match.w&&new Date(match.w.start).toDateString()===d.start.toDateString()){sc=match.score;useBB=true;why=fcWhy(match.parts,match.w&&match.w.avg,match.wv,match.wt);}
      /* Dec 18 2026 (David: "I don't want there to be confusion"): tonight's tile shows the wind and surf the live score used, not the NWS forecast. The score swaps in measured wind when it is stronger (Juno: forecast NE 8, measured ENE 22 gusting 27). */
      var wTxt=d.avg<2||!d.dir?'Calm':esc(d.dir)+' '+d.avg+' mph';if(useBB&&match.w&&match.w.avg!=null){wTxt=match.w.avg<2||!match.w.dir?'Calm':esc(match.w.dir)+' '+match.w.avg+' mph'+(match.w.gust&&match.w.gust>match.w.avg+3?', gusts '+match.w.gust:'');if(match.wv!=null){wf=+match.wv;wfb=false;wpF=match.wp;wdF=match.wd;}}
      var tc=null;(t&&t.all||[]).some(function(e){if(e.date.getTime()>=d.start.getTime()&&e.date.getTime()<=d.start.getTime()+6*36e5){tc=e;return true;}return false;});
      var lbl=d.start.toDateString()===today?'Tonight':i===0||(i===1&&days[0].start.toDateString()===today)?'Tomorrow':d.start.toLocaleDateString(undefined,{weekday:'short'});
      return '<div class="fcd'+(i>=3?' early':'')+'"><div class="fdn">'+lbl+'</div><div class="fdd">'+d.start.toLocaleDateString(undefined,{month:'short',day:'numeric'})+'</div>'
        +'<div class="fsc" style="color:'+fcCol(sc)+'">'+Math.min(100,sc)+'</div><div class="fsl">drop score</div>'
        +'<div class="fx">'+wTxt+'</div>'+(d.storm?'<div class="fx" style="color:#ffd60a">⚡ storms</div>':'')
        +'<div class="fx">'+(wf!=null?ftTxt(wf)+' ft '+(wfb?'(offshore)':'surf'):'surf n/a')+'</div>'+(wf!=null&&wpF>0?'<div class="fx">'+Math.round(wpF)+'s'+(wdF!=null&&!isNaN(wdF)?' from '+DIRS[Math.round(((+wdF%360)+360)%360/22.5)%16]:'')+'</div>':'')
        +(tc?'<div class="fx">'+(tc.type==='H'?'⬆️ High ':'⬇️ Low ')+tc.t.replace(':00','').replace(' PM','p').replace(' AM','a')+'</div>':'')
        +(why?'<div class="fwy">'+why+'</div>':'')+(d.front?'<div class="ffr">⚡ front</div>':'')+(useBB?'<div class="fce" style="color:#6ee7ff">live</div>':i>=3?'<div class="fce">early look</div>':'<div class="fce">forecast</div>')+'</div>';});
    box.innerHTML=banNote+'<div class="fch"><b>🎯 SharkLeash Drop Score · next 7 evenings</b><span>2 hrs before sunset to ~4 hrs after'+(days[0]?' · '+(days[0].start.toDateString()===today?'tonight ':'')+eveLbl(eveS(lat,lon,days[0].start)):'')+'</span></div><p class="fcx">The SharkLeash Drop Score rates each evening for a drone drop, out of 100. <b>100</b> = light wind, fishable surf (not flat, not rough: size, wave period and swell direction all count), warm water, target sharks running and deep water close. No target sharks running caps it at 50. Tonight is live from the latest Top 5 run; the other evenings are forecasts.</p><div class="fcr">'+tiles.join('')+'</div>'+'<div class="slsrc" style="text-align:right;font-size:10px;line-height:1.3;opacity:.5;margin-top:6px">Source: SharkLeash Drop Score, a SharkLeash proprietary model built on NOAA and National Weather Service data</div>'
      +'<p class="fcn">Tonight shows the wind and surf the live score used: measured wind (nearest station) when it\u2019s stronger than the forecast, and the nearest buoy or NOAA wave model for surf. Other evenings: NWS hourly forecast wind and NWS wave model surf. Water temp: '+(wtJob?'today’s offshore buoy/satellite reading (same as Top 5)':'today’s reading')+'. Days 4–7 are an early look; forecasts get shakier past 3 days.'+(near?' Deep water from '+esc(near.name)+'.':'')+'</p>';
    FC_ROWS=null;if(window.gtag)gtag('event','forecast_strip_view');
  });}
function run(lat,lon,label,fromMap){
if(SRC!=='first_top'){var fN=document.getElementById('slmc-first');if(fN)fN.parentNode.removeChild(fN);}
var LD=[['w','Weather & wind'],['t','Tides'],['v','Waves'],['tp','Water temp'],['r','Rip current risk'],['bb','SharkLeash Drop Score & water clarity']];
out.innerHTML='<div class="ld"><b><i class="sp"></i>Pulling live data'+(label?' for '+esc(label.replace(/,\s*[A-Z]{2}$/,'')):'')+'…</b><ul>'+LD.map(function(x){return '<li data-k="'+x[0]+'">○ '+x[1]+'</li>';}).join('')+'</ul><div class="small sl" style="margin-top:6px;color:#ffb020"></div></div>';
function tk(k,ok){var li=out.querySelector('.ld li[data-k="'+k+'"]');if(li){li.className=ok?'ok':'';li.textContent=(ok?'✓ ':'– ')+li.textContent.slice(2);}}
var slowT=setTimeout(function(){var e=out.querySelector('.ld .sl');if(e)e.textContent='NOAA is slow right now. Hang tight…';},8000);
var n=nearest(lat,lon,label),st=n[0],mi=(n[1]*0.621).toFixed(0);
var wp=wind(lat,lon),PK=label||(+lat).toFixed(2)+','+(+lon).toFixed(2),SV=plGet(PK);ALERTS=[];
/* Dec 27 2026 (David: don't let a slow buoy server hold everything up): the live water temp gets 0.7 s after everything else is in. If it's late, the page draws
   without it (nearest tide-station sensor, or the scoring job's own reading) and the tile is updated when the live reading lands. The Drop Score never used this call. */
var myRun=run.n=(run.n||0)+1,wtX=null,wtLate=false,wtA=waterTemp(lat,lon).catch(function(){return null;});wtA.then(function(x){wtX=x;});
var wtFull=Promise.all([wtA,buoyTemp(lat,lon).catch(function(){return null;}),satTemp(lat,lon)]).then(function(a){var x=a[0],y=a[1],z=a[2],s=x&&y?((y.mi<x.mi&&!y.old)?y:x):x||y;if(z&&(!s||s.mi>20||Math.abs(s.f-z.f)>6)){if(s&&Math.abs(s.f-z.f)>6)s.odd=1;z.ref=s;return z;}return s;}).catch(function(){return null;});
var P=[wp,tides(st),wp.then(function(w){return waves(lat,lon,w.grid);}),null,wp.then(function(w){return rip(lat,lon,w);},function(){return rip(lat,lon,null);}),orSaved(fcBB(),BB_URL,5000)],KK=['w','t','v','tp','r','bb'];
P[3]=Promise.race([wtFull.then(function(v){return {v:v};}),Promise.allSettled([P[0],P[1],P[2],P[4],P[5]]).then(function(){return new Promise(function(ok){setTimeout(function(){ok({late:1});},700);});})]).then(function(o){if(o.late){wtLate=true;return wtX;}return o.v;});
P.forEach(function(p,i){if(KK[i])p.then(function(v){tk(KK[i],v!=null);},function(){tk(KK[i],false);});});
/* Dec 27 2026 (David: score first, let the weather fill in): normally everything lands within 3 s and the page is drawn once, as before. When something is slow, the page is
   drawn at 3 s with the Drop Score and whatever is in (saved numbers or "Loading" for the rest), then again as the missing pieces land. */
var V=[],D=[0,0,0,0,0,0],fired={},drawn=0,seenN=0,lastDraw=0,STAGE=3000,t00=Date.now();
var cnt=function(){return D.reduce(function(a,b){return a+b;},0);};
P.forEach(function(p,i){p.then(function(v){V[i]=v;D[i]=1;},function(){V[i]=null;D[i]=1;});});
var busy=function(){var a=document.activeElement;return a&&out.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);};
var paint=function(){clearTimeout(slowT);var bot=drawn?out.getBoundingClientRect().bottom:1,h0=out.offsetHeight;seenN=cnt();lastDraw=Date.now();drawn++;draw(V);
  if(bot<0)window.scrollBy(0,out.offsetHeight-h0);};/* reader is further down the page: keep their place */
var step=function(){if(run.n!==myRun)return;var c=cnt(),all=c===6,el=Date.now()-t00;
  if(all){if(!drawn||seenN<6){if(drawn&&busy()){setTimeout(step,1500);return;}paint();if(!fromMap){plSave(PK,V[0],V[1],V[2]);var LB=window.SLMC_LAST&&SLMC_LAST.beach;if(LB&&LB!==PK)plSave(LB,V[0],V[1],V[2]);plApp();if(V[0])plFavRefresh(Date.now()-t00>6000);}}return;}
  if(!drawn){if((D[5]&&el>=STAGE)||el>=12000)paint();}
  else if(c>seenN&&Date.now()-lastDraw>3500&&!busy())paint();
  if(el<90000)setTimeout(step,el<4000?100:500);else if(c>seenN||!drawn)paint();};
Promise.allSettled(P).then(step);step();
function draw(V){
var sv={},pend=function(i){return !D[i];},pick=function(i,k){if(V[i])return V[i];if(SV[k]){sv[k]=SV[k];return SV[k].v;}return null;};
var w=pick(0,'w'),t=pick(1,'t'),wv=pick(2,'v'),wt=D[3]?V[3]||null:wtX,rc=V[4]||null,bb=V[5]||null;
var na=function(i,msg){return pend(i)?'Loading\u2026':msg;};
var BM=bbMatch(lat,lon,label,bb),bm=BM.match,bkey=BM.near?BM.near.name+', '+BM.near.state:null,bwv=!wv&&bm&&bm.wv!=null?bm.wv:null;
/* show the scoring job's ocean reading for this beach (seaward buoy or nearshore satellite) instead of a sensor that is far away (over 15 mi, often up a bay) or more than 6F off it (harbor or bay water) */
/* Dec 28 2026 (David: "always either estimated or real numbers"): when the scoring job says where its water temp came from (wtKind), show that same number,
   marked measured or estimated, so the tile and the Drop Score always agree (same rule as the Waves card). Older data without wtKind keeps the old behaviour. */
/* Dec 30 2026 (David: "just say last good known reading, NOAA having issues" / "we just want to be consistent"): one wording wherever a saved reading stands in for a live one.
   wtAt / wvAt = when that reading was taken; a satellite map says when it was saved. Without a time (older data) the time is left off. */
function lgWhen(iso){var d=new Date(iso||NaN);if(isNaN(d))return '';var h=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(':00',''),n=new Date(),y=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1);
  return d.toDateString()===n.toDateString()?h:d.toDateString()===y.toDateString()?h+' yesterday':h+' '+d.toLocaleDateString([],{weekday:'short'});}
function lgLine(what,iso,o){o=o||{};var w=lgWhen(iso);return what+', '+(o.moved?'estimated from its':'showing')+' last good '+(o.sat?'satellite reading':'reading')+(w?(o.sat?', saved ':o.moved?' at ':' from ')+w:'');}
function wtSrc(b){var f=String(b.wtFrom||''),m=/^sensor (\S+?)(?:, last read (\d+) h ago)?$/.exec(f),n=m?(/^\d{5}$/.test(m[1])?'buoy ':'shore buoy station ')+m[1]:'';
  if(b.wtKind==='measured')return {k:'measured',name:n?n.charAt(0).toUpperCase()+n.slice(1):'Ocean sensor'};
  if(m)return {k:'estimated',lg:1,name:lgLine('NOAA '+n+(b.wtHeld?' reading looks off':' not reporting'),b.wtAt,{moved:b.wtMoved})};
  if(f==='satellite')return b.satOld?{k:'estimated',lg:1,name:lgLine('NOAA feed down',b.wtAt,{sat:1})}:{k:'estimated',name:'From the daily satellite map'};
  return {k:'estimated',lg:1,name:lgLine('NOAA feed down',b.wtAt)};}
function jobWt(wt){if(bm&&bm.wt!=null&&bm.wtKind){var q=wtSrc(bm);return {f:+bm.wt,name:q.name,kind:q.k,lg:q.lg,job:1,ref:null};}if(bm&&bm.wt!=null&&(!wt||!wt.sat&&(wt.mi>15||Math.abs(wt.f-bm.wt)>6))){var src=bm.tsrc||'';wt={f:+bm.wt,name:/^buoy/.test(src)?'Offshore buoy '+src.replace(/^buoy\s*/,''):'Nearshore satellite',job:1,ref:wt?{name:wt.name,f:wt.f,mi:wt.mi}:null};}return wt;}
wt=jobWt(wt);
var where=label||(w&&w.town?'Near '+w.town:'Your location');
/* Dec 13 2026: tonight's Drop Score for this beach, one compact line right under the beach name (above the drop plan). Skipped where there is no score or shark fishing is banned (no-drone parks and drone-ban states still show it). */
var DSL='';try{if(bm&&bm.score!=null&&!/shark fishing banned/i.test(bm.flag||'')){var dsT=bm.w&&bm.w.start&&new Date(bm.w.start).toDateString()!==new Date().toDateString()?(new Date(bm.w.start).getTime()+7*36e5<Date.now()?'for '+new Date(bm.w.start).toLocaleDateString([],{weekday:'long'})+' (saved)':'tomorrow night'):'tonight',dsW=fcWhy(bm.parts,bm.w&&bm.w.avg,bm.wv,bm.wt);
  DSL='<span class="sldsl" data-id="'+esc(bm.id||'')+'" data-raw="'+(bm.raw!=null?bm.raw:bm.score)+'" style="display:block;margin-top:4px;font-size:15px;font-weight:800;letter-spacing:0;text-transform:none;color:#fff">Drop Score '+dsT+': <span style="color:'+fcCol(bm.score)+'">'+Math.min(100,bm.score)+'</span>'+(dsW?' <span style="font-weight:600;opacity:.8">· '+esc(dsW)+'</span>':'')+'</span>';}}catch(e){DSL='';}
var h='<p class="where">'+esc(where)+DSL+'</p>';
(function(){var NM={w:'wind',v:'waves',t:'tides'},ks=['w','v','t'].filter(function(k){return sv[k]&&!sv[k].pred;}),load=[['wind',0],['waves',2],['tides',1]].filter(function(x){return pend(x[1])&&!sv[{0:'w',1:'t',2:'v'}[x[1]]];}).map(function(x){return x[0];}),m='';
  var li=function(a){return a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0];};
  if(ks.length){var at=Math.min.apply(null,ks.map(function(k){return sv[k].at;})),still=ks.some(function(k){return pend({w:0,v:2,t:1}[k]);}),nm=li(ks.map(function(k){return NM[k];}));nm=nm.charAt(0).toUpperCase()+nm.slice(1);
    m='📶 <b>'+(still?'Weak signal.':'Couldn\u2019t reach NOAA.')+'</b> '+nm+(ks.length>1||ks[0]!=='w'?' are':' is')+' from '+hhmm(at)+', saved on this phone.'+(still?' Live numbers will fill in.':'');}
  else if(load.length)m='📶 <b>Your score is ready.</b> Still loading '+li(load)+'\u2026';
  if(m&&!V[4]&&!ALERTS.length)m+='<small style="display:block;margin-top:4px;opacity:.85">Rip current risk and weather warnings '+(pend(4)?'are still loading':'couldn\u2019t be checked')+'. Look at the water and the sky before you go in.</small>';
  if(m)h+='<div class="slplan" role="status" style="margin:10px 0;padding:10px 14px;border-radius:12px;border:1px solid rgba(255,176,32,.45);background:rgba(255,176,32,.10);color:#ffe2ad;font-size:14px;line-height:1.4">'+m+'</div>';})();
/* Dec 13 2026: lightning warning (warning only, the score is not changed): thunderstorms in the hourly forecast during tonight's drop window */
try{var SW=fcStorm(w&&w.P,eveNext(lat,lon,Date.now()));if(SW)h+='<div class="sllt" style="margin:10px 0;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,214,10,.55);background:rgba(255,214,10,.10);color:#fff;font-weight:700">⚡ Thunderstorms in the forecast for tonight\u2019s drop window'+(SW.pop?' ('+SW.pop+'% chance of rain)':'')+', '+esc(SW.from)+'.<small style="display:block;font-weight:500;opacity:.85;margin-top:4px">Lightning hits the beach first. When you hear thunder, leave the rods and get off the sand.</small></div>';}catch(e){}
/* wind off the land: full battery warning (see fcTail) */
try{var TWN=fcTail(bm,BM.near&&BM.near.faces,BM.near&&BM.near.noDrones,Date.now());if(TWN)h+='<div class="sltw" style="margin:10px 0;padding:12px 14px;border-radius:12px;border:1px solid rgba(255,176,32,.55);background:rgba(255,176,32,.10);color:#fff;font-weight:700;display:flex;gap:12px;align-items:center"><img src="'+TWI[TWN.big?1:0]+'" alt="" width="112" height="70" style="width:112px;height:70px;flex:none"><div>'+(TWN.big?'Strong wind':'Wind')+' off the land '+(new Date(TWN.st).toDateString()===new Date().toDateString()?'tonight':'tomorrow night')+': '+TWN.txt+'.<small style="display:block;font-weight:500;opacity:.85;margin-top:4px">'+(TWN.big?'It pushes your drone out easy, then your drone has to fight it all the way home. Even a full battery may not be enough. Best not to fly.':'It pushes your drone out easy, then your drone has to fight it coming home. If you fly, make sure you\u2019re on a full battery and head back early.')+'</small></div></div>';}catch(e){}
BAN_NOW=banNear(lat,lon,label);if(BAN_NOW){h+='<div class="ban">🚫 Shark fishing is banned '+(BAN_NOW.partial?'on part of the shore '+(BAN_NOW.exact?'here':'near you ('+esc(BAN_NOW.name)+')'):BAN_NOW.exact?'here':'near you ('+esc(BAN_NOW.name)+')')+'<small>'+esc(BAN_NOW.rule)+'. '+(BAN_NOW.exact?'':'Check exactly where the boundary is before you set up. ')+'Regular surf fishing rules may still apply.</small></div>';if(window.gtag&&!fired.ban&&(fired.ban=1))gtag('event','local_ban_view',{beach:BAN_NOW.name});}
else if(SEAS_NOW)h+='<div class="nws">📅 Seasonal rule '+(SEAS_NOW.exact?'here':'near you ('+esc(SEAS_NOW.name)+')')+', not in effect right now<small>'+esc(SEAS_NOW.rule)+'.</small></div>';
/* tonight's place on the Drop Score list: same order as the Top 5 (raw score, beaches with a fishing ban or red tide left out) */
var RK=bbRank(bb,bm);if(RK&&RK.out)h+='<div class="rank" style="color:rgba(255,255,255,.7)">Not on tonight’s Drop Score list · '+esc(RK.out)+'</div>';else if(RK)h+='<a class="rank" href="#slbb">🏆 <b>#'+RK.n+'</b> of '+RK.of+' beaches tonight'+(label?'':' ('+esc(bm.name.replace(/,\s*[A-Z]{2}$/,''))+')')+'<small>See the list →</small></a>';
if(ALERTS.length){var sv=ALERTS.some(function(x){return x.sev;});h+='<div class="nws'+(sv?' sev':'')+'">⚠️ NWS: '+ALERTS.slice(0,4).map(function(x){return esc(x.ev);}).join(' · ')+'<small>Active now for this beach’s area. <a href="https://forecast.weather.gov/MapClick.php?lat='+(+lat).toFixed(4)+'&lon='+(+lon).toFixed(4)+'" target="_blank" rel="noopener">Details at weather.gov ↗</a></small></div>';if(window.gtag&&!fired.al&&(fired.al=1))gtag('event','nws_alert_view',{beach:bkey||'unlisted',alerts:ALERTS.map(function(x){return x.ev;}).join(', ').slice(0,100)});}
h+=ruleRow(BM.near?BM.near.state:(w&&w.state),BM.near,!!label);
h+='<div class="grid">';
h+='<div class="tile"><div class="lab">Weather <span style="opacity:.6">· NWS forecast</span></div>'+(w&&w.temp!==undefined&&w.temp!==null?'<div class="big"><span aria-hidden="true">'+wxIcon(w.sky,w.day)+'</span>'+esc(w.temp)+'<span style="font-size:16px">°'+esc(w.unit)+'</span></div><div class="small">'+esc(w.sky)+(w.pop!==null?' · '+w.pop+'% rain':'')+'</div>':'<div class="big">--</div><div class="small err">'+na(0,'Weather unavailable')+'</div>')+'</div>';
h+='<div class="tile"><div class="lab">Wind <span style="opacity:.6">· NWS forecast</span></div>'+(w?'<div class="big">'+arrowSVG(w.dir)+esc(w.dir)+' '+esc(w.spd.replace(' mph',''))+'<span style="font-size:16px">mph</span></div><div class="small">'+(w.next?'In 3 hrs: '+esc(w.next.dir)+' '+esc(w.next.spd):'')+'</div>':'<div class="big">--</div><div class="small err">'+na(0,'Wind unavailable')+'</div>')+'</div>';
/* Dec 23 2026 (David): one source of truth. The Waves card shows the same wave height the Drop Score uses (buoy or wave model), so the big number, the tag and the score agree. The NWS point forecast stays as a smaller line so disagreements show. */
var SW=bm&&bm.wvb!=null?bm.wvb:bm&&bm.wv!=null?bm.wv:null;
h+='<div class="tile"><div class="lab">Waves <span style="opacity:.6">· '+(SW!=null?'modeled at the beach':'NWS forecast')+'</span></div>'+(SW!=null?'<div class="big">'+ftTxt(SW)+'<span style="font-size:16px">ft</span></div><div class="small">'+wvMeta(bm.wp,bm.wd).slice(3)+'</div>'+(bm.wvOld?'<div class="small" style="color:#ffb020">'+esc(lgLine('NOAA feed down',bm.wvAt))+'</div>':'')+'<div class="small" style="opacity:.7">'+(bm.wvOld?'':bm.wsrc==='model'?'NOAA wave model ':'buoy ')+ftTxt(bm.wv)+' ft offshore'+(wv&&wv.now!=null?' · NWS forecast '+ftTxt(wv.now)+' ft':'')+'</div>'+(bm&&bm.parts&&bm.parts.tidewind<0?'<div class="small" style="color:#ffb020">⚠️ Wind against the tide tonight: steeper, choppier surf than this number shows</div>':'')+'<div class="small" style="opacity:.7">Drop Score counts size, period and direction</div>':wv?'<div class="big">'+ftTxt(wv.now)+'<span style="font-size:16px">ft</span></div><div class="small">'+(function(){var n=Date.now(),p=wv.pv?waveAt(wv.pv,n):(bm&&bm.wp),d=wv.dv?waveAt(wv.dv,n):(bm&&bm.wd),m=wvMeta(p,d).slice(3);return m?m+'<br>':'';})()+(wv.in3!==null?'In 3 hrs: '+ftTxt(wv.in3)+' ft':'')+(wv.off?' · just offshore':'')+'</div><div class="small" style="opacity:.7">Drop Score counts size, period and direction</div>':'<div class="big">--</div><div class="small">'+na(2,'No wave forecast for this spot')+'</div>')+'</div>';
h+=clTile(bkey,bm&&bm.clarity);
/* Dec 29 2026 (David: "if I knew something was on a warming trend, it would probably change my actions"): the scoring job's water temp trend for this beach (wtr, from spc.js).
   s = running warm/cold: eight or more nights off normal for the date; m = moved 3F or more in 6 days. Facts about the water only, never a promise of sharks; no score change. */
function wtTrend(b){var t=b&&b.wtr;if(!t||Date.now()-Date.parse(t.d+'T12:00:00Z')>3*864e5)return '';var o=[],D=function(d){return new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});};
  if(t.s&&t.off)o.push(['#'+(t.s>0?'ff9f43':'6ee7ff'),t.s>0?'🌡️ Running Warm':'🌡️ Running Cold','last 3 nights averaged '+t.off+'°F '+(t.s>0?'above':'below')+' normal · '+(t.s>0?'warm':'cold')+' since about '+D(t.since)]);
  if(t.m&&t.by)o.push(['#'+(t.m>0?'ff9f43':'6ee7ff'),t.m>0?'⬆️ Water Warming':'⬇️ Water Cooling',(t.m>0?'up':'down')+' about '+t.by+'°F in 6 days']);
  if(t.ly!=null)o.push(['#9fb3c8','📅 This week vs last year','averaged '+(t.ly+t.vs)+'°F, '+(t.vs?Math.abs(t.vs)+'°F '+(t.vs>0?'warmer':'cooler')+' than last year ('+t.ly+'°F)':'about the same as last year')]);
  return o.map(function(x){return '<div class="small slwtr" style="margin-top:5px"><b style="color:'+x[0]+'">'+x[1]+'</b><br>'+x[2]+'</div>';}).join('');}
function wtTile(wt,wait){return '<div class="lab">Water temp'+(wt?' <span style="color:'+(wt.kind==='measured'?'#2ecc71">· measured':wt.kind?'#ffb020">· estimated':wt.job?'#2ecc71">· ocean reading':wt.sat?'#ffb020">· satellite, daily':wt.old?'#ffb020">· sensor, older':'#2ecc71">· live sensor')+'</span>':'')+'</div>'+(wt?'<div class="big">'+Math.round(wt.f)+'<span style="font-size:16px">°F</span></div><div class="small"'+(wt.lg?' style="color:#ffb020"':'')+'>'+esc(wt.name)+(wt.kind?'':' · ')+(wt.kind?'</div><div class="small" style="opacity:.7">Same number the Drop Score uses':wt.job?'updated every 2 hrs'+(wt.ref?' · skipped '+esc(wt.ref.name)+' '+Math.round(wt.ref.f)+'°F, '+wt.ref.mi+' mi ('+(wt.ref.mi>15?'too far away':'likely a harbor or bay sensor')+')':''):wt.sat?wt.at+(wt.ref?' · nearest sensor '+esc(wt.ref.name)+' '+Math.round(wt.ref.f)+'°F, '+wt.ref.mi+' mi'+(wt.ref.odd?' (skipped: far off the satellite, likely a harbor or bay sensor)':''):''):wt.mi+' mi · '+(wt.old?'as of ':'')+wt.at)+'</div>':'<div class="big">--</div><div class="small">'+(wait?'Loading the buoy reading\u2026':'No water temp reading nearby')+'</div>');}
h+='<div class="tile slwt">'+wtTile(wt,wtLate||pend(3))+wtTrend(bm)+'</div>';
h+=pend(1)?tideTile(t,lat,lon).replace('Tide unavailable','Loading\u2026'):tideTile(t,lat,lon);
/* Dec 18 2026 (David: "below the tides... bars end at a distance"): where sandbars usually end, from shark-data depth.barsYd. Only for the beach itself (within 5 km). */
var BN=BM.near,BY=BN&&BN.depth&&BN.depth.barsYd&&km(lat,lon,BN.lat,BN.lon)<5?BN.depth.barsYd:0;
if(BY)h+='<div class="tile"><div class="lab">Sandbars end</div><div class="big">~'+Number(BY).toLocaleString()+'<span style="font-size:16px">yd</span></div><div class="small">Usual outer edge of the bars here; past that the bottom stays put. Big storm years push them farther.</div><button type="button" class="slbars" data-yd="'+Number(BY)+'" aria-haspopup="dialog" style="display:block;margin:4px 0 0;padding:10px 0;min-height:44px;background:none;border:none;color:#6ee7ff;font:inherit;font-size:13.5px;font-weight:700;text-align:left;cursor:pointer">How we got this ›</button></div>';
var mo=moon(new Date()),spring=Math.min(mo.age,Math.abs(mo.age-mo.syn/2),mo.syn-mo.age)<2.5;
var RC={Low:['#2ecc71','🟢'],Moderate:['#ffb020','🟡'],High:['#ff4444','🔴']},rk=rc&&rc.risk&&RC[rc.risk]?rc.risk:null;
h+='<div class="tile"><div class="lab">Rip current risk</div>'+(rk?'<div class="big" style="color:'+RC[rk][0]+'">'+RC[rk][1]+' '+rk+'</div><div class="small">'+esc(rc.src)+(rc.old?' · may be out of date':'')+'</div>':'<div class="big">--</div><div class="small">'+(rc&&rc.src?esc(rc.src):na(4,'No NWS surf forecast for this spot right now (many offices only issue it in beach season)'))+'</div>')+'</div>';
var bw=bestWindow(t,lat,lon);
/* Dec 15 2026 (David: one time window, keep it simple): the old "Best window" tile showed a second time range next to the Drop Score's evening window.
   It now shows the tide turn it was built around, as a moment, so the page has one window: the Drop Score's. */
h+='<div class="tile"><div class="lab">Tide turn</div>'+(bw?'<div class="big" style="font-size:clamp(22px,2.1vw,30px);white-space:normal;flex-wrap:wrap">'+(bw.p.type==='H'?'High ':'Low ')+esc(bw.p.t)+'</div><div class="small">'+(new Date(bw.a).toDateString()===new Date().toDateString()?'Today':'Tomorrow')+(bw.dark?' · after dark':bw.dusk?' · at dusk/dawn':'')+' · bites often pick up around the turn'+(spring?' · strong '+(mo.age<5||mo.age>24?'new':'full')+'-moon tides':'')+'</div>':'<div class="big">--</div><div class="small">'+na(1,'Needs tide data')+'</div>')+'</div>';
var mo=moon(new Date());h+='<div class="tile"><div class="lab">Moon</div><div class="big">'+mo.icon+' '+mo.ill+'<span style="font-size:16px">%</span></div><div class="small">'+mo.name+' · '+mo.next+'</div></div>';
/* David, Dec 29: "Ocean cycles. So that would be the red up in the corner and to make it by itself." El Nino in its own small tile, so each tile has one source. */
h+='<div class="tile slen" style="display:none"></div>';
/* David, Dec 29: "I don't think it needs to be all up in the front." Just a small wave and the name; the big dial and what it means are behind the tap. */
ensoGet().then(function(E){var el=out.querySelector('.tile.slen'),x=ensoTile(E,BM.near&&BM.near.state||'');if(el&&x){el.innerHTML='<div class="lab">Ocean cycles</div>'+x;el.style.display='';try{srcTag();}catch(e){}}});
h+='</div><p class="small" style="margin:8px 0 0">Tide station: '+esc(st[1])+' ('+mi+' mi away)</p>';
/* Black Friday: shows until Mon Nov 30, 11:59 PM Eastern (Dec 1 04:59 UTC), then switches back on its own. The /discount/ link applies DROPDAY in the cart. */
if(Date.now()<Date.UTC(2026,11,1,4,59,59))h+='<a class="rig" href="https://shop.sharkleashfishing.com/discount/DROPDAY?redirect=/products/sharkleash-with-extra-bite-section" onclick="if(window.gtag)gtag(\'event\',\'rig_up_click\',{event_category:\'Conditions\',offer:\'blackfriday\'})"><span>🔥 Black Friday: Ready Pack (rig + spare bite section) $29.99 with code DROPDAY</span><b>Shop →</b></a>';
else h+='<a class="rig" href="/#buy-anchor" onclick="if(window.gtag)gtag(\'event\',\'rig_up_click\',{event_category:\'Conditions\'})"><span>Fishing here? Rig up right.</span><b>Get Gen 2 →</b></a>';
h=h.replace(/small err">Loading/g,'small">Loading');/* loading isn't an error: gray, not red */
out.innerHTML=h;
try{clWire(bkey,bm&&bm.clarity);}catch(e){}
try{ruleWire(bkey,BM.near?BM.near.state:(w&&w.state));}catch(e){}
try{fcStrip(lat,lon,w,wv,wt,t,label);}catch(e){}
try{pastPanel(bkey,BM.near&&BM.near.id);}catch(e){}
/* Dec 18 2026 (David: "for each of the tiles... at the very bottom, maybe in the corner, provide the source") */
try{var wtS=wt?(/buoy/i.test(wt.name)?'NOAA buoys (NDBC)':/satellite/i.test(wt.name)?'NASA MUR satellite via NOAA CoastWatch':/^NOAA feed down/.test(wt.name)?'NOAA buoys and satellite':'NOAA Tides & Currents'):'';
var SRCS=[['Weather','National Weather Service'],['Wind','National Weather Service'],['Waves',bm&&(bm.wvb!=null||bm.wv!=null)?(bm.wsrc==='model'?'NOAA wave model':'NOAA buoy')+(wv?' + NWS':''):wv?'National Weather Service':''],['Water clarity','SharkLeash estimate from NOAA wave and wind data'],['Water temp',wtS],['Tides','NOAA Tides & Currents'],['Tide turn','NOAA Tides & Currents'],['Sandbars end','Army Corps wave records 1980–2025 + NOAA seafloor maps'],['Rip current risk',rk?'National Weather Service surf zone forecast':''],['Moon','calculated from the lunar cycle'],['Ocean cycles','NOAA Climate Prediction Center'],['Pressure','National Weather Service station observations']];
var srcTag=function(){Array.prototype.forEach.call(out.querySelectorAll('.grid .tile'),function(el){var l=el.querySelector('.lab');if(!l||el.querySelector('.slsrc'))return;var tx=l.textContent.trim(),m=SRCS.filter(function(x){return tx.indexOf(x[0])===0;})[0];if(!m||!m[1])return;var d=document.createElement('div');d.className='slsrc';d.style.cssText='position:absolute;right:10px;bottom:6px;left:10px;text-align:right;font-size:10px;line-height:1.3;opacity:.5';d.textContent='Source: '+m[1];if(getComputedStyle(el).position==='static')el.style.position='relative';var pb=parseFloat(getComputedStyle(el).paddingBottom)||0;el.appendChild(d);el.style.paddingBottom=pb+d.offsetHeight+4+'px';});};srcTag();/* the Pressure tile is added (and redrawn) by another script after the slmc:conditions event, so tag tiles as they appear */if(window.SLSRC_OBS)window.SLSRC_OBS.disconnect();if(window.MutationObserver){window.SLSRC_OBS=new MutationObserver(function(){srcTag();});window.SLSRC_OBS.observe(out,{childList:true,subtree:true});}}catch(e){}
var nl=$('slmc-noaa');if(nl)nl.href='https://forecast.weather.gov/MapClick.php?lat='+(+lat).toFixed(4)+'&lon='+(+lon).toFixed(4);
try{if(window.gtag&&!fired.bv&&(fired.bv=1))gtag('event','beach_view',{beach:bkey||'unlisted',beach_state:BM.near?BM.near.state:(w&&w.state)||'',pick_source:SRC});}catch(e){}
var NB=null;if(!bkey&&FC_BEACH.length){var nd=1e9;FC_BEACH.forEach(function(x){var d=km(lat,lon,x.lat,x.lon);if(d<nd){nd=d;NB={beach:x.name+', '+x.state,id:x.id||pastSlug(x.name+', '+x.state),mi:Math.round(d*0.621)};}});}
try{window.SLMC_LAST={beachId:BM.near?(BM.near.id||pastSlug(bkey)):null,near:NB?NB.beach:null,nearId:NB?NB.id:null,nearMi:NB?NB.mi:null,gps:!label&&!fromMap,fromMapSync:!!fromMap,where:where,town:w&&w.town,lat:lat,lon:lon,at:Date.now(),w:w,wv:wv,wt:wt,t:t,mo:mo,bw:bw,rc:rc,beach:bkey,ds:bm&&bm.score!=null?bm.score:null,cl:bm&&bm.clarity?bm.clarity.rating:null,state:BM.near?BM.near.state:(w&&w.state)||null};window.dispatchEvent(new Event('slmc:conditions'));}catch(e){}
if(wtLate&&!fired.wt&&(fired.wt=1))wtFull.then(function(v){if(run.n!==myRun)return;V[3]=v||wtX;var n=jobWt(v||wtX),el=out.querySelector('.tile.slwt');if(!el)return;el.style.paddingBottom='';el.innerHTML=wtTile(n,false)+wtTrend(bm);if(window.SLMC_LAST&&SLMC_LAST.lat===lat&&SLMC_LAST.lon===lon)SLMC_LAST.wt=n;
  var nm=n&&n.name||'',src=/buoy/i.test(nm)?'NOAA buoys (NDBC)':/satellite/i.test(nm)?'NASA MUR satellite via NOAA CoastWatch':/^NOAA feed down/.test(nm)?'NOAA buoys and satellite':nm?'NOAA Tides & Currents':'';SRCS.forEach(function(x){if(x[0]==='Water temp')x[1]=src;});srcTag();});
if(w&&w.state&&!fired.st&&(fired.st=1)){if(window.slmSelectState)window.slmSelectState(w.state);if(!label)syncPicker(lat,lon,w.state);}else if(!label&&!fired.st&&cnt()===6)syncPicker(lat,lon,null);
}
/* the app's own "No signal right now" screen (offline.html) prints each beach's wind line as is: add the drop direction and the next tides to it.
   Dec 27 2026 (David): for every starred beach this phone has opened, not just the last one. Tides come from the saved plan (predictions, good for a week);
   the drop direction follows the wind, so it's only shown for 8 h after that beach was opened. */
var PDK='sl_pdrop';
function plLine(name){var A=plAll()[name],D={},x=[],n=Date.now();try{D=JSON.parse(localStorage.getItem(PDK)||'{}');}catch(e){}
  if(D[name]&&D[name].d&&n-D[name].t<8*36e5)x.push('drop '+D[name].d);
  if(A&&A.t&&A.t.f){var up=A.t.f.filter(function(p){return p[0]>n;}).slice(0,3);if(up.length===3)x.push('tides '+up.map(function(p){return (p[1]==='H'?'high ':'low ')+new Date(p[0]).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});}).join(', '));}
  return x.join(' · ');}
function plPush(){try{var C=window.Capacitor,Pf=C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.Preferences;if(!Pf)return Promise.resolve();
  return Pf.get({key:'sl_last'}).then(function(r){var s=r&&r.value?JSON.parse(r.value):null;if(!s||!s.mine)return;var ch=0;s.mine.forEach(function(b){if(!b)return;var l=plLine(b.n),w=String(b.wd||'').split(' · ')[0]+(l?' · '+l:'');if(w!==b.wd){b.wd=w;ch=1;}});
    if(ch)return Pf.set({key:'sl_last',value:JSON.stringify(s)});}).catch(function(){});}catch(e){return Promise.resolve();}}
/* "NE", or "straight out (E)", from Drop Assist's aim line */
function plAim(el){var x=el&&el.textContent||'',m=/straight out \(([NSEW]{1,3})\)/.exec(x);if(m)return 'straight out ('+m[1]+')';m=/Aim your drop\s+([NSEW]{1,3})\b/.exec(x);return m?m[1]:null;}
/* ===== Dec 27 2026 (David: "what about your favorited ones update when you open the app"): once the beach on screen is done, quietly refresh wind, waves, tides and the
   drop direction for the other starred beaches (max 5), one at a time, about 20 KB each, at most every 2 h. Waits when the signal is weak. plDrop is the same math as Drop
   Assist (#sldrop embed: render/tidalCurrent). If that embed's math changes, change it here too; it was checked beach by beach against the page. ===== */
var CDS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
var BAYB=[[36.93,39.6,-77.1,-75.85],[38.77,39.6,-75.6,-75.11],[38.95,39.6,-75.3,-74.94],[40.82,41.35,-73.8,-71.85],[41.73,42.05,-70.65,-70.02],[41.45,41.85,-71.5,-71.2],[41.4,41.75,-71.0,-70.62],[35.95,36.5,-77.1,-75.85],[35.5,35.95,-77.1,-75.64],[34.7,35.5,-77.1,-75.8],[25.35,25.9,-80.35,-80.17]];
function plMath(face,w,g,tc){var R=Math.PI/180,N=function(d){return ((d%360)+360)%360;},sd=function(a,b){var d=N(a-b);return d>180?d-360:d;},card=function(d){return CDS[Math.round(N(d)/22.5)%16];};
  var ci=CDS.indexOf(String(w&&w.dir||'').trim().toUpperCase()),m=String(w&&w.spd||'').match(/\d+/g),sp=m?{lo:Math.min.apply(null,m.map(Number)),hi:Math.max.apply(null,m.map(Number))}:null;
  var from=g&&g.dir!==null?g.dir:ci<0?null:ci*22.5,spd=g&&g.spd!==null?g.spd:sp?(sp.lo+sp.hi)/2:null,so='straight out ('+card(face)+')';
  if(from===null||spd===null)return null;if(spd<2)return so;
  var along=spd*Math.abs(Math.sin(sd(from,face)*R)),on=tc&&tc.spd>=0.3,cd=on?tc.spd*12*Math.max(0.4,Math.abs(Math.sin(sd(tc.dir,face)*R))):0;
  var F=cd>along?N(tc.dir+180):from,fd=sd(F,face),ax=Math.abs(fd)<=95?fd:sd(F+180,face),off=Math.max(-45,Math.min(45,ax));
  return Math.round(Math.abs(off))<5?so:card(face+off);}
function plCur(b,surf){var S=null;try{S=JSON.parse(sessionStorage.getItem('sldrop_cs')||'null');}catch(e){}if(!S||!S.length)return Promise.reject(new Error('no list'));
  var bay=BAYB.some(function(q){return b.lat>=q[0]&&b.lat<=q[1]&&b.lon>=q[2]&&b.lon<=q[3];}),best=null,bd=99;S.forEach(function(x){var d=km(b.lat,b.lon,x[2],x[3]);if(d<bd){bd=d;best=x;}});
  if(!best||bd>=8)return Promise.resolve(null);
  return (bd<3.5||bay?Promise.resolve(false):surf()).then(function(has){if(bd>=3.5&&!bay&&has)return null;
    var z=function(n){return (n<10?'0':'')+n;},q=new Date(Date.now()-8*36e5),bg=q.getFullYear()+z(q.getMonth()+1)+z(q.getDate())+' '+z(q.getHours())+':'+z(q.getMinutes());
    var get=function(bin){return getJSON('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=currents_predictions&application=SharkLeash&interval=MAX_SLACK&units=english&time_zone=lst_ldt&format=json&range=26&station='+best[0]+(bin?'&bin='+bin:'')+'&begin_date='+encodeURIComponent(bg)).then(function(j){var c=j.current_predictions&&j.current_predictions.cp;if(!c||!c.length)throw new Error('none');return c;});};
    return (best[4]?get(best[4]).catch(function(){return get('');}):get('').catch(function(){return get('1');})).then(function(cp){
      var ev=cp.map(function(e){var ty=String(e.Type||e.type||'').toLowerCase(),p=String(e.Time||e.time).split(/[- :T]/);return {t:new Date(+p[0],p[1]-1,+p[2],+p[3],+p[4]),ty:ty.indexOf('flood')>=0?'flood':ty.indexOf('ebb')>=0?'ebb':'slack',v:Math.abs(+(e.Velocity_Major!==undefined?e.Velocity_Major:e.velocity)||0),fd:+(e.meanFloodDir!==undefined?e.meanFloodDir:NaN),ed:+(e.meanEbbDir!==undefined?e.meanEbbDir:NaN)};});
      var now=new Date(),i=0;while(i<ev.length&&ev[i].t<=now)i++;var a=ev[i-1],c=ev[i];if(!a||!c)return null;var ty=a.ty!=='slack'?a.ty:c.ty;if(ty==='slack')return null;
      var V=a.ty!=='slack'?a.v:c.v,f=(now-a.t)/(c.t-a.t),dir=ty==='flood'?a.fd||c.fd:a.ed||c.ed;if(isNaN(dir))return null;
      return {spd:a.ty==='slack'?V*Math.sin(f*Math.PI/2):V*Math.cos(f*Math.PI/2),dir:dir};});});}
/* everything for one beach. drop is null when it can't be worked out exactly: better none than a wrong one */
function plFetch(b){var nm=b.name+', '+b.state;return wind(b.lat,b.lon).catch(function(e){if(/^4\d\d$/.test(e&&e.message))return null;/* no NWS forecast at this spot (Crescent Beach FL, a few islands): tides only */throw e;}).then(function(w){
  if(!w)return tides(nearest(b.lat,b.lon,nm)[0]).catch(function(){return null;}).then(function(t){return {name:nm,w:null,t:t,v:null,drop:null};});
  return Promise.all([tides(nearest(b.lat,b.lon,nm)[0]).catch(function(){return null;}),waves(b.lat,b.lon,w.grid),getJSON(w.grid,{slmc:1,headers:{Accept:'application/geo+json'}}).then(function(j){var P=j.properties,at=function(x){return x&&x.values?waveAt(x.values,Date.now()):null;},k=/km_h/.test((P.windSpeed||{}).uom||''),v=at(P.windSpeed);return {dir:at(P.windDirection),spd:v===null?null:k?v*0.621:v};})]).then(function(a){
    return (typeof b.faces==='number'&&!banOn(b)?plCur(b,function(){return Promise.resolve(!!(a[1]&&a[1].now!=null));}).then(function(tc){return plMath(b.faces,w,a[2],tc);}).catch(function(){return null;}):Promise.resolve(null)).then(function(d){return {name:nm,w:w,t:a[0],v:a[1],drop:d};});});});}
var plBusy=0;function plFavRefresh(slow){if(plBusy)return;plBusy=1;var fresh=2*36e5;
  var wait=function(ms){return new Promise(function(ok){setTimeout(ok,ms);});},cap=function(p){return Promise.race([p,wait(20000).then(function(){throw new Error('slow');})]);};
  wait(slow?45000:8000).then(function go(){
    if(document.hidden||navigator.onLine===false)return;var D={};try{D=JSON.parse(localStorage.getItem(PDK)||'{}');}catch(e){}
    var n=plFavs().slice(0,5).filter(function(k){return !(D[k]&&Date.now()-(D[k].t||0)<fresh);})[0];if(!n)return;
    var b=(FC_BEACH||[]).filter(function(x){return x.name+', '+x.state===n;})[0];if(!b)return;
    return cap(plFetch(b)).then(function(r){plSave(n,r.w,r.t,r.v);var D={};try{D=JSON.parse(localStorage.getItem(PDK)||'{}');}catch(e){}D[n]={t:Date.now(),d:r.drop};try{localStorage.setItem(PDK,JSON.stringify(D));}catch(e){}return plPush();}).then(function(){return wait(1500);}).then(go);
  }).catch(function(){}).then(function(){plBusy=0;});}
/* app left open: signal comes back, or the phone is picked up again. Anything under 2 h old is skipped */
window.addEventListener('online',function(){plFavRefresh(false);});document.addEventListener('visibilitychange',function(){if(!document.hidden&&READY)plFavRefresh(false);});
function plApp(){setTimeout(plPush,800);/* right away: opening the page just rewrote that list without the plans */
  setTimeout(function(){try{var L=window.SLMC_LAST,ab=plAim(out.querySelector('.sldp .aim'));if(!L||!L.beach)return;var D={};try{D=JSON.parse(localStorage.getItem(PDK)||'{}');}catch(e){}
    if(ab)D[L.beach]={t:Date.now(),d:ab};else delete D[L.beach];Object.keys(D).forEach(function(k){if(Date.now()-D[k].t>864e5)delete D[k];});localStorage.setItem(PDK,JSON.stringify(D));}catch(e){}plPush();},5000);}
}
function setup(){
if(!ROOT||!ROOT.parentNode)return;
var all=document.querySelectorAll('[id="slmc"]');
for(var i=0;i<all.length;i++){if(all[i]!==ROOT&&all[i].parentNode)all[i].parentNode.removeChild(all[i]);}
var oldSel=ROOT.querySelector('#slmc-spot'),oldLoc=ROOT.querySelector('#slmc-loc'),oldSt=ROOT.querySelector('#slmc-st'),keep=oldSel?oldSel.value:'';
stSel=oldSt.cloneNode(false);oldSt.parentNode.replaceChild(stSel,oldSt);
sel=oldSel.cloneNode(false);oldSel.parentNode.replaceChild(sel,oldSel);
var loc=oldLoc.cloneNode(false);loc.innerHTML=oldLoc.innerHTML;oldLoc.parentNode.replaceChild(loc,oldLoc);
out=ROOT.querySelector('#slmc-out');
stSel.innerHTML='<option value="">…or pick a state</option>';
STATES.forEach(function(k){var o=document.createElement('option');o.value=k;o.textContent=STN[k]||k;stSel.appendChild(o);});
fillSpots('');
stSel.addEventListener('change',function(){fillSpots(stSel.value);if(stSel.value&&window.gtag)gtag('event','state_pick',{state:stSel.value});});
/* ===== Use my location: when it fails, show this phone's own fix-it steps, plus a way to pick from the list instead ===== */
function locPlat(){var u=navigator.userAgent||'';if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))return /CriOS/.test(u)?'ios-chrome':'ios';if(/Android/.test(u))return /SamsungBrowser/.test(u)?'android-samsung':'android';return 'desktop';}
function locEvt(r){try{if(window.gtag)gtag('event','location_result',{result:r,platform:locPlat()});}catch(e){}}
function locHelp(code){
  if(!document.getElementById('slmc-lch-css')){var c=document.createElement('style');c.id='slmc-lch-css';
    c.textContent='#slmc .lch{padding:14px 16px;border:1px solid rgba(255,138,138,.45);border-radius:16px;background:rgba(255,43,43,.07)}'
      +'#slmc .lch ol{margin:6px 0 12px;padding:0 0 0 20px}#slmc .lch li{margin:0 0 6px;font-size:14px;font-weight:600;color:rgba(255,255,255,.88);line-height:1.4}#slmc .lch li b{color:#fff}'
      +'#slmc .lch .lcp{width:100%;min-height:46px;font-size:15px;border-radius:12px;background:rgba(110,231,255,.12);border:1px solid rgba(110,231,255,.55);color:#6ee7ff;cursor:pointer}';
    document.head.appendChild(c);}
  var pf=locPlat(),k=code===1?'denied':code===3?'timeout':code===0?'unsupported':'unavailable';locEvt(k);
  var on={ios:'Open the <b>Settings</b> app → <b>Privacy &amp; Security</b> → <b>Location Services</b> and make sure it’s <b>On</b>.',
    'ios-chrome':'Open the <b>Settings</b> app → <b>Privacy &amp; Security</b> → <b>Location Services</b> and make sure it’s <b>On</b>.',
    android:'Swipe down from the top of the screen and make sure <b>Location</b> is <b>on</b>.','android-samsung':'Swipe down from the top of the screen and make sure <b>Location</b> is <b>on</b>.',
    desktop:'Make sure location is turned on for your computer.'}[pf];
  var allow={ios:'In that same screen, scroll down to <b>Safari Websites</b> and choose <b>While Using the App</b>.',
    'ios-chrome':'Go back to <b>Settings</b>, scroll down to <b>Chrome</b> → <b>Location</b> → <b>While Using the App</b>.',
    android:'In Chrome, tap the icon just left of the web address → <b>Permissions</b> (or <b>Site settings</b>) → <b>Location</b> → <b>Allow</b>.',
    'android-samsung':'In Samsung Internet, tap the lock icon by the web address → <b>Permissions</b> → turn on <b>Location</b>.',
    desktop:'Click the icon just left of the web address (a lock or sliders) and set <b>Location</b> to <b>Allow</b>.'}[pf];
  var tp=pf==='desktop'?'click':'tap',again='Reload this page and '+tp+' <b>Use my location</b> again'+(pf==='ios'?'. Tap <b>Allow</b> when Safari asks.':'.');
  var head={denied:'Location is turned off for this site.',timeout:'Your phone couldn’t find its location in time.',unavailable:'Your phone couldn’t find its location.',unsupported:'This browser can’t share its location.'}[k];
  var steps=k==='denied'?[on,allow,again]:k==='timeout'?['Step outside or away from tall buildings.',(pf==='desktop'?'Click':'Tap')+' <b>Use my location</b> again.']:k==='unavailable'?[on,(pf==='desktop'?'Click':'Tap')+' <b>Use my location</b> again.']:[];
  out.innerHTML='<div class="lch"><p class="msg err" style="margin:0 0 4px;padding:0"><b>'+head+'</b>'+(steps.length?' Here’s how to fix it:':'')+'</p>'
    +(steps.length?'<ol>'+steps.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ol>':'')
    +'<button type="button" class="lcp">Or pick your beach from the list →</button></div>';
  var b=out.querySelector('.lcp');if(b)b.onclick=function(){locEvt('picked_instead');stSel.scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(function(){try{stSel.focus();if(stSel.showPicker)stSel.showPicker();}catch(e){}},450);};}
loc.addEventListener('click',function(){
if(!navigator.geolocation){locHelp(0);return;}
out.innerHTML='<p class="msg"><i class="sp"></i>Finding you…</p>';
navigator.geolocation.getCurrentPosition(function(p){locEvt('ok');slFixSet(p);sel.value='';SRC='gps';NOMEM=false;run(p.coords.latitude,p.coords.longitude);},function(e){locHelp(e&&e.code||2);},{enableHighAccuracy:false,timeout:15000,maximumAge:300000});
});
sel.addEventListener('change',function(){if(sel.value==='')return;var s=SPOTS[+sel.value];SRC='list';NOMEM=false;memBeach(s[0]);run(s[1],s[2],s[0]);});
}
/* ===== Trip-planner view: a link with ?view=trip (charter partners) sets how the page starts for a FIRST-time visitor:
   drone drop helper, catch stamp, FAQ and "help this app" start folded (the folding embed reads "sl_col"), Past Years starts open.
   It only fills in what this phone hasn't chosen yet, so anything the visitor opens or closes stays their choice. Nothing is removed. ===== */
var TRIP=/[?&]view=trip(&|$)/.test(location.search);
(function(){if(!TRIP)return;try{
  if(!localStorage.getItem('sl_col'))localStorage.setItem('sl_col',JSON.stringify({sldrop:1,slcs:1,slfaq:1,slgrow:1,slbb:0}));
  if(localStorage.getItem('slmc_past_open')==null)localStorage.setItem('slmc_past_open','1');}catch(e){}
  try{var go=function(){if(window.gtag)gtag('event','trip_view',{source:(location.search.match(/[?&]utm_source=([^&]+)/)||[])[1]||'direct'});else setTimeout(go,500);};go();}catch(e){}})();
/* ===== Where the beach list and tide stations live. Change only these lines if the repo moves. ===== */
var DATA_URL="https://sharkleashdevelopment.github.io/sharkleash-data/shark-data.json";
var STATIONS_URL="https://sharkleashdevelopment.github.io/sharkleash-data/tide-stations.json";
var READY=false,PENDING=null;
function afterLoad(){setup();var L=window.SLMC_LAST;if(L&&L.lat!=null){syncPicker(L.lat,L.lon,L.w&&L.w.state);return;}if(/Pulling|Finding/.test(out.textContent))return;
  /* a link can open on one beach: ?beach=<id from shark-data.json>, e.g. a charter's link ?view=trip&beach=pensacola-beach-fl */
  var lk=(location.search.match(/[?&]beach=([a-z0-9-]+)/)||[])[1];
  if(lk){var bx=null;FC_BEACH.forEach(function(x){if(x.id===lk)bx=x;});if(bx){var nm=bx.name+', '+bx.state;for(var li=0;li<SPOTS.length;li++)if(SPOTS[li][0]===nm){var ls=SPOTS[li],lst=spotSt(ls);stSel.value=lst;fillSpots(lst,String(li));SRC='link';NOMEM=false;memBeach(nm);
    try{if(window.gtag)gtag('event','beach_link_open',{beach:nm,trip:TRIP?1:0});}catch(x){}run(ls[1],ls[2],ls[0]);return;}}}
  var bi=lastBeach();if(bi>-1){var s=SPOTS[bi],st=spotSt(s);stSel.value=st;fillSpots(st,String(bi));SRC='saved';NOMEM=false;run(s[1],s[2],s[0]);return;}
  firstOpen();}
/* Dec 26 2026 (David: "do the nearest beach... if they've already opened the app before, open the last one they opened"): returning visitors already
   open their last beach above. First-timers used to land on an empty "pick a beach" box (only 37% ever saw a beach). Now:
   1) location already allowed for the site -> nearest beach, no permission pop-up;
   2) otherwise -> tonight's top Drop Score on their coast (guessed from the phone's time zone), with a one-line nudge to check their own beach.
   Case 2 isn't remembered, so the next visit tries again; any beach they pick is remembered as usual. */
function firstOpen(){
  var wait='<p class="msg">Finding a beach for you…</p>';out.innerHTML=wait;
  var bail=function(){if(out.innerHTML===wait)out.innerHTML='<p class="msg">Tap <b>Use my location</b> on the beach, or pick a state and beach.</p>';};
  slFix().then(function(fx){
    if(fx&&SPOTS.length){var bi=-1,bd=1e9;SPOTS.forEach(function(s,i){var d=km(fx.lat,fx.lon,s[1],s[2]);if(d<bd){bd=d;bi=i;}});
      if(bi>-1&&bd<400){var s=SPOTS[bi],st=spotSt(s);stSel.value=st;fillSpots(st,String(bi));SRC='first_near';NOMEM=false;memBeach(s[0]);
        try{if(window.gtag)gtag('event','first_open_auto',{mode:'nearest',beach:s[0]});}catch(e){}run(s[1],s[2],s[0]);return;}}
    return fcBB().then(function(bb){
      var list=bb&&bb.beaches||[];if(!list.length){bail();return;}
      var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}
      var GULF=['TX','LA','MS','AL','FL'],EAST=['FL','GA','SC','NC','VA','MD','DE','NJ','NY'];
      var want=/Chicago|Indiana\/(Knox|Tell_City)|Menominee|North_Dakota|Matamoros|Monterrey|Merida/.test(tz)?GULF:/New_York|Detroit|Indiana|Kentucky|Toronto|Nassau/.test(tz)?EAST:null;
      var best=null;list.forEach(function(b){if(b.score==null||b.flag)return;var m=/,\s*([A-Z]{2})$/.exec(b.name||'');var st=m?m[1]:'';if(want&&want.indexOf(st)<0)return;if(want&&st==='FL'){var lo=null;for(var k=0;k<SPOTS.length;k++)if(SPOTS[k][0]===b.name){lo=+SPOTS[k][2];break;}if(lo==null||(want===GULF?lo>-81.55:lo<-81.55))return;}if(!best||b.score>best.score)best=b;});
      if(!best){bail();return;}
      var bi=-1;for(var i=0;i<SPOTS.length;i++)if(SPOTS[i][0]===best.name){bi=i;break;}
      if(bi<0){bail();return;}
      var s=SPOTS[bi],st=spotSt(s);stSel.value=st;fillSpots(st,String(bi));SRC='first_top';NOMEM=true;
      var n=document.getElementById('slmc-first');if(!n){n=document.createElement('p');n.id='slmc-first';n.className='small';n.style.cssText='margin:0 0 10px;padding:10px 14px;border-radius:12px;background:rgba(255,176,32,.12);border:1px solid rgba(255,176,32,.45);color:#ffd27a';out.parentNode.insertBefore(n,out);}
      n.innerHTML='Showing tonight\u2019s top Drop Score'+(want?' on your coast':'')+': <b>'+esc(best.name)+'</b>. Tap <b>Check my beach</b> up top for yours.';
      try{if(window.gtag)gtag('event','first_open_auto',{mode:'top',beach:best.name,coast:want===GULF?'gulf':want===EAST?'east':'all'});}catch(e){}
      run(s[1],s[2],s[0]);});
  }).catch(bail);}
window.slmcRun=function(a,b,lb,o){if(!READY){PENDING=[a,b,lb,o];return;}SRC=o&&o.src?o.src:'map';NOMEM=!!(o&&o.noMem);if(sel)sel.value='';if(lb){syncPicker(a,b,'');run(a,b,lb);}else run(a,b,null,1);};
window.slmcStates=STATES;
/* NOAA's national tide-station list (about 3,400 stations) used to be downloaded on every open, and the page waited for it. Now a trimmed copy stays on the phone for 30 days */
var GSK='sl_gst';function noaaStations(){var c=null;try{c=JSON.parse(localStorage.getItem(GSK)||'null');}catch(e){}
  var un=function(a){return {stations:a.map(function(x){return {id:x[0],name:x[1],lat:x[2],lng:x[3]};})};};
  if(c&&c.d&&c.d.length>500&&Date.now()-c.t<30*864e5)return Promise.resolve(un(c.d));
  var p=getJSON('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions').then(function(j){
    var a=(j.stations||[]).filter(function(x){return +x.lat>=24&&+x.lat<=45.5&&+x.lng>=-98&&+x.lng<=-66;}).map(function(x){return [x.id,x.name,+(+x.lat).toFixed(4),+(+x.lng).toFixed(4)];});
    if(a.length>500)try{localStorage.setItem(GSK,JSON.stringify({t:Date.now(),d:a}));}catch(e){}return un(a);}).catch(function(){return c&&c.d?un(c.d):null;});
  return Promise.race([p,new Promise(function(ok){setTimeout(function(){ok(c&&c.d?un(c.d):null);},4000);})]);}/* late: listed beaches have their own station in tide-stations.json */
Promise.all([orSaved(getJSON(DATA_URL,{cache:'no-cache'}),DATA_URL,5000),orSaved(getJSON(STATIONS_URL),STATIONS_URL,5000),noaaStations()]).then(function(r){
  FC_REG=r[0].speciesByRegion||{};FC_BAIT=r[0].baitByRegion||{};FC_STATES=r[0].states||[];
  /* Gulf tide stations come live from NOAA (Florida's Gulf side west to Texas) */
  ST_LIST=r[1].stations.slice();if(r[2]&&r[2].stations){var hv={};ST_LIST.forEach(function(s){hv[String(s[0])]=1;});r[2].stations.forEach(function(x){var la=+x.lat,lo=+x.lng;if(!hv[String(x.id)]&&la>=24&&la<=45.5&&lo>=-98&&lo<=-66)ST_NOAA.push([String(x.id),x.name,la,lo]);});}
  if(r[2]&&r[2].stations){r[2].stations.forEach(function(x){var la=+x.lat,lo=+x.lng;if(la<31.5&&la>25.3&&lo>-98&&(lo<-82.5||(lo<-81.65&&la<28.5)))r[1].stations.push([x.id,x.name,la,lo]);});}
  r[0].beaches.forEach(function(b){SPOTS.push([b.name+', '+b.state,b.lat,b.lon]);});FC_SPM=r[0].speciesByMonth||{};FC_BEACH=r[0].beaches;
  r[1].stations.forEach(function(s){ST.push(s);});if(r[1].beaches)Object.keys(r[1].beaches).forEach(function(k){var b=r[1].beaches[k];if(b&&b.id)ST_BEACH[k]=[String(b.id),b.name,+b.lat,+b.lon];});
  SPOTS.forEach(function(s){var k=spotSt(s);if(k&&STATES.indexOf(k)<0)STATES.push(k);});
  READY=true;setup();
  /* Dec 27 2026: any slow third party (NOAA's ERDDAP buoy server took 21 s) holds back window 'load', and the first beach waited for it. Now: load or 1.5 s, whichever is first */
  var wentOnce=0,once=function(){if(wentOnce)return;wentOnce=1;afterLoad();};
  if(document.readyState==='complete')once();else{window.addEventListener('load',once);setTimeout(once,1500);}
  if(PENDING){var p=PENDING;PENDING=null;window.slmcRun(p[0],p[1],p[2],p[3]);}
}).catch(function(){var o=document.getElementById('slmc-out');if(o)o.innerHTML='<p class="msg err">Couldn\'t load the beach list right now. Refresh the page to try again.</p>';});
/* ===== Dec 4 2026: Top 5 cards (#slbb, its own Webflow embed) still print the old point maxes. Until that embed is next edited,
   relabel them here: sharks /25 (was /15; /35 without bait data), temp /10 (was /20), and add the no-target-sharks cap to the intro. ===== */
(function(){function fix(){var root=document.getElementById('slbb');if(!root)return;
  var sub=root.querySelector('.sub');if(sub&&sub.textContent.indexOf('caps it at 50')<0&&sub.textContent.indexOf('caps it at 40.')>=0)
    sub.innerHTML=sub.innerHTML.replace('caps it at 40.','caps it at 40. No target sharks running (blacktip, spinner, bull, tiger, lemon, hammerheads, sandbar, sand tiger, nurse) caps it at 50.');
  root.querySelectorAll('.det').forEach(function(d){var t=d.textContent;if(!/wind \d+\/25 · sharks/.test(t)||/temp \d+\/10/.test(t))return;var tv=/temp (\d+)\//.exec(t);if(!tv||+tv[1]>10)return;/* old-formula numbers (before the job's first Dec 4 run): leave as is */
    d.textContent=t.replace(/sharks (\d+)\/15 · bait/,'sharks $1/25 · bait').replace(/sharks (\d+)\/25 · temp/,'sharks $1/35 · temp').replace(/temp (\d+)\/20/,'temp $1/10');});}
  var T=null;function soon(){clearTimeout(T);T=setTimeout(fix,150);}
  function watch(){var r=document.getElementById('slbb');if(!r){if(document.readyState!=='complete')setTimeout(watch,800);return;}fix();if(window.MutationObserver)new MutationObserver(soon).observe(r,{childList:true,subtree:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();})();
/* ===== Dec 5 2026: Beach mode link right under the beach name (the full Beach mode box sits far down the page) ===== */
window.addEventListener('slmc:conditions',function(){setTimeout(function(){try{
  var L=window.SLMC_LAST,out=document.getElementById('slmc-out'),old=document.getElementById('slbm-top');if(old)old.remove();
  if(!L||!L.beach||!out)return;var w=out.querySelector('.where');if(!w)return;
  var a=document.createElement('a');a.id='slbm-top';a.href='/beach?b='+encodeURIComponent(L.beach);a.textContent='📶 Beach mode · works on one bar';
  a.style.cssText='display:inline-block;margin:0 0 10px;padding:7px 12px;border-radius:999px;border:1px solid rgba(110,231,255,.5);color:#6ee7ff;font-weight:800;font-size:13px;text-decoration:none';
  a.addEventListener('click',function(){try{if(window.gtag)gtag('event','beach_mode_click',{from:'top',beach:L.beach});}catch(x){}});
  w.parentNode.insertBefore(a,w.nextSibling);}catch(e){}},200);});
/* ===== Version badge + What's new (changelog.json in sharkleash-data; edit that file to announce updates, no code change) ===== */
var CHANGELOG_URL="https://sharkleashdevelopment.github.io/sharkleash-data/changelog.json";
(function(){
  if(!ROOT||ROOT.querySelector('.slv'))return;
  var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var fd=function(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');return m?MO[+m[2]-1]+' '+(+m[3]):esc(d||'');};
  var st=document.createElement('style');
  st.textContent='#slmc .slv{position:relative;display:inline-block;margin:0 0 12px 8px;vertical-align:top}'
    +'#slmc .slv>button{min-height:0;padding:7px 12px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.04em;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.22);color:rgba(255,255,255,.85);cursor:pointer;display:inline-flex;align-items:center;gap:6px}'
    +'#slmc .slv>button:hover{border-color:#6ee7ff;color:#fff}'
    +'#slmc .slv .dot{display:inline-block;background:#ff2b2b;color:#fff;border-radius:999px;padding:1px 6px;font-size:10px;font-weight:900;letter-spacing:.06em}'
    +'#slmc .slvp{position:absolute;left:0;top:calc(100% + 6px);z-index:50;width:min(340px,86vw);max-height:60vh;overflow:auto;background:#061923;border:1px solid rgba(110,231,255,.45);border-radius:14px;padding:12px 14px;box-shadow:0 18px 44px rgba(0,0,0,.55);text-align:left}'
    +'#slmc .slvp h5{margin:0 0 8px;font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#6ee7ff}'
    +'#slmc .slvp b{display:block;margin:10px 0 4px;font-size:12px;font-weight:900;color:#ff4444;text-transform:uppercase;letter-spacing:.08em}'
    +'#slmc .slvp ul{margin:0;padding:0 0 0 16px}#slmc .slvp li{margin:0 0 4px;font-size:13px;font-weight:600;color:rgba(255,255,255,.85);line-height:1.35}';
  document.head.appendChild(st);
  getJSON(CHANGELOG_URL,{cache:'no-cache'}).then(function(c){
    if(!c||!c.version)return;
    var seen=null;try{seen=localStorage.getItem('slmc_seen_ver');}catch(e){}
    var isNew=seen!==String(c.version);
    var w=document.createElement('span');w.className='slv';
    w.innerHTML='<button type="button" aria-expanded="false">v'+esc(c.version)+' · Updated '+fd(c.date)+(isNew?' <span class="dot">NEW</span>':'')+' · What’s new ›</button>';
    var ups=(c.updates||[]).slice(0,5);
    var p=document.createElement('div');p.className='slvp';p.style.display='none';
    p.innerHTML='<h5>What’s new</h5>'+ups.map(function(u){return '<b>'+fd(u.date)+'</b><ul>'+(u.notes||[]).map(function(n){return '<li>'+esc(n)+'</li>';}).join('')+'</ul>';}).join('');
    w.appendChild(p);
    var eb=ROOT.querySelector('.eyebrow');if(eb&&eb.parentNode)eb.parentNode.insertBefore(w,eb.nextSibling);else ROOT.insertBefore(w,ROOT.firstChild);
    var btn=w.querySelector('button');
    btn.addEventListener('click',function(e){e.stopPropagation();var o=p.style.display==='none';p.style.display=o?'':'none';btn.setAttribute('aria-expanded',o);
      if(o){try{localStorage.setItem('slmc_seen_ver',String(c.version));}catch(err){}var d=btn.querySelector('.dot');if(d)d.remove();if(window.gtag)gtag('event','whats_new_open',{version:String(c.version)});}});
    document.addEventListener('click',function(e){if(p.style.display!=='none'&&!w.contains(e.target)){p.style.display='none';btn.setAttribute('aria-expanded','false');}});
    /* the footer's old version tag follows the badge */
    var ft=ROOT.querySelector('.foot span');if(ft&&/^v\d+$/.test(ft.textContent.trim()))ft.textContent='v'+c.version;
  }).catch(function(){});
})();
/* ===== "Share this beach" (its own embed) shares tonight's numbers instead of a generic line. Only touches shares titled "SharkLeash: <beach>" for the beach on screen. ===== */
function shareLine(){var L=window.SLMC_LAST;if(!L||!L.beach||BAN_NOW)return null;var nm=String(L.beach).replace(/,\s*[A-Z]{2}$/,''),p=[];
  var when='tonight';
  if(L.ds!=null)p.push('Drop Score '+L.ds);
  if(L.w&&L.w.dir&&L.w.spd)p.push(L.w.dir+' '+String(L.w.spd).replace(/\s*mph/i,'')+' mph');
  if(L.wv&&L.wv.now!=null)p.push(ftTxt(L.wv.now)+' ft surf');
  if(L.wt&&L.wt.f!=null)p.push(Math.round(L.wt.f)+'°F water');
  /* the tide turn inside the evening window the score covers (a high tide first); none in the window = no tide in the message */
  var w0=eveNext(L.lat,L.lon)||Date.now(),w1=w0+6*36e5;
  if(w0>Date.now()&&new Date(w0).toDateString()!==new Date().toDateString())when='tomorrow night';
  var tw=((L.t&&L.t.all)||[]).filter(function(e){var x=e.date.getTime();return x>=w0&&x<=w1;}),tc=tw.filter(function(e){return e.type==='H';})[0]||tw[0];
  if(tc)p.push((tc.type==='H'?'high':'low')+' tide '+tc.t);
  if(!p.length)return null;
  return nm+' '+when+': '+p.join(' · ')+' 🦈 Free shark fishing conditions + the local rules:';}
(function(){if(!navigator.share||navigator.__slShare)return;var orig=navigator.share.bind(navigator);
  try{navigator.share=function(d){try{var L=window.SLMC_LAST;if(d&&L&&L.beach&&String(d.title||'')==='SharkLeash: '+L.beach){var t=shareLine();if(t){d=Object.assign({},d,{text:t});if(window.gtag)gtag('event','share_numbers',{beach:L.beach});}}}catch(e){}return orig(d);};navigator.__slShare=1;}catch(e){}})();
document.addEventListener('click',function(e){if(!e.target.closest||!e.target.closest('#slmc-map'))return;var m=$('slm-map');if(!m)return;m.scrollIntoView({behavior:'smooth',block:'center'});if(window.gtag)gtag('event','map_pick_click');});
window.addEventListener('load',function(){if(!$('slm-map')){var mb=$('slmc-map');if(mb)mb.style.display='none';}});
/* ===== Next-visit trip question: "Did you fish last night?" =====
   Rebuilt Dec 29 2026 (David: "it's a little confusing because I never said I was fishing yesterday"). It used to assume anyone who looked at a
   beach had fished it, and its X meant "ask me later", so it kept coming back. Now, from 5 AM the morning after someone checked a beach
   (noon to 3 AM), until that next night starts being checked:
   1. asks "Did you fish last night?" with equal Yes and No buttons;
   2. Yes: which beach (the ones they looked at, or another), then how it went. One tap files the report under that night (night_of; Apps Script v13)
      with that night's saved conditions, or the Drop Score history for a beach they hadn't looked at;
   3. No or the X ends it for that night. Left alone, it shows at most twice;
   4. three No / X nights in a row: quiet for two weeks. The trip box on the page is always there.
   Skipped if a trip report was already sent for that night. Same privacy as the trip form: beach name only. */
(function(){
var K='sl_lastcheck',KL='sl_checks',D='sl_tripask',M='sl_tripmute',MAXSHOW=2,QUIET=3,QUIET_MS=14*864e5,LBL={landed:'Landed one',lost:'Hooked, lost it',no:'No bites',rig_broke:'Rig broke'};
var PAST='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/past/';
function pad(n){return ('0'+n).slice(-2);}
function nightKey(t){var d=new Date(t-12*3600e3);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
/* the night "last night" means right now: before noon it's the current noon-to-noon night, after noon the one before */
function lastNight(now){var h=new Date(now).getHours();if(h<5)return null;return nightKey(h<12?now:now-864e5);}
function jget(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function ev(n,p){try{if(window.gtag)gtag('event',n,p||{});}catch(e){}}
function h(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');}
function short(b){return String(b).replace(/,\s*[A-Z]{2}$/,'');}
window.addEventListener('slmc:conditions',function(){var c=window.SLMC_LAST;if(!c||!c.beach||c.fromMapSync)return;var hr=new Date().getHours();if(hr>=3&&hr<12)return;
  var w=c.w||{},s={b:c.beach,at:Date.now(),n:nightKey(Date.now()),ds:c.ds!=null?c.ds:null,cl:c.cl||null,wt:c.wt&&c.wt.f!=null?Math.round(c.wt.f):null,
    wv:c.wv&&c.wv.now!=null?Math.round(c.wv.now*2)/2:null,wind:String(w.spd||''),dir:String(w.dir||''),st:c.state||null};
  jset(K,s);
  var L=jget(KL);if(!L||L.n!==s.n||!Array.isArray(L.a))L={n:s.n,a:[]};L.a=[s].concat(L.a.filter(function(x){return x&&x.b!==s.b;})).slice(0,4);jset(KL,L);});
/* any trip report (the form below or this question) closes that night */
var rf=window.fetch;if(rf&&!window.__slTripHook){window.__slTripHook=1;window.fetch=function(u,o){try{if(typeof u==='string'&&u.indexOf('script.google.com/macros/s/')>=0&&o&&o.method==='POST'){var b=JSON.parse(o.body);if(b&&b.type==='session')jset(D,{n:b.night_of||nightKey(Date.now())});}}catch(e){}return rf.apply(this,arguments);};}
function ask(){var now=Date.now(),N=lastNight(now);if(!N||!REPORT_URL||!ROOT||document.getElementById('sltq'))return;
  var one=jget(K),L=jget(KL),seen=L&&L.n===N&&Array.isArray(L.a)&&L.a.length?L.a:one&&one.b&&one.n===N?[one]:null;if(!seen)return;
  var dn=jget(D)||{};if(dn.n===N)return;var mu=jget(M)||{};if(mu.until&&now<mu.until)return;
  var sh=dn.sn===N?dn.sh||0:0;if(sh>=MAXSHOW)return;jset(D,{n:dn.n,sn:N,sh:sh+1});
  var BTN='min-height:50px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#0f1c26;color:#fff;font:inherit;font-size:16px;font-weight:800;cursor:pointer;padding:6px 10px',GRID='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px';
  var LINK='display:block;margin:8px auto 0;background:none;border:none;color:rgba(255,255,255,.75);font:inherit;font-size:14px;font-weight:700;cursor:pointer;padding:10px;text-decoration:underline';
  var box=document.createElement('div'),yes=false,pick=null;box.id='sltq';box.setAttribute('role','dialog');box.setAttribute('aria-label','Did you fish last night?');
  box.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));width:calc(100% - 24px);max-width:520px;z-index:9998;box-sizing:border-box;padding:16px 16px 14px;border-radius:18px;border:1px solid rgba(110,231,255,.5);background:linear-gradient(135deg,#07202c,#1a0f14);box-shadow:0 12px 40px rgba(0,0,0,.6);color:#fff;font-family:-apple-system,Segoe UI,Arial,sans-serif';
  function b(v,t,x){return '<button type="button" data-v="'+v+'"'+(x||'')+' style="'+BTN+'">'+t+'</button>';}
  function draw(title,sub,body){box.innerHTML='<button type="button" data-v="close" aria-label="Close" style="position:absolute;top:2px;right:2px;width:44px;height:44px;background:none;border:none;color:rgba(255,255,255,.7);font-size:20px;line-height:1;cursor:pointer">✕</button><div style="font-size:19px;font-weight:900;line-height:1.25;padding-right:36px">'+title+'</div>'+
    (sub?'<div style="margin:4px 0 0;font-size:13.5px;line-height:1.4;color:rgba(255,255,255,.75)">'+sub+'</div>':'')+'<div style="margin-top:12px">'+body+'</div>';}
  function q1(){draw('🦈 Did you fish last night?','','<div style="'+GRID+'">'+b('yes','Yes')+b('nofish','No')+'</div>');}
  function q2(){draw('Which beach?','Beach name only, never your spot.','<div style="display:grid;gap:8px">'+seen.map(function(s,i){return b('beach',h(short(s.b)),' data-i="'+i+'"');}).join('')+'</div>'+(SPOTS.length?'<button type="button" data-v="other" style="'+LINK+'">A different beach</button>':''));}
  function qOther(){var by={},st=[],first=(seen[0].b.match(/,\s*([A-Z]{2})$/)||[])[1];SPOTS.forEach(function(s){var x=(s[0].match(/,\s*([A-Z]{2})$/)||[])[1]||'';if(!by[x]){by[x]=[];st.push(x);}by[x].push(s[0]);});
    st.sort(function(a,c){return a===first?-1:c===first?1:0;});
    draw('Which beach?','Beach name only, never your spot.','<select id="sltq-s" aria-label="Pick your beach" style="width:100%;min-height:50px;box-sizing:border-box;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:#0f1c26;color:#fff;font:inherit;font-size:16px;font-weight:700;padding:0 10px"><option value="">Pick your beach</option>'+
      st.map(function(x){return '<optgroup label="'+h(x)+'">'+by[x].slice().sort().map(function(n){return '<option value="'+h(n)+'">'+h(short(n))+'</option>';}).join('')+'</optgroup>';}).join('')+'</select>');
    var s=box.querySelector('select');s.addEventListener('change',function(){if(!s.value)return;var f=seen.filter(function(x){return x.b===s.value;})[0];if(f){pick=f;q3();return;}pick={b:s.value,st:(s.value.match(/,\s*([A-Z]{2})$/)||[])[1]||null,far:1};history1(pick);q3();});}
  /* a beach they hadn't looked at: that night's conditions come from the Drop Score history */
  function history1(p){var f=(FC_BEACH||[]).filter(function(x){return x.name+', '+x.state===p.b;})[0];if(!f)return;p.wait=fetch(PAST+encodeURIComponent(f.id)+'.json').then(function(r){return r.ok?r.json():null;}).then(function(j){var r=j&&j.days&&j.days[N];if(!Array.isArray(r))return;
    p.ds=r[0];p.wind=r[1]==null?'':Math.round(r[1])+' mph';p.dir=r[2]||'';p.wv=r[3]==null?null:Math.round(r[3]*2)/2;p.wt=r[4];}).catch(function(){});}
  function q3(){draw('How’d it go at '+h(short(pick.b))+'?','No bites counts too. Every night helps the Drop Score learn.','<div style="'+GRID+'">'+['landed','lost','no','rig_broke'].map(function(v){return b(v,LBL[v]);}).join('')+'</div>'+(seen.length===1&&!pick.far&&SPOTS.length?'<button type="button" data-v="other" style="'+LINK+'">I fished a different beach</button>':''));}
  function none(how){jset(D,{n:N});var c=(mu.c||0)+1;jset(M,c>=QUIET?{c:0,until:now+QUIET_MS}:{c:c});ev('trip_prompt_skip',{how:how});box.remove();}
  function send(v){var L=pick;jset(D,{n:N});
    var drone='';try{drone=localStorage.getItem('sldrop_drone')||'';}catch(x){}
    ev('trip_prompt_answer',{beach:L.b,outcome:v});box.innerHTML='<div style="font-size:16px;font-weight:800;color:#7ee787">Sending…</div>';
    function fin(t){box.innerHTML='<div style="font-size:16px;font-weight:800;color:#7ee787">'+t+'</div>'+(v==='landed'?'<a href="/shark-id" style="display:inline-block;margin-top:8px;color:#6ee7ff;font-weight:900">Identify your shark →</a>':'')+'<div style="margin-top:6px;font-size:13px;color:rgba(255,255,255,.7)">Reports like yours are how the Drop Score at '+h(short(L.b))+' gets more accurate.</div>';setTimeout(function(){if(box.parentNode)box.remove();},v==='landed'?20000:8000);}
    var late=new Promise(function(r){setTimeout(r,4000);});
    Promise.race([L.wait||Promise.resolve(),late]).then(function(){
      var body={type:'session',beach:L.b,value:v,device:clDevice(),app:SL_APP,night_of:N,f:{species:v==='landed'?'skipped':'n/a',held:'skipped',
        drop_score:L.ds!=null?L.ds:'none',clarity:L.cl||'none',water_f:L.wt!=null?L.wt:'none',waves_ft:L.wv!=null?L.wv:'none',wind:L.wind||'none',wind_dir:L.dir||'none',
        used_oz:'skipped',suggested_oz:'none',drop_yd:'skipped',deep10_yd:'none',drift_ok:'skipped',current:'none',sl_rig:v==='rig_broke'?'skipped':'n/a',drone:drone||'none',state:L.st||'unknown'}};
      var tk=clStore('sl_tester');if(tk)body.tester=tk;
      return fetch(REPORT_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)}).then(function(r){return r.json();})
        .then(function(j){fin(j&&j.queued?'Saved on your phone. It’ll post on its own when you have signal.':j&&j.ok?'Thanks! Logged: '+LBL[v].toLowerCase()+'. Tight lines.':j&&j.error==='already reported'?'Thanks! You already reported this beach.':'Thanks! (Couldn’t save it this time.)');})
        .catch(function(){try{var q=JSON.parse(localStorage.getItem('sl_q')||'[]');q.push({id:Date.now()+'_t',at:Date.now(),body:body});localStorage.setItem('sl_q',JSON.stringify(q));}catch(x){}fin('Thanks! Weak signal, so it’s saved on your phone and will send when you have signal.');});});}
  q1();document.body.appendChild(box);ev('trip_prompt_shown',{beach:seen[0].b,beaches:seen.length});
  box.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button');if(!t)return;var v=t.getAttribute('data-v');
    if(v==='close'){if(yes){box.remove();ev('trip_prompt_later',{});}else none('x');return;}
    if(v==='nofish'){none('no');return;}
    if(v==='yes'){yes=true;jset(M,{c:0});ev('trip_prompt_yes',{});if(seen.length===1){pick=seen[0];q3();}else q2();return;}
    if(v==='beach'){pick=seen[+t.getAttribute('data-i')];q3();return;}
    if(v==='other'){qOther();return;}
    if(LBL[v]&&pick)send(v);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(ask,600);});else setTimeout(ask,600);
})();
/* ===== "4 anglers checked Venice after your report" (the Waze thank-you) =====
   David, Dec 29 2026. Two halves:
   1. opening a listed beach tells the counter (Points script 1.5, beach_opens tab) once a night, with a random code made up for that one beach and
      replaced after 14 days. It isn't the phone's report code, so it can't be tied to a person, a report or other beaches;
   2. a phone that reported in the last 7 days asks how many others opened that beach since, and shows one line under the
      points strip: only at 2 or more, only when the number has grown, at most once a night. X closes it.
   "Checked", not "saw your report": all we know is they opened the beach. To turn it off, empty SEEN_URL. */
(function(){
var SEEN_URL='https://script.google.com/macros/s/AKfycbx8bkklh08F3kKbTcSJT3ZszwCBAUilCSQy65df3CHoWhB4EaUyP_kh-2gMHNfuO4dwTw/exec',/* the Points script, 1.5 */KT='sl_seen_t',KR='sl_seen_r',KS='sl_seen_s',MIN=2,DAYS=7,ROT=14;
if(!SEEN_URL)return;
function jget(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function ev(n,p){try{if(window.gtag)gtag('event',n,p||{});}catch(e){}}
function night(t){var d=new Date(t-12*3600e3);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function code(){var s='',c='abcdefghijklmnopqrstuvwxyz0123456789',a=new Uint8Array(10);try{crypto.getRandomValues(a);}catch(e){for(var j=0;j<10;j++)a[j]=Math.random()*256;}for(var i=0;i<10;i++)s+=c.charAt(a[i]%36);return s;}
function mine(){var n=Date.now();return (jget(KR)||[]).filter(function(x){return x&&x.b&&n-x.at<DAYS*864e5;});}
/* 1. opened a beach */
window.addEventListener('slmc:conditions',function(){var L=window.SLMC_LAST;if(!L||!L.beach||L.fromMapSync||jget('sl_me')===1)return;
  var T=jget(KT)||{},now=Date.now(),x=T[L.beach],k;
  if(x&&x.n===night(now))return;
  for(k in T)if(now-T[k].at>ROT*864e5)delete T[k];
  x=T[L.beach]||{c:code(),at:now};x.n=night(now);T[L.beach]=x;jset(KT,T);
  fetch(SEEN_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'open',b:L.beach,c:x.c}),keepalive:true}).catch(function(){});});
/* remember which beaches this phone reported, only to know whether to ask */
var rf=window.fetch;window.fetch=function(u,o){try{if(typeof u==='string'&&u===REPORT_URL&&o&&o.method==='POST'){var b=JSON.parse(o.body);
  if(b&&/^(session|clarity|grass|bait)$/.test(b.type)&&b.beach){var R=mine();if(!R.some(function(x){return x.b===b.beach;}))R.push({b:b.beach,at:Date.now()});jset(KR,R);}}}catch(e){}return rf.apply(this,arguments);};
/* 2. the thank-you line */
function ask(){if(!mine().length)return;var T=jget(KT)||{},own={},k;mine().forEach(function(r){if(T[r.b])own[r.b]=T[r.b].c;});
  rf.call(window,SEEN_URL+'?seen=1&device='+encodeURIComponent(clDevice())+'&own='+encodeURIComponent(JSON.stringify(own))).then(function(r){return r.json();}).then(function(j){
    if(!j||!j.ok||!Array.isArray(j.seen))return;var S=jget(KS)||{},now=Date.now(),N=night(now),pick=null;
    if(S.n===N)return;for(k in S.by||{})if(now-S.by[k].at>DAYS*864e5)delete S.by[k];
    j.seen.forEach(function(s){var was=(S.by||{})[s.b];if(!pick&&s.n>=MIN&&(!was||was.at!==s.at||s.n>was.c))pick=s;});
    if(pick)place(pick,S,N,0);}).catch(function(){});}
function place(s,S,N,n){var bt=document.getElementById('slbt');if(!bt||!bt.parentNode){if(n<40)setTimeout(function(){place(s,S,N,n+1);},250);return;}
  if(document.getElementById('slseen'))return;
  var el=document.createElement('div'),nm=String(s.b).replace(/,\s*[A-Z]{2}$/,'');el.id='slseen';el.setAttribute('role','status');
  el.style.cssText='position:relative;box-sizing:border-box;margin:0 0 10px;padding:12px 48px 12px 14px;border-radius:14px;border:1px solid rgba(126,231,135,.45);background:linear-gradient(135deg,rgba(126,231,135,.14),rgba(110,231,255,.06)),#07131c;color:#fff;font-family:-apple-system,Segoe UI,Arial,sans-serif;line-height:1.35';
  var t=document.createElement('div');t.style.cssText='font-size:16px;font-weight:900';t.textContent='👀 '+s.n+' anglers checked '+nm+' after your report';
  var d=document.createElement('div');d.style.cssText='margin-top:2px;font-size:14px;color:rgba(255,255,255,.8)';d.textContent='Thanks for looking out for the next angler.';
  var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Close');x.textContent='✕';x.style.cssText='position:absolute;top:2px;right:2px;width:44px;height:44px;background:none;border:none;color:rgba(255,255,255,.75);font-size:18px;cursor:pointer';
  x.addEventListener('click',function(){el.remove();ev('seen_card_close',{beach:s.b});});
  el.appendChild(t);el.appendChild(d);el.appendChild(x);bt.parentNode.insertBefore(el,bt);
  S.n=N;S.by=S.by||{};S.by[s.b]={at:s.at,c:s.n};jset(KS,S);ev('seen_card_shown',{beach:s.b,anglers:s.n});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(ask,1500);});else setTimeout(ask,1500);
})();
/* ===== My beaches: up to 5 saved beaches on this phone, one tap to load (no account) ===== */
(function(){
  if(!ROOT)return;var K='sl_favs',MAX=5,CUR=null,NOTE='';
  function get(){try{var a=JSON.parse(localStorage.getItem(K)||'[]');return Array.isArray(a)?a.filter(function(n){return typeof n==='string';}).slice(0,MAX):[];}catch(e){return [];}}
  function put(a){try{localStorage.setItem(K,JSON.stringify(a.slice(0,MAX)));}catch(e){}}
  function idx(n){for(var i=0;i<SPOTS.length;i++)if(SPOTS[i][0]===n)return i;return -1;}
  function short(n){return n.replace(/,\s*[A-Z]{2}$/,'');}
  function ev(n,p){try{if(window.gtag)gtag('event',n,p||{});}catch(e){}}
  if(!document.getElementById('slfav-css')){var c=document.createElement('style');c.id='slfav-css';
    c.textContent='#slfav{display:none;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}#slfav.on{display:flex}'
      +'#slfav .fl{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ffb020;margin-right:2px}'
      +'#slmc #slfav button{min-height:40px;padding:0 14px;font-size:14px;font-weight:800;border-radius:999px;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      +'#slmc #slfav button.cur{background:rgba(255,176,32,.16);border-color:rgba(255,176,32,.75);color:#fff}'
      +'#slmc #slfav button.sv{background:transparent;border-style:dashed;border-color:rgba(255,176,32,.6);color:#ffb020}'
      +'#slmc #slfav button.un{background:transparent;border-color:rgba(255,255,255,.18);color:rgba(255,255,255,.6);font-size:12.5px;min-height:34px;padding:0 10px}'
      +'#slfav .fn{flex-basis:100%;font-size:12px;font-weight:700;color:rgba(255,255,255,.6)}';
    document.head.appendChild(c);}
  var row=document.createElement('div');row.id='slfav';var ctl=ROOT.querySelector('.ctl');if(!ctl)return;ctl.parentNode.insertBefore(row,ctl);
  function draw(){var f=get().filter(function(n){return idx(n)>-1;}),saved=CUR&&f.indexOf(CUR)>-1,h='';
    if(!f.length&&!CUR){row.className='';row.innerHTML='';return;}
    h+='<span class="fl">⭐ Favorites</span>';
    f.forEach(function(n){h+='<button type="button" class="'+(n===CUR?'cur':'')+'" data-o="'+esc(n).replace(/"/g,'&quot;')+'" title="'+esc(n).replace(/"/g,'&quot;')+'">'+esc(short(n))+'</button>';});
    if(CUR&&saved)h+='<button type="button" class="un" data-u="1">★ Favorite · remove</button>';
    else if(CUR)h+='<button type="button" class="sv" data-s="1">☆ Add '+esc(short(CUR))+' to favorites</button>';
    if(NOTE)h+='<span class="fn">'+NOTE+'</span>';
    row.className='on';row.innerHTML=h;}
  row.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;var f=get();NOTE='';
    if(b.getAttribute('data-s')){if(!CUR)return;if(f.length>=MAX){NOTE='You can have 5 favorites. Open one and tap “★ Favorite · remove” to make room.';draw();return;}
      f.push(CUR);put(f);ev('fav_save',{beach:CUR,count:f.length});NOTE='Added to favorites: one tap from here next time. Favorites are shortcuts; alerts are set in the 🔔 card.';draw();return;}
    if(b.getAttribute('data-u')){put(f.filter(function(n){return n!==CUR;}));ev('fav_remove',{beach:CUR});draw();return;}
    var n=b.getAttribute('data-o'),i=idx(n);if(i<0)return;var s=SPOTS[i],st=spotSt(s);
    if(stSel){stSel.value=st;fillSpots(st,String(i));}SRC='fav';NOMEM=false;memBeach(n);CUR=n;draw();ev('fav_open',{beach:n});run(s[1],s[2],n);});
  window.addEventListener('slmc:conditions',function(){var L=window.SLMC_LAST;var n=L&&L.beach&&idx(L.beach)>-1?L.beach:null;if(n!==CUR){CUR=n;NOTE='';}draw();});
  function boot(){if(!SPOTS.length){setTimeout(boot,400);return;}var L=window.SLMC_LAST;if(L&&L.beach&&idx(L.beach)>-1)CUR=L.beach;draw();}
  boot();
})();
/* ===== Drop plan card: mirrors Drop Assist (#sldrop, far down the page) at the top of the conditions results ===== */
(function(){
  if(!ROOT)return;
  if(!document.getElementById('sldp-css')){var c=document.createElement('style');c.id='sldp-css';
    c.textContent='#slmc .sldp{margin:0 0 12px;padding:12px 14px;border-radius:16px;border:1px solid rgba(110,231,255,.45);background:rgba(110,231,255,.07)}'
      +'#slmc .sldp .h{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 6px}'
      +'#slmc .sldp .h b{font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:.12em;color:#ff4444}'
      +'#slmc .sldp .h a{font-size:13px;font-weight:900;color:#6ee7ff;text-decoration:none;white-space:nowrap}'
      +'#slmc .sldp .aim{margin:0 0 6px;font-size:17px;font-weight:900;line-height:1.3;color:#fff}#slmc .sldp .aim b{color:#6ee7ff}'
      +'#slmc .sldp .row{font-size:14px;font-weight:600;color:rgba(255,255,255,.85);margin:2px 0}#slmc .sldp .row strong{color:#ff6a6a}'
      +'#slmc .sldp .pill{display:inline-block;padding:1px 9px;border-radius:999px;font-size:12px;font-weight:900;color:#111;text-transform:uppercase}'
      +'#slmc .sldp .alert{margin:6px 0 0;font-size:13px;font-weight:700}';
    document.head.appendChild(c);}
  function key(s){return String(s||'').replace(/^\W+/,'').replace(/\s*·.*$/,'').trim();}
  var T=null;
  function sync(){var src=document.getElementById('sldrop-out'),L=window.SLMC_LAST,old=out&&out.querySelector('.sldp');
    if(!out||!src||!L||!L.beach){if(old)old.remove();return;}
    var loc=src.querySelector('.loc'),aim=src.querySelector('.aim');
    if(!loc||!aim||key(loc.textContent)!==L.beach||BAN_NOW){if(old)old.remove();return;}
    var rows=[].filter.call(src.children,function(e){return e.classList.contains('row')&&/Line drag|Spider weight/.test(e.textContent);}).slice(0,2);
    var al=[].filter.call(src.children,function(e){return e.classList.contains('alert');})[0];
    /* Dec 15 2026: the caution names a wind speed with no label, next to a Wind card showing the average. Say what it is (gusts or wind, right now). */
    var alH='';if(al){var gm=src.textContent.match(/gusts\s+(\d+)\)?\s*mph/i),am=al.textContent.match(/(\d+)\s*mph( is)?/);alH=al.outerHTML;
      if(am)alH=alH.replace(am[0],(gm&&gm[1]===am[1]?'gusts to '+am[1]+' mph right now'+(am[2]?' are':''):am[1]+' mph wind right now'+(am[2]||'')));}
    /* Dec 18 2026: where sandbars usually end at this beach (shark-data depth.barsYd) */
    var bb=null;(FC_BEACH||[]).forEach(function(x){if(x.name+', '+x.state===L.beach)bb=x;});var by=bb&&bb.depth&&bb.depth.barsYd;
    var barH=by?'<div class="row">🏖️ Sandbars usually end about <b style="color:#6ee7ff">'+Number(by).toLocaleString()+' yd</b> out here<span style="display:block;font-size:10px;opacity:.5;margin-top:2px">Source: Army Corps wave records 1980–2025 + NOAA seafloor maps</span></div>':'';
    var h='<div class="h"><b>🎯 Drop plan</b><a href="#sldrop">Full Drop Assist ↓</a></div>'+aim.outerHTML+barH+rows.map(function(r){return r.outerHTML;}).join('')+alH;
    if(old){if(old.__h===h)return;old.innerHTML=h;old.__h=h;return;}
    var g=out.querySelector('.grid');if(!g)return;var d=document.createElement('div');d.className='sldp';d.innerHTML=h;d.__h=h;g.parentNode.insertBefore(d,g);
    try{if(window.gtag)gtag('event','drop_plan_view',{beach:L.beach});}catch(e){}}
  function soon(){clearTimeout(T);T=setTimeout(sync,250);}
  window.addEventListener('slmc:conditions',soon);
  function watch(){var src=document.getElementById('sldrop-out');if(!src){setTimeout(watch,1000);return;}
    if(window.MutationObserver)new MutationObserver(soon).observe(src,{childList:true,subtree:true,characterData:true});soon();}
  watch();
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('#slmc .sldp .h a');if(!a)return;var t=document.getElementById('sldrop');if(!t)return;e.preventDefault();
    window.scrollTo({top:t.getBoundingClientRect().top+window.pageYOffset-140,behavior:'smooth'});try{if(window.gtag)gtag('event','drop_plan_click',{beach:(window.SLMC_LAST||{}).beach||''});}catch(x){}});
})();
})();
/* ===== Bait question: "Diving birds count too." (Dec 20, 2026) =====
   The "Bait showing tonight at <beach>?" buttons come from the page's pick-tabs embed (#slbr). Diving birds are the
   easiest bait sign anyone can see, so a short hint goes right after the question. Adds nothing if the box isn't there. */
(function(){
  function hint(){var d=document.getElementById('slbr');if(!d||d.querySelector('.slbird'))return;var q=d.querySelector('span');if(!q)return;
    /* Dec 22 2026 (David): animated diving gulls instead of the bird emoji; still when the phone asks for reduced motion */
    if(!document.getElementById('slgullcss')){var st=document.createElement('style');st.id='slgullcss';st.textContent='@keyframes slgDive{0%,25%{transform:translate(0,-5px) rotate(0)}30%{transform:translate(0,-7px) rotate(-10deg)}48%{transform:translate(1px,7px) rotate(75deg);opacity:1}52%,58%{transform:translate(1px,8px) rotate(75deg);opacity:0}62%{transform:translate(0,5px) rotate(-20deg);opacity:1}85%,100%{transform:translate(0,-5px) rotate(0);opacity:1}}@keyframes slgSplash{0%,47%{opacity:0;transform:scale(.3)}53%{opacity:1;transform:scale(1)}68%,100%{opacity:0;transform:scale(1.5)}}@keyframes slgBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}.slg-d{transform-box:fill-box;transform-origin:center;animation:slgDive 2.8s ease-in-out infinite}.slg-s{transform-box:fill-box;transform-origin:center;opacity:0;animation:slgSplash 2.8s ease-out infinite}.slg-f{animation:slgBob 1.4s ease-in-out infinite}.slg-f2{animation-delay:.5s}@media (prefers-reduced-motion:reduce){.slg-d,.slg-s,.slg-f{animation:none}}';document.head.appendChild(st);}
    var s=document.createElement('span');s.className='slbird';s.innerHTML='<svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true" style="vertical-align:-7px;margin-left:4px;overflow:visible" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="slg-f" d="M2 6 Q5.5 2 9 6 Q12.5 2 16 6"/><path class="slg-f slg-f2" d="M28 4 Q31 1 34 4 Q37 1 40 4"/><path class="slg-d" d="M17 10 Q20.5 7 22 11 Q23.5 7 27 10"/><path class="slg-s" d="M18 18 L16 15 M22 17 L22 14 M26 18 L28 15" stroke="#6ee7ff" stroke-width="1.5"/><path d="M4 21 q5 -3 10 0 t10 0 t10 0 t8 0" stroke="#6ee7ff" stroke-width="1.5"/></svg> Diving birds count too.';
    s.style.cssText='display:inline;font-weight:600;opacity:.75;white-space:nowrap';q.appendChild(s);}
  function watch(){var o=document.getElementById('slmc-out');if(!o||!o.parentNode){setTimeout(watch,1000);return;}
    if(window.MutationObserver)new MutationObserver(hint).observe(o.parentNode,{childList:true});hint();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watch);else watch();
})();
/* ===== Book the Bite: pick your night on the guide card (Dec 22, 2026, David). Reads the "next 7 evenings" Drop Score tiles already on the page,
   shows them as tappable nights inside the guide card (best night picked first), and each guide gets a request button for that night:
   text message with the night filled in when the guide has a phone, otherwise their site (the night is copied so it can be pasted).
   "Later date" chip: a calendar for any date past the 7 days; shows that week's typical Drop Score from the past seasons
   (data/past/<beach>.json, +/-3 days around the date, every past year), clearly labeled typical, not a forecast. ===== */
(function(){
  var SEL=null,LATER=null,PICK=0,PAST={},PB='https://raw.githubusercontent.com/SharkLeashDevelopment/sharkleash-best-beaches/main/data/past/';
  function E(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function col(s){return s>=80?'#7ee787':s>=60?'#ffd60a':s>=40?'#ffb020':'#ff8a8a';}
  function slug(n){return String(n).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
  function past(beach){var id=slug(beach);if(!PAST[id])PAST[id]=fetch(PB+id+'.json?t='+Math.floor(Date.now()/36e5)).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;});return PAST[id];}
  function nights(){return [].map.call(document.querySelectorAll('.fcd'),function(t){var n=t.querySelector('.fdn'),d=t.querySelector('.fdd'),s=t.querySelector('.fsc');
    if(!n||!d||!s)return null;var sc=parseInt(s.textContent,10);return isNaN(sc)?null:{lbl:n.textContent.trim(),day:d.textContent.trim(),sc:sc};}).filter(Boolean).slice(0,7);}
  function nightText(x){return x.typ?x.lbl+', '+x.day:(/^(Tonight|Tomorrow)$/.test(x.lbl)?x.lbl.toLowerCase()+' ('+x.day+')':x.lbl+', '+x.day);}
  /* typical score for a date: every past night within 3 days of it (any year), capped at 100 */
  function typical(j,dt){if(!j||!j.days)return null;var fi=j.fields||['score'],iS=fi.indexOf('score'),s=0,n=0,h=0,yrs={};
    for(var y=2021;y<=new Date().getFullYear();y++)for(var k=-3;k<=3;k++){var d=new Date(Date.UTC(y,dt.getMonth(),dt.getDate()+k)),key=d.toISOString().slice(0,10),r=j.days[key];
      if(Array.isArray(r)&&r[iS]!=null){var v=Math.min(100,+r[iS]);s+=v;n++;if(v>=90)h++;yrs[y]=1;}}
    return n>=7?{avg:Math.round(s/n),pct:Math.round(100*h/n),yrs:Object.keys(yrs).length}:null;}
  /* Dec 22 2026 (David): picking a later date moves the whole row to the week around it (3 nights before, 3 after), each night with its own typical score (+/-1 day, every past year) */
  function typN(j,dt){if(!j||!j.days)return null;var fi=j.fields||['score'],iS=fi.indexOf('score'),s=0,n=0,h=0,yrs={};
    for(var y=2021;y<=new Date().getFullYear();y++)for(var k=-1;k<=1;k++){var d=new Date(Date.UTC(y,dt.getMonth(),dt.getDate()+k)),r=j.days[d.toISOString().slice(0,10)];
      if(Array.isArray(r)&&r[iS]!=null){var v=Math.min(100,+r[iS]);s+=v;n++;if(v>=90)h++;yrs[y]=1;}}
    return n>=4?{avg:Math.round(s/n),pct:Math.round(100*h/n),yrs:Object.keys(yrs).length}:null;}
  function week(j,dt){var W=[];for(var k=-3;k<=3;k++){var d=new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()+k),t=typN(j,d);
      W.push({lbl:d.toLocaleDateString(undefined,{weekday:'short'}),day:d.toLocaleDateString(undefined,{month:'short',day:'numeric'}),sc:t?t.avg:null,t:t,typ:true});}return W;}
  function draw(){var card=document.getElementById('slch');if(!card)return;var N=nights();if(N.length<2)return;
    var beachFull=String(window.SLMC_LAST&&window.SLMC_LAST.beach||''),beach=beachFull.replace(/,\s*[A-Z]{2}$/,'');
    /* Dec 22 2026 fix 2 (iPhone): Later date is a plain box, not a label, and the input is 16px so iOS doesn't zoom on the first tap and drop the calendar. */ /* Dec 22 2026 fix: the Later date calendar closed on the first tap because the row was redrawn under it. Pick the default night before the redraw key
       (it used to change once on its own), and never redraw while the calendar is open. */
    if(SEL==null||(SEL!=='L'&&SEL>=N.length)){SEL=0;N.forEach(function(x,i){if(x.sc>N[SEL].sc)SEL=i;});}
    if(PICK&&Date.now()-PICK<120000&&card.querySelector('.sbn input.sbl'))return;PICK=0;
    var key=N.map(function(x){return x.day+x.sc;}).join('|')+'#'+beachFull+'#'+SEL+'#'+(LATER?LATER.iso+LATER.st+(LATER.wi==null?'':LATER.wi):'');
    if(card.__nk===key&&card.querySelector('.sbn'))return;card.__nk=key;
    var WK=SEL==='L'&&LATER&&LATER.W?LATER.W:null;if(WK&&(LATER.wi==null||!WK[LATER.wi]))LATER.wi=3;
    var x=WK?WK[LATER.wi]:N[SEL==='L'?0:SEL];
    var row=card.querySelector('.sbn');if(!row){row=document.createElement('div');row.className='sbn';var hd=card.children[1];card.insertBefore(row,hd?hd.nextSibling:null);}
    var tmin=new Date(Date.now()+7*864e5),tmax=new Date(Date.now()+365*864e5),iso=function(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);};
    var onL=SEL==='L';
    row.innerHTML='<div style="font-size:12.5px;font-weight:800;color:rgba(255,255,255,.75);margin:2px 0 4px">Pick your night (Drop Score):</div><div style="display:flex;gap:5px;overflow-x:auto;padding-bottom:4px">'
      +(WK?'<button type="button" data-back="1" style="flex:0 0 auto;min-width:54px;font:inherit;font-size:12px;line-height:1.2;padding:5px 6px;border-radius:10px;cursor:pointer;border:1px dashed rgba(255,255,255,.35);background:rgba(0,0,0,.25);color:#6ee7ff"><b>&#8592; This</b><br>week<br><b style="font-size:15px">live</b></button>'
        +WK.map(function(n,i){var on=i===LATER.wi;return '<button type="button" data-w="'+i+'" style="flex:0 0 auto;min-width:54px;font:inherit;font-size:12px;line-height:1.2;padding:5px 6px;border-radius:10px;cursor:pointer;border:'+(on?'2px solid #6ee7ff':'1px dashed rgba(255,255,255,.3)')+';background:'+(on?'rgba(110,231,255,.18)':'rgba(0,0,0,.25)')+';color:#fff"><b>'+E(n.lbl)+'</b><br>'+E(n.day)+'<br><b style="font-size:15px;color:'+(n.sc==null?'rgba(255,255,255,.5)':col(n.sc))+'">'+(n.sc==null?'&ndash;':n.sc)+'</b></button>';}).join('')
      :N.map(function(n,i){var on=i===SEL;return '<button type="button" data-n="'+i+'" style="flex:0 0 auto;min-width:54px;font:inherit;font-size:12px;line-height:1.2;padding:5px 6px;border-radius:10px;cursor:pointer;border:'+(on?'2px solid #6ee7ff':'1px solid rgba(255,255,255,.2)')+';background:'+(on?'rgba(110,231,255,.18)':'rgba(0,0,0,.25)')+';color:#fff"><b>'+E(n.lbl)+'</b><br>'+E(n.day)+'<br><b style="font-size:15px;color:'+col(n.sc)+'">'+n.sc+'</b></button>';}).join(''))
      +'<div class="sblw" style="flex:0 0 auto;position:relative;min-width:62px;font-size:12px;line-height:1.2;padding:5px 6px;border-radius:10px;cursor:pointer;text-align:center;border:'+(onL&&!WK?'2px solid #6ee7ff':'1px dashed rgba(255,255,255,.35)')+';background:'+(onL&&!WK?'rgba(110,231,255,.18)':'rgba(0,0,0,.25)')+';color:#fff"><b>'+(WK?'Other':'Later')+'</b><br>date<br><b style="font-size:15px;color:#6ee7ff">&#128197;</b>'
      +'<input type="date" class="sbl" min="'+iso(tmin)+'" max="'+iso(tmax)+'"'+(LATER?' value="'+LATER.iso+'"':'')+' style="position:absolute;left:0;top:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0.011;font-size:16px;-webkit-appearance:none;appearance:none;background:transparent;color:transparent;z-index:2;cursor:pointer"></div></div>'
      +(onL&&LATER?'<div style="font-size:12px;color:rgba(255,255,255,.78);margin:0 0 4px">'+(LATER.st==='load'?'Looking up past seasons…':WK&&x&&x.t?'<b>Typical, not a forecast:</b> '+E(x.lbl)+', '+E(x.day)+' averaged <b style="color:'+col(x.sc)+'">'+x.sc+'</b> here, with '+x.t.pct+'% of nights 90+ over the last '+x.t.yrs+' seasons. Tap another night to compare. The real forecast shows up 7 days out.':WK?'No past scores for that night here yet. Tap another night.':LATER.t?'<b>Typical, not a forecast:</b> the week of '+E(LATER.day)+' averaged <b style="color:'+col(LATER.t.avg)+'">'+LATER.t.avg+'</b> here, with '+LATER.t.pct+'% of nights 90+ over the last '+LATER.t.yrs+' seasons. The real forecast shows up 7 days out.':'No past scores for that week here yet.')+'</div>':'');
    if(onL){var sc=row.children[1];if(sc){var sb=WK&&sc.querySelector('[data-w="'+LATER.wi+'"]');sc.scrollLeft=sb?Math.max(0,sb.offsetLeft-sc.offsetLeft-60):sc.scrollWidth;}}
    [].forEach.call(card.querySelectorAll('.sbr,.sbnt'),function(b){b.remove();});
    if(onL&&(!LATER||(WK?!(x&&x.t):!LATER.t)))return;
    var J=card.__guides||[];
    [].forEach.call(card.querySelectorAll('[data-g]'),function(g){var id=g.getAttribute('data-g'),c=null;J.forEach(function(z){if(z.id===id)c=z;});if(!c)return;
      var tel=String(c.phone||'').replace(/[^0-9]/g,''),msg='Hi, I found you on SharkLeash (Book the Bite). Is '+nightText(x)+' open for a land-based shark trip'+(beach?' at '+beach:'')+'? '+(x.typ?'That night usually scores '+x.sc+' on the Drop Score.':'The Drop Score shows '+x.sc+' that night.');
      var a=document.createElement('a');a.className='sbr';a.setAttribute('data-req',c.id);
      a.style.cssText='display:inline-block;margin:4px 0 6px;padding:7px 12px;border-radius:10px;font-weight:900;font-size:13.5px;text-decoration:none;color:#fff;background:linear-gradient(135deg,#ff2b2b,#ff6a00)';
      if(tel.length===10){a.href='sms:+1'+tel+'?&body='+encodeURIComponent(msg);a.textContent='\ud83d\udcf1 Text them about '+nightText(x);}
      else if(/^https:\/\/(ig\.me|m\.me|www\.instagram\.com|instagram\.com|www\.facebook\.com|facebook\.com)\//.test(c.dm||'')){var fbk=/m\.me|facebook/.test(c.dm);a.href=c.dm;a.target='_blank';a.rel='noopener';a.textContent='\ud83d\udcac Copy message + DM them on '+(fbk?'Facebook':'Instagram');a.__msg=msg;a.__dm=1;}
      else if(/^https:\/\//.test(c.url||'')){a.href=c.url+(c.url.indexOf('?')<0?'?':'&')+'utm_source=sharkleash&utm_medium=app&utm_campaign=guide_night';a.target='_blank';a.rel='noopener';a.textContent='\ud83d\udccb Copy message + open their site';a.__msg=msg;}
      else return;
      g.appendChild(a);
      /* Dec 22 2026: say up front that the message gets copied (DM and site routes can't pre-fill) */
      if(a.__msg){var hn=document.createElement('div');hn.className='sbr sbh';hn.style.cssText='font-size:12px;color:rgba(255,255,255,.75);margin:-2px 0 6px';hn.textContent='Your message is copied when you tap. Just paste it and send.';g.appendChild(hn);}});}
  ['pointerdown','touchstart','focusin'].forEach(function(t){document.addEventListener(t,function(e){if(e.target.closest&&e.target.closest('#slch input.sbl'))PICK=Date.now();},true);});
  /* Dec 22 2026 fix 3 (iPhone, from David's screen recording): iOS fills in today's date and fires 'change' the moment the calendar opens.
     We redrew on that change, which closed the calendar. Now on iPhone/iPad we wait until the calendar closes, then use the date picked.
     A date inside the next 7 nights just selects that night. */
  var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  document.addEventListener('focusout',function(e){var inp=e.target.closest&&e.target.closest('#slch input.sbl');if(!inp)return;setTimeout(function(){if(document.activeElement===inp)return;PICK=0;if(inp.__pend){inp.__pend=0;useDate(inp);}},400);},true);
  /* Dec 22 2026 fix 4: the iPhone can keep the box focused after the calendar closes, so waiting for focusout meant a picked date never showed.
     Now only iOS's own auto-fill (today's date in an empty box) is skipped; a real pick is used right away. */
  ['pointerdown','focusin'].forEach(function(t){document.addEventListener(t,function(e){var inp=e.target.closest&&e.target.closest('#slch input.sbl');if(inp&&!inp.__armed){inp.__armed=1;inp.__v0=inp.value;}},true);});
  document.addEventListener('change',function(e){var inp=e.target.closest&&e.target.closest('#slch input.sbl');if(!inp)return;
    var td=new Date(),tdi=td.getFullYear()+'-'+('0'+(td.getMonth()+1)).slice(-2)+'-'+('0'+td.getDate()).slice(-2);
    if(IOS&&!inp.__v0&&inp.value===tdi&&document.activeElement===inp){inp.__pend=1;return;}
    inp.__pend=0;PICK=0;try{inp.blur();}catch(x){}useDate(inp);});
  function useDate(inp){if(!inp.value)return;
    var p=inp.value.split('-'),dt=new Date(+p[0],+p[1]-1,+p[2]),beach=String(window.SLMC_LAST&&window.SLMC_LAST.beach||'');
    var t0=new Date();t0.setHours(0,0,0,0);var off=Math.round((dt-t0)/864e5),NN=nights();
    if(off<0)return;if(off<NN.length){SEL=off;LATER=null;draw();return;}
    LATER={iso:inp.value,wd:dt.toLocaleDateString(undefined,{weekday:'short'}),day:dt.toLocaleDateString(undefined,{month:'short',day:'numeric'}),st:'load'};SEL='L';draw();
    var mine=LATER;past(beach).then(function(j){if(LATER!==mine)return;LATER.t=typical(j,dt);LATER.W=j&&j.days?week(j,dt):null;LATER.wi=3;LATER.st='done';draw();});
    try{if(window.gtag)gtag('event','guide_night_later',{beach:beach,month:dt.getMonth()+1});}catch(x){}}
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#slch .sbn button[data-n]');
    var w=e.target.closest&&e.target.closest('#slch .sbn button[data-w]');if(w&&LATER){LATER.wi=+w.getAttribute('data-w');draw();try{if(window.gtag)gtag('event','guide_night_later_pick',{night:LATER.wi-3});}catch(x){}return;}
    var bk=e.target.closest&&e.target.closest('#slch .sbn button[data-back]');if(bk){LATER=null;SEL=null;draw();return;}
    if(b){SEL=+b.getAttribute('data-n');draw();try{if(window.gtag)gtag('event','guide_night_pick',{night:SEL});}catch(x){}return;}
    var r=e.target.closest&&e.target.closest('#slch a.sbr');if(r){if(r.__msg){e.preventDefault();if(r.__go)return;r.__go=1;
        /* Dec 22 2026: copy, show it on the button for a beat, then open the DM or site (David: it jumped to Instagram before you knew the text was copied) */
        var okc=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(r.__msg);okc=true;}}catch(x){}
        if(!okc){try{var ta=document.createElement('textarea');ta.value=r.__msg;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();}catch(x){}}
        var dest=r.__dm?(/m\.me|facebook/.test(r.href)?'Facebook':'Instagram'):'their site',href=r.href,old=r.textContent;
        r.textContent='\u2705 Message copied! Opening '+dest+'\u2026';r.style.background='linear-gradient(135deg,#16a34a,#22c55e)';
        var mob=/Android|iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||!!window.Capacitor;
        setTimeout(function(){r.__go=0;r.textContent=old;r.style.background='linear-gradient(135deg,#ff2b2b,#ff6a00)';if(mob){location.href=href;}else{var w=window.open(href,'_blank','noopener');if(!w)location.href=href;}},1300);}
      try{if(window.gtag)gtag('event','guide_night_request',{charter:r.getAttribute('data-req'),beach:(window.SLMC_LAST||{}).beach||'',night:String(SEL)});}catch(x){}}});
  window.addEventListener('slmc:conditions',function(){SEL=null;LATER=null;});
  setInterval(draw,1000);
})();
/* ===== Dec 22 2026: count every App Store / Google Play tap on the app page (Android Get bar, badges, links) as app_store_tap {store, spot} ===== */
(function(){if(window.__slAst)return;window.__slAst=1;document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.href||'',st=/apps\.apple\.com|itunes\.apple\.com/.test(h)?'app_store':/play\.google\.com/.test(h)?'google_play':'';if(!st)return;var s=a.id||((a.closest('[id]')||{}).id)||'link';try{if(window.gtag)gtag('event','app_store_tap',{store:st,spot:s,page_kind:(window.Capacitor?'native_app':'app_page')});}catch(x){}},true);})();
/* ===== Dec 29 2026 (David: "Yeah, just in case. Sure."): tap "What's this?" on the El Nino / La Nina dial for a small panel in plain words.
   The water temp line is from our own check of 24 winters of NASA MUR satellite temps (2002-2026): small, and could be chance, so it says so. ===== */
(function(){if(window.__slEnso)return;window.__slEnso=1;
function open(btn,E){
  var L=window.SLMC_LAST||{},st=btn.getAttribute('data-st')||L.state||'',w=SLENSO.why(E,st);
  var old=document.getElementById('slensod');if(old)old.remove();
  var bg=document.createElement('div');bg.id='slensod';
  bg.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box';
  var P='<p style="margin:0 0 10px;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.85)">',B='<b style="color:#fff">';
  bg.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="slensot" style="position:relative;width:100%;max-width:440px;max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:18px 18px 10px;border-radius:18px;border:1px solid rgba(110,231,255,.5);background:linear-gradient(135deg,#07202c,#1a0f14);box-shadow:0 12px 40px rgba(0,0,0,.6);color:#fff;text-align:left;font-family:-apple-system,Segoe UI,Arial,sans-serif">'+
    '<button type="button" class="x" aria-label="Close" style="position:absolute;top:4px;right:4px;width:44px;height:44px;background:none;border:none;color:rgba(255,255,255,.7);font-size:20px;line-height:1;cursor:pointer">✕</button>'+
    '<div id="slensot" style="font-size:19px;font-weight:900;line-height:1.25;padding-right:36px;margin-bottom:10px">'+(E&&E.now&&E.now.type==='nina'?'Why La Niña matters to you':E&&E.now&&E.now.type==='nino'?'Why El Niño matters to you':'El Niño and La Niña')+'</div>'+SLENSO.head(E,st)+
    P+B+'At your beach:</b> '+w.more+'</p>'+
    P+B+'How to use it</b></p><ul style="margin:-6px 0 10px;padding-left:20px;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.85)"><li>Planning a trip? Leave a spare day in case one gets blown out.</li><li>Check the 7 evenings and pick your night, not just your weekend.</li><li>After a big storm, look at the beach again at low tide. Bars and cuts move.</li></ul>'+
    P+B+'What it is:</b> every few years, the Pacific along the equator runs warmer or cooler than usual, and that shifts where storms go. Warm is <b style="color:#ff9f43">El Niño</b>. Cool is <b style="color:#6ee7ff">La Niña</b>. The farther the fin sits from the middle, the stronger it is.</p>'+
    P+'It never changes the Drop Score. Tonight’s wind, waves and water temp do that.</p>'+
    '<div style="border-top:1px solid rgba(255,255,255,.15);padding-top:4px"><a href="https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/" target="_blank" rel="noopener" style="display:flex;align-items:center;min-height:44px;color:#6ee7ff;font-size:14.5px;font-weight:700;text-decoration:none">NOAA: El Niño and La Niña updates ↗</a><div style="font-size:11.5px;color:rgba(255,255,255,.5);padding-bottom:6px">Sources: NOAA Climate Prediction Center and SharkLeash nightly records</div></div></div>';
  document.body.appendChild(bg);var x=bg.querySelector('.x');x.focus();
  function close(){document.removeEventListener('keydown',key,true);bg.remove();if(document.contains(btn))btn.focus();}
  function key(e){if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key==='Tab'){var F=bg.querySelectorAll('button,a'),a=F[0],z=F[F.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}}
  document.addEventListener('keydown',key,true);
  bg.addEventListener('click',function(e){if(e.target===bg||e.target===x)close();});
  try{if(window.gtag)gtag('event','enso_info_open',{beach:(window.SLMC_LAST||{}).beach||''});}catch(e){}
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.slensoq');if(b&&window.SLENSO)SLENSO.get().then(function(E){open(b,E);});});
})();
/* ===== Dec 25 2026 (David): tap "How we got this" on the Sandbars end tile for a small panel: where the number comes from, plus links to the Army Corps and NOAA pages.
   Duck, NC check: our formula says 485 yd (shark-data depth.barsYd), the Army Corps surveys there measured 503 yd. ===== */
(function(){if(window.__slBars)return;window.__slBars=1;
function link(u,k,tx){return '<a href="'+u+'" data-src="'+k+'" target="_blank" rel="noopener" style="display:flex;align-items:center;min-height:44px;color:#6ee7ff;font-size:14.5px;font-weight:700;text-decoration:none">'+tx+' ↗</a>';}
function open(btn){
  var yd=Number(btn.getAttribute('data-yd'));if(!yd)return;
  var old=document.getElementById('slbarsd');if(old)old.remove();
  var bg=document.createElement('div');bg.id='slbarsd';
  bg.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box';
  var P='<p style="margin:0 0 10px;font-size:14.5px;line-height:1.5;color:rgba(255,255,255,.85)">';
  bg.innerHTML='<div role="dialog" aria-modal="true" aria-labelledby="slbarst" style="position:relative;width:100%;max-width:440px;max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:18px 18px 10px;border-radius:18px;border:1px solid rgba(110,231,255,.5);background:linear-gradient(135deg,#07202c,#1a0f14);box-shadow:0 12px 40px rgba(0,0,0,.6);color:#fff;text-align:left;font-family:-apple-system,Segoe UI,Arial,sans-serif">'+
    '<button type="button" class="x" aria-label="Close" style="position:absolute;top:4px;right:4px;width:44px;height:44px;background:none;border:none;color:rgba(255,255,255,.7);font-size:20px;line-height:1;cursor:pointer">✕</button>'+
    '<div id="slbarst" style="font-size:19px;font-weight:900;line-height:1.25;padding-right:36px;margin-bottom:10px">How we got ~'+yd.toLocaleString()+' yards</div>'+
    P+'We took 46 years of Army Corps wave records (1980–2025) and worked out how deep the biggest waves in a typical year move sand here.</p>'+
    P+'Then we used NOAA’s seafloor map to find how far out the bottom reaches that depth. Sandbars usually stay inside that line.</p>'+
    P+'<b style="color:#fff">How close is it?</b> At Duck, NC, where the Army Corps surveys the real bottom, we got 485 yards. They measured 503.</p>'+
    P+'It’s a guide, not a survey. Bars move, and big storm years push them farther.</p>'+
    '<div style="border-top:1px solid rgba(255,255,255,.15);padding-top:4px">'+link('https://cirp.usace.army.mil/products/depth-of-closure.php','army_corps','Army Corps: how deep waves move sand')+link('https://www.ncei.noaa.gov/maps/bathymetry/','noaa','NOAA: seafloor map')+'</div></div>';
  document.body.appendChild(bg);var x=bg.querySelector('.x'),L=window.SLMC_LAST||{};x.focus();
  function ga(n,o){try{if(window.gtag)gtag('event',n,Object.assign({beach:L.beach||''},o||{}));}catch(e){}}
  function close(){document.removeEventListener('keydown',key,true);bg.remove();if(document.contains(btn))btn.focus();}
  function key(e){if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key==='Tab'){var F=bg.querySelectorAll('button,a'),a=F[0],z=F[F.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}}
  document.addEventListener('keydown',key,true);
  bg.addEventListener('click',function(e){if(e.target===bg||e.target===x){close();return;}var a=e.target.closest&&e.target.closest('a[data-src]');if(a)ga('sandbar_source_click',{source:a.getAttribute('data-src')});});
  ga('sandbar_info_open');
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.slbars');if(b)open(b);});
})();

/* ===== Stamp your catch: small sample photo (Dec 26, 2026, David). Shows what a stamped photo looks like before anyone turns on
   location. Tap to grow or shrink; hidden once they have stamped their own. Conditions on it are made up and it is tagged SAMPLE.
   Photo: stamp-sample.jpg. To take it off, delete this block. ===== */
(function(){
function add(){
  var card=document.getElementById('slcs'),w=document.getElementById('slcs-wait');if(!card||!w||document.getElementById('slcs-smp'))return;
  var s=document.createElement('style');
  s.textContent='#slcs .smp{display:flex;gap:14px;align-items:center;width:100%;padding:0;margin:0 0 14px;border:0;background:none;color:#fff;font:inherit;text-align:left;cursor:pointer}'+
    '#slcs .smp .ph{position:relative;display:block;flex:0 0 118px}#slcs .smp img{display:block;width:100%;height:auto;border-radius:12px;border:1px solid rgba(255,255,255,.22)}'+
    '#slcs .smp i{position:absolute;top:8px;left:8px;padding:3px 7px;border-radius:6px;background:#ffb020;color:#02080d;font-size:11px;line-height:1;font-weight:900;font-style:normal;letter-spacing:.06em}'+
    '#slcs .smp b{display:block}#slcs .smp u{color:#6ee7ff;font-size:14px}#slcs .smp.big{display:block}#slcs .smp.big .ph{max-width:460px}#slcs .smp.big .tx{display:block;margin-top:8px}'+
    '#slcs.sl-col .smp{display:none}#slcs .smp[hidden]{display:none}';
  document.head.appendChild(s);
  var b=document.createElement('button');b.type='button';b.id='slcs-smp';b.className='smp';b.setAttribute('aria-expanded','false');
  b.innerHTML='<span class="ph"><img src="https://sharkleashdevelopment.github.io/sharkleash-data/stamp-sample.jpg" width="900" height="1350" loading="lazy" alt="Sample photo: someone in a shark costume on the beach, with the SharkLeash stamp in the corner"><i>SAMPLE</i></span>'+
    '<span class="tx"><b>Here’s what yours will look like.</b><u>Tap to see it bigger</u></span>';
  b.addEventListener('click',function(){var g=b.classList.toggle('big');b.setAttribute('aria-expanded',g?'true':'false');b.querySelector('u').textContent=g?'Tap to shrink':'Tap to see it bigger';
    try{if(g&&window.gtag)gtag('event','stamp_sample_open');}catch(e){}});
  w.parentNode.insertBefore(b,w);
  var o=document.getElementById('slcs-out');function hide(){b.hidden=!!o&&o.style.display!=='none';}
  hide();if(o&&window.MutationObserver)new MutationObserver(hide).observe(o,{attributes:true,attributeFilter:['style']});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();
})();

/* ===== Stamp my catch in the iPhone app before 1.1.1 (Dec 26, 2026, David): those versions close the moment the camera opens
   (no camera permission text), so the button shows a "use Safari" note instead. App 1.1.1+ sets window.SL_CAMERA_OK and is left
   alone, and so are Safari and Android. Delete this block once 1.1.0 is no longer in use. ===== */
(function(){
var C=window.Capacitor,ios=false;try{ios=!!(C&&C.isNativePlatform&&C.isNativePlatform()&&C.getPlatform()==='ios');}catch(e){}
if(!ios||window.SL_CAMERA_OK)return;
var URL_='https://sharkleashfishing.com/shark-fishing-laws';
function note(){
  var n=document.getElementById('slcs-safari');
  if(!n){var go=document.getElementById('slcs-go');if(!go)return;
    n=document.createElement('div');n.id='slcs-safari';n.className='wait';n.setAttribute('role','alert');n.style.marginTop='10px';
    n.innerHTML='The camera doesn’t work in this version of the iPhone app yet. A fix is on the way.<br><br>To stamp your catch now, open <b>sharkleashfishing.com/shark-fishing-laws</b> in Safari, tap <b>📍 Use my location</b>, then stamp it there.<button type="button" class="btn sec" style="margin-top:12px">Copy the link</button>';
    n.querySelector('button').addEventListener('click',function(){var b=this;
      try{navigator.clipboard.writeText(URL_).then(function(){b.textContent='Copied. Paste it in Safari.';},function(){b.textContent='Couldn’t copy. Type it in Safari.';});}catch(e){b.textContent='Couldn’t copy. Type it in Safari.';}});
    go.parentNode.insertBefore(n,go.nextSibling);}
  try{n.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
  try{if(window.gtag)gtag('event','stamp_safari_note');}catch(e){}
}
/* window + capture: runs before the button's own click opens the camera */
window.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('#slcs-take,#slcs-again');if(!t)return;e.preventDefault();e.stopImmediatePropagation();note();},true);
})();
/* ===== Dec 27 2026 (David: "some areas will never [hit 100], we have to determine where their 100 is... at least provide it as another number").
   Second number under the Drop Score: how tonight compares with this beach's OWN nights since Nov 2021 (own-best.json, made by tools/own-best.py from the
   past-nights files). The Drop Score itself is unchanged. window.SL_OWN(id,raw) -> percent of that beach's nights below tonight; heat.js uses it too. ===== */
(function(){var F=null;function load(){if(!F)F=fetch('https://sharkleashdevelopment.github.io/sharkleash-data/own-best.json?t='+Math.floor(Date.now()/864e5)).then(function(r){return r.ok?r.json():null;}).catch(function(){F=null;return null;});return F;}
window.SL_OWN=function(id,raw){return load().then(function(J){var b=J&&J.b[id];if(!b||raw==null||isNaN(raw))return null;var q=J.q,i;if(raw<b[0])return 2;
  for(i=b.length-1;i>=0;i--)if(raw>=b[i])break;if(i===b.length-1)return 99;/* ties (many nights sit at exactly 50): count only the nights below */var k=i;while(k>0&&b[k-1]===raw)k--;if(b[k]===raw)return q[k];
  return Math.min(99,Math.round(q[i]+(q[i+1]-q[i])*(raw-b[i])/((b[i+1]-b[i])||1)));});};
window.SL_OWN_TXT=function(p){return p==null?'':p>=90?'⭐ Top '+Math.max(1,100-p)+'% night for this beach':'For this beach: better than '+p+'% of nights';};
function fill(){[].forEach.call(document.querySelectorAll('.sldsl[data-raw]'),function(e){if(e.__own)return;e.__own=1;window.SL_OWN(e.getAttribute('data-id'),+e.getAttribute('data-raw')).then(function(p){if(p==null||e.querySelector('.slown'))return;
  var s=document.createElement('span');s.className='slown';/* small and quiet until it's a top 10% night, then gold (David) */s.style.cssText='display:block;'+(p>=90?'margin-top:3px;font-size:15px;font-weight:800;color:#ffd54a':'margin-top:1px;font-size:11.5px;font-weight:500;color:rgba(255,255,255,.5)');s.textContent=window.SL_OWN_TXT(p);e.appendChild(s);});});}
window.addEventListener('slmc:conditions',function(){setTimeout(fill,0);setTimeout(fill,1200);});fill();})();
/* ===== Dec 27 2026 (David: updates took ~10 min to reach his phone). The file host lets a phone keep each script for 10 minutes, and closing the app doesn't clear it.
   After the page has loaded, quietly ask the host for the current copy of our scripts (a tiny "not changed" answer most times). fetch no-cache also replaces the phone's
   saved copy, so the next open is right. If something really changed and the person hasn't touched the page yet, reload once so they see it now. Any failure = old behavior. ===== */
(function(){try{
var RE=/^https:\/\/sharkleashdevelopment\.github\.io\/sharkleash-data\/(conditions|shark-water|heat)\.js/,KEY='sl_fresh_at',touched=false,t0=Date.now();
['pointerdown','touchstart','keydown','wheel'].forEach(function(e){window.addEventListener(e,function(){touched=true;},{capture:true,passive:true});});
function one(u){return fetch(u,{cache:'force-cache'}).then(function(r){return r.ok?r.text():null;}).then(function(a){return fetch(u,{cache:'no-cache'}).then(function(r){return r.ok?r.text():null;}).then(function(b){return a!=null&&b!=null&&a!==b;});}).catch(function(){return false;});}
function go(){var us=[].map.call(document.scripts,function(s){return s.src;}).filter(function(u,i,l){return RE.test(u)&&l.indexOf(u)===i;});
  Promise.all(us.map(one)).then(function(ch){if(ch.indexOf(true)<0)return;
    var last=0;try{last=+sessionStorage.getItem(KEY)||0;}catch(e){return;}
    if(touched||window.scrollY>40||Date.now()-t0>6000||Date.now()-last<120000)return;/* already using it: they get it next open */
    try{sessionStorage.setItem(KEY,Date.now());if(!sessionStorage.getItem(KEY))return;}catch(e){return;}location.reload();});}
/* not window 'load': on the real page that can take 10+ s */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,900);});else setTimeout(go,900);
}catch(e){}})();
/* ===== Jan 1 2027 (David: "make it consistent"): one cue for everything that opens with a tap: a light blue arrow, pointing right when closed and down when open.
   Styles only. Covers the white fold boxes (layout3.js), "About this data" (shark-water.js) and the drop planner's "Show details". The state list and FAQ already have a "+". ===== */
(function(){if(document.getElementById('sl-tapcue'))return;var c=document.createElement('style');c.id='sl-tapcue';
  var F=['#sll3-pick','#sll3-more','#sll3-info','#sll3-rules','#sllay-top5'],S=F.map(function(x){return x+'>summary';}),L=['#slsw-leg details>summary','#sldrop-out details.more>summary','#sldrop-fixlink'];
  function a(l,x){return l.map(function(q){return q+x;}).join(',');}
  c.textContent=a(S,'')+'{position:relative!important;padding-right:42px!important}'
    +a(S.concat(L),'::after')+'{content:"\\203a";color:#6ee7ff;font-weight:900}'
    +a(S,'::after')+'{position:absolute;right:16px;top:50%;font-size:24px;line-height:1;transform:translateY(-54%)}'
    +a(L,'::after')+'{display:inline-block;margin-left:6px;transition:transform .15s}'
    +F.map(function(x){return x+'[open]>summary::after';}).join(',')+'{transform:translateY(-50%) rotate(90deg)}'
    +'#slsw-leg details[open]>summary::after,#sldrop-out details.more[open]>summary::after{transform:rotate(90deg)}';
  document.head.appendChild(c);})();
/* ===== Dec 27 2026: "Add a known catch", David's phone only. Loads owner.js only where sl_me is set; the reports script checks the phone's id on every save (Owner.gs) ===== */
(function(){try{if(localStorage.getItem('sl_me')!=='1')return;var s=document.createElement('script');s.src='https://sharkleashdevelopment.github.io/sharkleash-data/owner.js?d='+new Date().toISOString().slice(0,10);s.async=true;(document.head||document.documentElement).appendChild(s);}catch(e){}})();
