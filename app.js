{
const $=i=>document.getElementById(i),h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const pad=n=>String(n).padStart(2,'0'),iso=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),day=s=>{const[y,m,d]=s.split('-');return new Date(+y,m-1,+d)};
const add=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)},monday=s=>add(s,-((day(s).getDay()+6)%7));
const dur=m=>{m=Math.round(m);return m<60?m+' dk':Math.floor(m/60)+' sa'+(m%60?' '+m%60+' dk':'')};
const fmt=(s,o)=>day(s).toLocaleDateString('tr-TR',o),pick=a=>a[Math.random()*a.length|0],nf=n=>Math.floor(n).toLocaleString('tr-TR'),rid=()=>Math.random().toString(36).slice(2,9);
const COLORS=['#ff7096','#ffcf33','#52d6c8','#9d6be0','#ff7a2f','#6cc24a','#3aa0e8','#e8465a','#c8a27a','#8fa0b8'];
const SUBS=[['Matematik','#d0154f'],['Türkçe','#0b8f8c'],['Fizik','#3f55c9'],['Kimya','#ff7a2f'],['Biyoloji','#4fa838'],['Tarih','#a5652a'],['İngilizce','#3aa0e8']];
const fresh=()=>({nick:'',pic:'',active:'',v:3,own:[],items:[],scenes:['tema'],scene:'tema',wear:{},custom:[],relics:[],used:{n:0,g:0},spent:0,bonus:0,goal:120,goalDay:'',subs:SUBS.map(([n,c])=>({n,c})),sub:'Matematik',tasks:[],task:'',exam:null,mode:'down',len:25,snd:'yagmur',vol:.6,run:null,got:[],fits:{},gl:[]});
let S=null,LOG={},CAT=[],SITE={chest:{},builtin:true},admin=false,jm='in',db=null,uid=null,ready=false,people=[],cheers=[],per='hafta',off=0,lper='hafta',mtab='maskot',draft=null,ver=0,cache=[-1];

/* ---------- Kayıt ---------- */
const busy={},dirty={};
const body=k=>k==='state'?S:LOG[k];
function save(...K){if(!K.length)K=['state'];ver++;if(db)K.forEach(k=>dirty[k]=1);K.forEach(put)}
async function put(k){
 if(!db||busy[k])return;busy[k]=1;
 while(dirty[k]){dirty[k]=0;if(!body(k))break;try{await db.doc(`data/users/${uid}/${k}`).set(JSON.parse(JSON.stringify(body(k))))}catch(e){fail(e);if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,2500+Math.random()*1500));if(!busy['r'+k]){busy['r'+k]=1;dirty[k]=1}}}}
 busy[k]=busy['r'+k]=0}
function fail(e){toast(e?.code==='denied'?'Oturumun kapanmış olabilir. Sayfayı yenileyip tekrar giriş yap.':'Kaydedilemedi, bağlantını kontrol et.',5000)}
let pubBusy=0,pubAgain=0;
async function pub(){if(!db||!S)return;if(pubBusy){pubAgain=1;return}pubBusy=1;const t=iso(),r=S.run;
 const d={nick:S.nick,pic:S.pic,look:pubLook(),total:total(),dk:t,dm:sum(t,t),wk:monday(t),wm:sum(monday(t),t),mk:t.slice(0,7),mm:sum(t.slice(0,7)+'-01',t),streak:streak(),live:r&&r.mode!=='break'&&r.on?{sub:r.sub,at:r.at,acc:r.acc,cap:r.mode==='down'?r.len:14400}:null};
 try{await db.doc('profiles/'+uid).set(JSON.parse(JSON.stringify(d)))}catch(e){fail(e)}pubBusy=0;if(pubAgain){pubAgain=0;pub()}}

async function boot(){
 setTheme(theme);nav();
 const{data}=await sb.auth.getSession();if(!data.session)return join('in');await open_(data.session.user.id)}
async function open_(id){uid=id;join('wait');
 try{const[s,adm]=await Promise.all([loadSite(),sb.rpc('is_admin')]);CAT=s.cat;SITE=s.site;admin=adm.data===true}catch{$('wait').textContent='Bağlantı kurulamadı.';$('solo').hidden=false;return}
 db=store(uid);
 db.collection('data/users/'+uid).watch(docs=>{let st=null;const seen=new Set();for(const d of docs){seen.add(d.id);if(d.id==='state')st=d.data();else if(!dirty[d.id]&&!busy[d.id])LOG[d.id]=d.data()}
  for(const k in LOG)if(!dirty[k]&&!busy[k]&&!seen.has(k))delete LOG[k];
  if(st&&!dirty.state&&!busy.state&&!fitDirty)S={...fresh(),...st};ver++;
  if(!ready){ready=true;st?enter():pend?create():join('nick')}else if(S)later()},()=>{$('wait').textContent='Bağlantı kurulamadı.';$('solo').hidden=false});
 db.collection('profiles').watch(d=>{people=d.map(d=>({id:d.id,...d.data()}));if(S&&cur()==='arkadas')board()},null,25000);
 db.collection('cheers').watch(d=>{const was=myCheers().length;cheers=d.map(d=>({id:d.id,...d.data()}));const now=myCheers();if(S&&now.length>was)say(`${now.length} arkadaşın seni alkışladı!`);if(S&&cur()==='arkadas')board()},null,25000);
 document.addEventListener('visibilitychange',async()=>{if(document.hidden)return;try{const s=await loadSite();CAT=s.cat;SITE=s.site;if(S){fixActive();later();starter();gifts()}}catch{}});
}
let pend=null,theme='ugur';try{theme=okTheme(localStorage.getItem('odak-tema'))}catch{}
const nextTheme=()=>{const K=Object.keys(THEMES);return K[(K.indexOf(theme)+1)%K.length]};
function setTheme(t){theme=okTheme(t);document.documentElement.dataset.theme=theme;try{localStorage.setItem('odak-tema',theme)}catch{}$('thB').setAttribute('aria-label',THEMES[nextTheme()]+' temasına geç');document.querySelectorAll('#cast [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===theme));sceneNow='';Chest.paint()}
const none=()=>`<div class="nomas">${admin?'<b>Henüz maskot yok</b><a class="lnk" href="yonetim.html">Panelden ekle</a>':'<b>Maskotlar yakında</b>'}</div>`;
// maskotu olmayana, katalogdan rastgele bir başlangıç maskotu
function starter(){if(!S||mine().length)return;const L=CAT.filter(c=>c.active);if(!L.length)return;const c=pick(L);win(c.id);S.active=c.id;save();pub();all();if(!dlg.open)sheet(`<p style="text-align:center;font-weight:800">Çalışma arkadaşın geldi</p><div class="live" style="width:220px;margin:auto">${mascot(look(),'laugh')}</div><h2 style="text-align:center">${h(c.name)}</h2><p style="text-align:center">${h(c.d)}</p><button class="go" data-a="close">Tanıştığıma sevindim</button>`)}
function join(m){jm=m;$('wait').hidden=m!=='wait';$('solo').hidden=true;$('jf').hidden=m==='wait';if(m==='wait')return;const up=m==='up',n=m==='nick';
 $('jSeg').hidden=n;$('jSeg').innerHTML=btn('jm','in','Giriş yap',m==='in')+btn('jm','up','Hesap oluştur',up);$('jT').textContent=n?'Profilini tamamla':up?'Hesabını oluştur':'Tekrar hoş geldin';
 $('jU').hidden=$('jP').hidden=n;$('user').required=$('pass').required=!n;$('pass').autocomplete=up?'new-password':'current-password';$('jN').hidden=$('jF').hidden=m==='in';$('nick').required=m!=='in';$('jNote').hidden=m==='in';
 $('jNote').textContent='Takma adını, fotoğrafını ve çalışma sürelerini siteye üye olanlar görür. Şifreni unutursan site yöneticisi sana yenisini verebilir.';$('jGo').textContent=m==='in'?'Giriş yap':'Maskotumu göster';$('jErr').textContent=''}
async function submitJoin(){const g=$('jGo'),u=$('user').value.trim().toLowerCase(),p=$('pass').value,n=$('nick').value.trim(),bad=t=>{$('jErr').textContent=t;g.disabled=false};if(jm!=='in'&&!n)return bad('Takma ad yaz.');
 if(jm==='nick'){pend={nick:n,pic:newPic};return create()}
 g.disabled=true;if(jm==='up'){if(!okUser(u))return bad(ERR.username);if(p.length<8)return bad(ERR.password);const r=await hesap('signup',{username:u,password:p});if(!r.ok)return bad(ERR[r.error]||'Hesap oluşturulamadı, tekrar dene.');pend={nick:n,pic:newPic}}
 const e=await signIn(u,p);if(e)return bad(e);g.disabled=false;$('pass').value='';const{data}=await sb.auth.getSession();open_(data.session.user.id)}
function create(){S=fresh();S.nick=pend.nick;S.pic=pend.pic||'';pend=newPic=null;
 S.theme=theme;save();enter()}
function enter(){$('join').hidden=true;if(!(S.v>=2)){S.spent=Math.max(0,S.spent-(S.own||[]).slice(1).reduce((x,k)=>x+({kitap:900,ay:1200,fincan:1500,fener:1800,kristal:2200,gezegen:2800}[k]||700),0)-(S.custom||[]).length*1000);S.own=[];S.custom=[];S.scene='tema';S.v=2;save()}if(S.v<3){const op={bere:150,kep:480,sapka:220,fiyonk:180,kulaklik:420,cicek:300,uyku:260,gozluk:200,gunes:350,atki:240,papyon:160,kalem:260,cay:200,balon:320,kazak:300,yagmurluk:380,okul:450,tulum:420,onluk:550,astronot:800,pelerin:700,kanat:900};S.spent=Math.max(0,S.spent-S.items.reduce((x,k)=>x+(op[k]||0),0));S.items=[];S.wear={};S.fits={};S.used={n:Math.max(0,S.used.n-S.relics.length),g:S.used.g};S.relics=[];S.v=3;save()}if(!S.scenes.includes('tema'))S.scenes.unshift('tema');setTheme(S.theme||theme);fixActive();route();starter();gifts();setInterval(()=>{if(!document.hidden)gifts()},30000);all();if(S.run)tick();pub()}
let wait=0;function later(){if(/INPUT|SELECT/.test(document.activeElement?.tagName)){wait=1;return}all()}
addEventListener('focusout',()=>{if(wait)setTimeout(()=>{if(!/INPUT|SELECT/.test(document.activeElement?.tagName)){wait=0;all()}},50)});

/* ---------- Yöneticinin eklediği ortak maskotlar ---------- */
const Img={url:id=>imgUrl(CAT.find(c=>c.id===id)?.img)};
const cust=()=>[...CAT.filter(c=>c.active||gotIt(c.id)).map(c=>({...c,img:1,won:gotIt(c.id),fit:S.fits[c.id]}))];
const ownI=id=>S.items.includes(id)||S.relics.some(r=>r.id===id),ownR=()=>Object.keys(RELICS).filter(ownI),giveI=id=>{if(!ownI(id))RELICS[id]?S.relics.push({id,at:iso()}):S.items.push(id)};
const gotIt=id=>S.got.some(g=>g.id===id),win=id=>{if(!gotIt(id))S.got.push({id,at:iso()})};
const fixActive=()=>{if(!cust().some(c=>c.id===S.active&&has(c)))S.active=mine()[0]?.id||''};
/* ---------- Hesaplar ---------- */
const has=c=>c.won!==false,mine=()=>cust().filter(has),act=()=>cust().find(x=>x.id===S.active);
const POW={yok:['Yok','',()=>false],erken:['Erken kuş','10.00’dan önce %10 fazla puan',(m,d)=>d.getHours()<10&&d.getHours()>3],gece:['Gece kuşu','20.00’den sonra %10 fazla puan',(m,d)=>d.getHours()>=20||d.getHours()<4],maraton:['Maratoncu','45 dakika ve üstünde %10 fazla puan',m=>m>=45],hafta:['Hafta sonu kahramanı','Cumartesi ve pazar %10 fazla puan',(m,d)=>d.getDay()%6===0]};
const pow=c=>Object.hasOwn(POW,c?.pow)?POW[c.pow]:POW.yok;
const ses=()=>{if(cache[0]!==ver)cache=[ver,Object.values(LOG).flatMap(l=>l.s||[]).sort((a,b)=>(b.d+b.t).localeCompare(a.d+a.t))];return cache[1]};
const rest=(a,b)=>Object.values(LOG).flatMap(l=>l.b||[]).reduce((x,s)=>s.d>=a&&s.d<=b?x+s.m:x,0);
const sum=(a,b)=>ses().reduce((x,s)=>s.d>=a&&s.d<=b?x+s.m:x,0),total=()=>ses().reduce((x,s)=>x+s.m,0);
const coins=()=>Math.max(0,ses().reduce((x,s)=>x+s.p,0)+S.bonus-S.spent);
const streak=()=>{const D=new Set(ses().map(s=>s.d));let d=iso(),n=0;if(!D.has(d))d=add(d,-1);while(D.has(d)){n++;d=add(d,-1)}return n};
const GOLD=[1440,3000,6000,12000,30000,60000];
const keys=()=>{const t=total();return{n:Math.max(0,Math.floor(t/600)-S.used.n),g:Math.max(0,GOLD.filter(x=>t>=x).length-S.used.g)}};
const lvl=t=>Math.floor(Math.sqrt(t/60))+1,RANK=['Çırak','Meraklı','Gayretli','Odaklı','Usta','Bilge','Efsane'],rank=l=>RANK[Math.min(6,Math.floor((l-1)/3))];
const look=(id=S.active,w=S.wear)=>{const c=cust().find(x=>x.id===id);return c?{img:Img.url(id),w,fit:c.fit,eyes:c.eyes}:null};
const pubLook=()=>act()?{m:S.active,w:S.wear,fit:act().fit||{}}:{};
const mname=(id=S.active)=>cust().find(x=>x.id===id)?.name||'';
const subC=n=>S.subs.find(s=>s.n===n)?.c||'#8a6a78';
const pic=(p,L)=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p||'')?`<img alt="" src="${p}">`:mascot(L)||'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8.5" r="4.5"/><path d="M3.5 21c0-10 17-10 17 0Z"/></svg>';

/* ---------- Yöneticinin gönderdiği hediyeler ---------- */
let gBusy=0;
async function gifts(){if(!S||gBusy||busy.state||dirty.state)return;gBusy=1;try{
 const{data,error}=await sb.from('gifts').select('*').eq('user_id',uid).is('claimed_at',null).order('created_at').limit(100);if(error)return;
 S.gl=(S.gl||[]).filter(i=>data.some(g=>g.id===i));const fresh_=data.filter(g=>!S.gl.includes(g.id)),out=[];
 for(const g of fresh_){let t='',pic_='';
  if(g.type==='points'){S.bonus+=g.amount;t=`<b>${nf(g.amount)} puan</b>`}
  else if(g.type==='key'||g.type==='gold'){S.used[g.type==='gold'?'g':'n']-=g.amount;t=`<b>${g.amount} ${g.type==='gold'?'altın ':''}kutu anahtarı</b>`}
  else if(g.type==='mascot'){const c=CAT.find(x=>x.id===g.ref);if(c){const old=gotIt(c.id);win(c.id);if(old&&!g.equip)S.bonus+=150;if(g.equip)S.active=c.id;pic_=mascot(look(c.id,{}));t=`<b>${h(c.name)}</b>${old&&!g.equip?' (zaten sendeydi, 150 puana dönüştü)':''}`}}
  else{const x=ANY(g.ref);if(x){const old=ownI(g.ref);giveI(g.ref);if(old&&!g.equip)S.bonus+=150;if(g.equip)S.wear[x.s]=g.ref;pic_=relicSvg(g.ref,'height="96"');t=`<b>${x.n}</b>${old&&!g.equip?' (zaten sendeydi, 150 puana dönüştü)':''}`}}
  S.gl.push(g.id);if(t)out.push(`<div class="row" style="flex-wrap:nowrap">${pic_?`<div style="width:92px;flex:none">${pic_}</div>`:'<i class="coin" style="width:34px;height:34px;margin:0 29px"></i>'}<div>${t}${g.note?`<p class="dim">${h(g.note)}</p>`:''}</div></div>`)}
 if(fresh_.length){save();pub();all();if(out.length){if(!dlg.open)sheet(`<h2>Sana hediye var!</h2>${out.join('')}<button class="go" data-a="close">Teşekkürler</button>`);else toast('Yöneticiden hediye geldi!')}}
 if(data.length){for(let i=0;i<60&&(busy.state||dirty.state);i++)await new Promise(r=>setTimeout(r,200));
  // yalnızca durumun gerçekten kaydedildiği doğrulanınca teslim alındı sayılır
  const{data:d}=await sb.from('docs').select('gl:data->gl').eq('user_id',uid).eq('key','state').single(),ok=data.map(g=>g.id).filter(i=>d?.gl?.includes(i));if(ok.length)await sb.from('gifts').update({claimed_at:new Date().toISOString()}).in('id',ok)}
 }catch{}finally{gBusy=0}}

/* ---------- Sayaç ---------- */
const isUp=r=>r.mode==='up'||(r.mode==='break'&&!r.len);
const el=r=>r.acc+(r.on?(Date.now()-r.at)/1000:0);let iv=0,mood='idle';
function start(){const now=Date.now();if(S.mode==='mola')return brk(0);S.run={mode:S.mode,len:S.len*60,acc:0,at:now,t0:now,on:true,sub:S.sub,task:S.task};snd(true);save();pub();stage();tick();say(act()?.say||pick(['Hadi başlayalım!','Telefonu ters çevir, ben buradayım.','Kitabımı açtım, sıra sende.']))}
function brk(m){const n=Date.now();Sound.stop();S.run={mode:'break',len:m*60,acc:0,at:n,t0:n,on:true};mood='idle';save();pub();stage();tick();say('İyi molalar!');Talk.next(12000)}
function pause(){const r=S.run;if(!r)return;if(r.on){r.acc=el(r);r.on=false;Sound.stop()}else{r.at=Date.now();r.on=true;if(r.mode!=='break')snd(true)}save();pub();stage();tick()}
function finish(auto){const r=S.run;if(!r)return;const sec=Math.min(el(r),isUp(r)?1e9:r.len);
 if(r.mode==='break'){S.run=null;clearInterval(iv);const bm=Math.min(240,Math.floor((sec+.5)/60)),bd=new Date(r.t0);if(bm){const k='log-'+iso(bd).slice(0,7),L=LOG[k]??={s:[]};L.b??=[];if(!L.b.some(x=>x.id===r.t0))L.b.push({id:r.t0,d:iso(bd),m:bm});save(k,'state')}else save();pub();all();if(!auto)say(bm?`${dur(bm)} mola yaptın.`:'Kısa bir nefes aldın.');Sound.stop();if(auto){ding();say('Mola bitti, dönelim mi?')}return}
 if(r.mode==='up'&&sec>14400&&!auto){r.acc=sec;r.on=false;save();stage();Sound.stop();return sheet(`<h2>Bu kadar çalıştın mı?</h2><p>Sayaç ${dur(sec/60)} gösteriyor. Açık unuttuysan doğru süreyi yaz.</p><label>Dakika<input id="fixM" type="number" inputmode="numeric" min="1" max="${Math.floor(sec/60)}" value="${Math.floor(sec/60)}"></label><button class="go" data-a="fix">Kaydet</button>`)}
 done(sec,auto)}
function done(sec,auto){const r=S.run;S.run=null;clearInterval(iv);Sound.stop();Talk.next(20000);const m=Math.floor((sec+.5)/60);
 if(m<1){save();pub();stage();return toast('Bir dakikadan kısa süreler kaydedilmiyor')}
 const d=new Date(r.t0),k0=keys(),l0=lvl(total()),pw=pow(act()),ex=pw[2](m,d)?Math.ceil(m/10):0;record({id:'r'+r.t0,d:iso(d),t:pad(d.getHours())+':'+pad(d.getMinutes()),m,sub:r.sub,task:r.task,p:m+ex,src:'t'});
 if(auto)ding();mood='laugh';all();setTimeout(()=>{mood='idle';stage()},6000);const k1=keys(),nk=k1.n+k1.g-k0.n-k0.g,l1=lvl(total());
 sheet(`<div class="live" style="width:170px;margin:auto">${mascot(look(),'laugh')}</div><h2 style="text-align:center">${dur(m)} ${h(r.sub)} bitti</h2><p style="text-align:center"><i class="coin"></i> <b>${m+ex} puan</b> kazandın${ex?` (${ex} puan ${pw[0]} gücünden)`:''}. Bugün toplam ${dur(sum(iso(),iso()))}.${l1>l0?` <b>Seviye ${l1} oldun!</b>`:''}</p>${nk>0?`<button class="sun" data-a="tobox">Yeni anahtar kazandın, kutuyu aç</button>`:''}<div class="row"><button class="go grow" data-a="brk" data-v="5">5 dk mola</button><button class="alt grow" data-a="brk" data-v="15">15 dk mola</button></div><button data-a="close">Mola istemiyorum</button>`)}
function record(s){const k='log-'+s.d.slice(0,7),L=LOG[k]??={s:[]};if(s.id&&L.s.some(x=>x.id===s.id))return save();L.s.push({id:rid(),...s});ver++;
 const t=iso();if(S.goalDay!==t&&sum(t,t)>=S.goal){S.goalDay=t;S.bonus+=20;toast('Günlük hedef tamam: 20 bonus puan')}
 save(k,'state');pub()}
function tick(){clearInterval(iv);const f=()=>{const r=S?.run;if(!r)return clearInterval(iv);let e=el(r),v=isUp(r)?e:r.len-e;ring(r,e);if(!isUp(r)&&v<=0){finish(true);return}
  v=isUp(r)?Math.floor(v):Math.ceil(v);clock(v);};f();iv=setInterval(f,1000)}
const ring=(r,e)=>$('rg').style.strokeDashoffset=r?100-(isUp(r)?e%3600/36:Math.min(100,e/r.len*100)):100;
function clock(s){const H=Math.floor(s/3600),t=(H?H+':'+pad(Math.floor(s/60)%60):pad(Math.floor(s/60)))+':'+pad(s%60);$('clock').textContent=t;$('clock').className='num'+(H?' long':'');document.title=S.run?t+' · Odak Arkadaşım':'Odak Arkadaşım'}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&S?.run)tick()});

/* ---------- Sesler ---------- */
const SND={yok:'Sessiz',yagmur:'Yağmur',firtina:'Gök gürültülü fırtına',dalga:'Deniz dalgaları',somine:'Şömine',ruzgar:'Rüzgâr',gece:'Yaz gecesi',kafe:'Kafe uğultusu',kahve:'Kahverengi gürültü',melodi:'Yumuşak melodi'};
const Sound={c:null,m:null,t:[],n:[],id:'',
 init(){if(!this.c){const C=window.AudioContext||window.webkitAudioContext;this.c=new C();this.m=this.c.createGain();this.m.connect(this.c.destination);const L=this.c.sampleRate*6,mk=f=>{const b=this.c.createBuffer(1,L,this.c.sampleRate),d=b.getChannelData(0);f(d);for(let i=0,F=9000;i<F;i++)d[i]=d[i]*i/F+d[L-F+i]*(1-i/F);const o=this.c.createBuffer(1,L-9000,this.c.sampleRate);o.getChannelData(0).set(d.subarray(0,L-9000));return o};
   this.w=mk(d=>{for(let i=0;i<L;i++)d[i]=Math.random()*2-1});this.b=mk(d=>{let x=0;for(let i=0;i<L;i++){x=(x+.02*(Math.random()*2-1))/1.02;d[i]=x*3.5}})}this.c.resume()},
 noise(b,type,f,g,q=.7){const c=this.c,s=c.createBufferSource(),F=c.createBiquadFilter(),G=c.createGain();s.buffer=b;s.loop=true;F.type=type;F.frequency.value=f;F.Q.value=q;G.gain.value=g;s.connect(F).connect(G).connect(this.m);s.start();this.n.push(s);return{F,G}},
 lfo(p,r,d){const o=this.c.createOscillator(),g=this.c.createGain();o.frequency.value=r;g.gain.value=d;o.connect(g).connect(p);o.start();this.n.push(o)},
 burst(b,type,f,g,a,r){const c=this.c,t=c.currentTime,s=c.createBufferSource(),F=c.createBiquadFilter(),G=c.createGain();s.buffer=b;F.type=type;F.frequency.value=f;G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g,t+a);G.gain.exponentialRampToValueAtTime(.0001,t+a+r);s.connect(F).connect(G).connect(this.m);s.start(t,Math.random()*4);s.stop(t+a+r+.05)},
 tone(f,g,a,r,type='sine'){const c=this.c,t=c.currentTime,o=c.createOscillator(),G=c.createGain();o.type=type;o.frequency.value=f;G.gain.setValueAtTime(.0001,t);G.gain.linearRampToValueAtTime(g,t+a);G.gain.exponentialRampToValueAtTime(.0001,t+a+r);o.connect(G).connect(this.m);o.start();o.stop(t+a+r+.05)},
 every(a,b,f){const x={};const go=()=>{x.i=setTimeout(()=>{f();go()},a+Math.random()*(b-a))};go();this.t.push(x)},
 stop(){this.t.forEach(x=>clearTimeout(x.i));this.n.forEach(s=>{try{s.stop()}catch{}});this.t=[];this.n=[];this.id=''},
 play(id){this.stop();if(!SND[id]||id==='yok')return;this.init();this.id=id;this.m.gain.value=S.vol;const w=this.w,b=this.b;
  const rain=()=>{this.noise(w,'bandpass',2600,.16,.35);this.noise(b,'lowpass',700,.35);this.every(30,150,()=>this.burst(w,'bandpass',2500+Math.random()*4000,.09,.002,.04))};
  ({yagmur:rain,firtina:()=>{rain();this.every(9000,24000,()=>{this.burst(b,'lowpass',170,1.6,.12,4.5)})},
   dalga:()=>{const x=this.noise(w,'lowpass',900,.13);this.lfo(x.G.gain,.09,.1);this.lfo(x.F.frequency,.09,500);const y=this.noise(b,'lowpass',400,.35);this.lfo(y.G.gain,.13,.2)},
   somine:()=>{this.noise(b,'lowpass',320,.55);this.every(40,420,()=>this.burst(w,'highpass',1800+Math.random()*3000,.1+Math.random()*.25,.001,.03))},
   ruzgar:()=>{const x=this.noise(w,'bandpass',480,.3,1.4);this.lfo(x.F.frequency,.07,240);this.lfo(x.G.gain,.11,.17)},
   gece:()=>{this.noise(b,'lowpass',500,.2);this.every(650,1500,()=>{for(let i=0;i<4;i++)setTimeout(()=>this.id==='gece'&&this.tone(4300,.035,.012,.03),i*52)});this.every(2500,7000,()=>this.tone(3500,.02,.02,.12))},
   kafe:()=>{const x=this.noise(b,'bandpass',480,.8,.8);this.lfo(x.G.gain,.31,.18);this.every(120,420,()=>this.burst(b,'bandpass',300+Math.random()*700,.5,.06,.22));this.every(4000,11000,()=>this.tone(2300+Math.random()*900,.035,.003,.3))},
   kahve:()=>this.noise(b,'lowpass',900,.8),
   melodi:()=>{const N=[220,261.6,293.7,329.6,392,440,523.3];const n=()=>this.tone(pick(N),.1,.09,3.6,'triangle');n();this.every(900,2600,n);const l=()=>{const r=pick([110,130.8,98,87.3]);[1,1.5,2].forEach(k=>this.tone(r*k,.07,2.2,6.5))};l();this.every(6500,7500,l)}})[id]()}};
const snd=()=>{try{Sound.play(S.snd)}catch{}};
function ding(){try{Sound.init();Sound.m.gain.value=Math.max(.5,S.vol);[659,784,988].forEach((f,i)=>setTimeout(()=>Sound.tone(f,.28,.01,1.1),i*190))}catch{}}

/* ---------- Ekranlar ---------- */
const VIEWS={odak:['Odak','<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>'],ozet:['Özet','<path d="M5 20v-7M12 20V5M19 20v-10"/>'],arkadas:['Arkadaşlar','<circle cx="9" cy="9" r="3.5"/><path d="M3 20c0-8 12-8 12 0M16 6a3.5 3.5 0 0 1 0 6.5M18 15c2 1 3 3 3 5"/>'],maskot:['Maskot','<path d="M12 3c2 4 7 7 7 12a7 6 0 0 1-14 0c0-5 5-8 7-12Z"/><path d="M9.5 14v.5M14.5 14v.5M10 17.5q2 1.5 4 0"/>'],kutu:['Kutu','<path d="M4 11h16v9H4zM4 11c0-8 16-8 16 0M12 11v4"/><circle cx="12" cy="15" r="1.5"/>']};
const cur=()=>{const v=location.hash.slice(1);return VIEWS[v]?v:'odak'};
function nav(){const k=S?keys():{n:0,g:0},K=k.n+k.g;$('nav').innerHTML=Object.entries(VIEWS).map(([i,[n,p]])=>`<a href="#${i}" ${cur()===i?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${n}${i==='kutu'&&K?`<span class="bdg">${K}</span>`:''}</a>`).join('')}
function route(){for(const v in VIEWS)$('v-'+v).hidden=v!==cur();if(S){all();Talk.next(3500)}scrollTo(0,0)}addEventListener('hashchange',route);
function all(){if(!S)return;nav();const t=total(),l=lvl(t);$('meN').textContent=S.nick;$('meL').textContent=`Seviye ${l} · ${rank(l)}`;$('pts').textContent=nf(coins());$('meAv').innerHTML=pic(S.pic,look());({odak:home,ozet:stats,arkadas:board,maskot:shop,kutu:box})[cur()]();if(cur()!=='kutu')Chest.off()}
const btn=(a,v,t,on,c='')=>`<button class="${c}" data-a="${a}" data-v="${h(v)}" aria-pressed="${!!on}">${t}</button>`;
let sceneNow='';const sc=k=>{const s=SCENES[k]||SCENES.tema;return s.theme?s.theme[theme]:s};
function scene(){const s=sc(S.scene);if(sceneNow===S.scene+theme)return;sceneNow=S.scene+theme;const f=s.rain?34:s.snow?26:s.petal?14:s.fx==='neon'?18:s.fx==='dots'?12:0;
 $('view').className=s.snow?'snow':s.petal?'petal':s.fx||'';$('view').style.background=`linear-gradient(${s.sky})`;$('view').innerHTML=(s.full?`<svg class="full" viewBox="0 0 400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s.g()}</svg><svg class="low" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s.low()}</svg>`:s.low?`<svg class="low" style="bottom:88px" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s.low()}</svg>`:`<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s.g()}</svg>`)+[...Array(f)].map((_,i)=>`<i class="fall" style="left:${i*37%100}%;animation-duration:${(s.rain?.8:s.snow?7:s.fx==='neon'?2.2:9)*(1+i%5*.16)}s;animation-delay:-${i*1.3%9}s"></i>`).join('')+(s.full?'':`<div class="desk" style="background:${s.desk};${s.edge?`border-color:${s.edge}`:''}"></div>`)}
function stage(){if(!S)return;scene();const r=S.run,b=r?.mode==='break';$('modes').hidden=!!r;$('pre').hidden=!!r||S.mode!=='down';
 $('modes').innerHTML=btn('mode','down','Süre seç',S.mode==='down')+btn('mode','up','Sıfırdan',S.mode==='up')+btn('mode','mola','Mola',S.mode==='mola');
 $('subB').hidden=!r&&S.mode==='mola';$('subB').textContent=b?'Mola':'Ders: '+(r?.sub||S.sub);$('subB').disabled=b;$('sndB').textContent='Ses: '+(SND[S.snd]||'Sessiz').toLocaleLowerCase('tr');
 $('palB').textContent='Eşlikçi';
 $('pre').innerHTML=[15,25,45,60].map(m=>btn('len',m,m+' dk',S.len===m,'glass')).join('')+btn('custom','',[15,25,45,60].includes(S.len)?'Başka':S.len+' dk',![15,25,45,60].includes(S.len),'glass');
 $('ctl').innerHTML=r?`<button class="sun" style="min-height:56px;min-width:120px" data-a="pause">${r.on?'Duraklat':'Devam et'}</button><button class="glass" style="min-height:56px" data-a="finish">${b?'Molayı bitir':'Bitir ve kaydet'}</button>${b?'':'<button class="glass" style="min-height:56px" data-a="cancel">Vazgeç</button>'}`:'<button class="go" data-a="start">'+(S.mode==='mola'?'Molaya başla':'Başla')+'</button>';
 if(!r){clock(S.mode==='down'?S.len*60:0);ring()}Fly.sync();const m=mood==='laugh'?'laugh':r?(b||!r.on?'sleep':'focus'):'idle';const pm=mascot(look(),m,mname());$('petS').innerHTML=pm||none();$('palB').hidden=!pm;$('pet').classList.toggle('fly',!r&&!!pm);$('pet').disabled=!pm}
function home(){stage();if(S.run)tick();const t=iso(),m=sum(t,t),n=streak();
 $('today').innerHTML=`<div class="row sp" style="margin-bottom:8px"><span class="num" style="font-size:36px">${dur(m)}</span><button class="alt" data-a="goal">Hedef ${dur(S.goal)}</button></div><div class="bar"><i style="width:${Math.min(100,m/S.goal*100)}%"></i></div><p class="dim" style="margin-top:10px">${n?`<b>${n} gündür</b> ara vermeden çalışıyorsun.`:'İlk çalışmanla serin başlar.'} Hedefini tutturunca 20 bonus puan gelir.</p><p style="margin-top:8px">Mola: <b>${dur(rest(t,t))}</b></p>`;
 $('tasks').innerHTML=S.tasks.map(k=>{const w=ses().reduce((a,s)=>s.task===k.id?a+s.m:a,0);return `<div class="task ${k.ok?'done':''}"><button class="ck" data-a="tdone" data-v="${k.id}" aria-label="Tamamla" aria-pressed="${!!k.ok}"><i></i></button><span class="grow"><span class="tt">${h(k.t)}</span><br><span class="sm dim">${h(k.sub)}${w?' · '+dur(w):''}</span></span>${k.ok?'':btn('tpick',k.id,S.task===k.id?'Seçili':'Seç',S.task===k.id,S.task===k.id?'sun':'alt')}<button class="x" data-a="tdel" data-v="${k.id}" aria-label="Görevi sil">Sil</button></div>`}).join('')||'<p class="dim">Bugün bitirmek istediğin ilk şeyi yaz. Görevi seçip başlarsan süresi ona yazılır.</p>';
 const E=S.exam,d=E&&Math.round((day(E.d)-day(t))/864e5);$('exam').innerHTML=E?`<span class="num" style="font-size:36px">${d>0?d+' gün':d===0?'Bugün!':'Geçti'}</span><p class="dim">${h(E.n)}, ${fmt(E.d,{day:'numeric',month:'long',year:'numeric'})}</p>`:'<p class="dim">Sınav ya da teslim tarihini ekle, kaç gün kaldığını burada gör.</p>'}

function range(o=off){const t=iso();if(per==='gun'){const d=add(t,o);return[d,d,o===0?'Bugün':o===-1?'Dün':fmt(d,{day:'numeric',month:'long',weekday:'long'})]}
 if(per==='hafta'){const a=add(monday(t),7*o),b=add(a,6);return[a,b,o===0?'Bu hafta':o===-1?'Geçen hafta':fmt(a,{day:'numeric',month:'short'})+' – '+fmt(b,{day:'numeric',month:'short'})]}
 const n=new Date(),a=new Date(n.getFullYear(),n.getMonth()+o,1),b=new Date(n.getFullYear(),n.getMonth()+o+1,0);return[iso(a),iso(b),a.toLocaleDateString('tr-TR',{month:'long',year:'numeric'})]}
const cols=a=>{const M=Math.max(1,...a.map(x=>x.m));return `<div class="cols">${a.map(x=>`<div class="${x.m?'':'z'} ${x.c?'cur':''}" title="${h(x.t)}: ${dur(x.m)}"><b>${x.v??''}</b><i style="height:${x.m/M*78}%"></i><span>${h(x.l)}</span></div>`).join('')}</div>`};
const hs=m=>m?(m<60?m+'dk':(m/60).toFixed(m%60?1:0).replace('.',',')+'sa'):'';
function stats(){$('per').innerHTML=[['gun','Günlük'],['hafta','Haftalık'],['ay','Aylık']].map(([v,t])=>btn('per',v,t,per===v)).join('');const[a,b,n]=range(),[pa,pb]=range(off-1),m=sum(a,b),p=sum(pa,pb),L=ses().filter(s=>s.d>=a&&s.d<=b),t=iso();let c=[];
 if(per==='gun'){const N=['Gece','Sabah','Öğle','Akşam'];c=N.map((l,i)=>{const x=L.filter(s=>Math.floor(+s.t.slice(0,2)/6)===i).reduce((q,s)=>q+s.m,0);return{l,t:l,m:x,v:hs(x)}})}
 else for(let d=a;d<=b;d=add(d,1)){const x=sum(d,d),D=day(d).getDate();c.push({l:per==='hafta'?fmt(d,{weekday:'short'}):(D%5===1&&D<31?D:''),t:fmt(d,{day:'numeric',month:'long'}),m:x,v:per==='hafta'?hs(x):'',c:d===t})}
 const word={gun:'önceki güne',hafta:'önceki haftaya',ay:'önceki aya'}[per],df=m-p;
 $('sumC').innerHTML=`<div class="row sp"><button class="alt" data-a="off" data-v="-1" aria-label="Önceki">Geri</button><h3>${n}</h3><button class="alt" data-a="off" data-v="1" ${off>=0?'disabled':''} aria-label="Sonraki">İleri</button></div><div><span class="num big">${dur(m)}</span><p class="dim">${df===0?`Süre ${word} göre aynı.`:`${word[0].toLocaleUpperCase('tr')+word.slice(1)} göre ${dur(Math.abs(df))} ${df>0?'fazla':'az'}.`} Mola: ${dur(rest(a,b))}.</p></div>${cols(c)}`;
 const by={};L.forEach(s=>by[s.sub]=(by[s.sub]||0)+s.m);$('subC').innerHTML='<h3>Derslere göre</h3>'+(Object.entries(by).sort((x,y)=>y[1]-x[1]).map(([k,v])=>`<div class="sub"><b>${h(k)}</b><span>${dur(v)}</span><div class="bar"><i style="width:${v/m*100}%;background:${subC(k)}"></i></div></div>`).join('')||'<p class="dim">Bu dönemde kayıt yok. Sayacı başlat ya da geçmiş çalışmanı ekle.</p>');
 const now=new Date();$('monC').innerHTML='<h3>Ay ay çalışman</h3>'+cols([5,4,3,2,1,0].map(i=>{const A=new Date(now.getFullYear(),now.getMonth()-i,1),B=new Date(now.getFullYear(),now.getMonth()-i+1,0),x=sum(iso(A),iso(B));return{l:A.toLocaleDateString('tr-TR',{month:'short'}),t:A.toLocaleDateString('tr-TR',{month:'long'}),m:x,v:hs(x),c:!i}}))+`<p class="dim">Bugüne kadar toplam ${dur(total())}.</p>`;
 $('sesC').innerHTML='<h3>Kayıtlar</h3><div>'+(L.slice(0,60).map(s=>`<div class="ses"><i class="dot" style="background:${subC(s.sub)}"></i><span class="grow"><b>${h(s.sub)}</b><br><span class="sm dim">${fmt(s.d,{day:'numeric',month:'short'})} ${h(s.t)}${s.src==='m'?', elle eklendi':''}</span></span><b>${dur(s.m)}</b><button data-a="sdel" data-v="${s.id}">Sil</button></div>`).join('')||'<p class="dim">Henüz kayıt yok.</p>')+'</div>'}

const myCheers=()=>cheers.filter(c=>c.id!==uid&&c.day===iso()&&c.to&&Object.hasOwn(c.to,uid));
const clean=l=>{const c=l?.m&&CAT.find(x=>x.id===l.m);return c?{img:imgUrl(c.img),eyes:c.eyes,w:l.w,fit:l.fit}:null};const num=x=>Number.isFinite(x)?Math.max(0,x):0;
function board(){$('lper').innerHTML=[['gun','Bugün'],['hafta','Hafta'],['ay','Ay'],['hep','Toplam']].map(([v,t])=>btn('lper',v,t,lper===v)).join('');const t=iso(),val=p=>lper==='gun'?(p.dk===t?num(p.dm):0):lper==='hafta'?(p.wk===monday(t)?num(p.wm):0):lper==='ay'?(p.mk===t.slice(0,7)?num(p.mm):0):num(p.total);
 let P=people.filter(p=>typeof p.nick==='string');
 P=P.map(p=>({...p,v:val(p)})).sort((a,b)=>b.v-a.v);const T=P.reduce((a,p)=>a+p.v,0),mine=uid,sent=cheers.find(c=>c.id===uid),mc=myCheers().length;
 $('teamT').textContent=`Birlikte ${dur(T)} çalıştınız.`+(mc?` Bugün ${mc} alkış aldın.`:'');
 $('board').innerHTML=P.map((p,i)=>{const L=p.live,on=L&&Date.now()-num(L.at)<(num(L.cap)-num(L.acc))*1000,ok=sent?.day===t&&sent.to&&Object.hasOwn(sent.to,p.id);return `<div class="pr ${p.id===mine?'me':''}" data-u="${h(p.id)}"><span class="num rk">${i+1}</span><div class="pm">${mascot(clean(p.look),on?'focus':'idle')||`<span class="av" style="width:52px;height:52px;margin:auto;display:grid">${pic(p.pic)}</span>`}</div><div><b>${p.pic?`<span class="av">${pic(p.pic,clean(p.look))}</span>`:''}${h(p.nick.slice(0,20))}</b><div class="sm ${on?'lv':'dim'}">${on?h(String(L.sub).slice(0,30))+' çalışıyor':`Seviye ${lvl(num(p.total))}, ${num(p.streak)} gün seri`}</div></div><div><div class="num tm">${dur(p.v)}</div>${p.id===mine?'':`<button class="alt cl" data-a="cheer" data-v="${h(p.id)}" ${ok?'disabled':''}>${ok?'Alkışladın':'Alkışla'}</button>`}</div></div>`}).join('');
 $('inv').textContent='Arkadaşlarına sitenin adresini gönder. Hesap açan herkes burada görünür.'}

const SL={hold:'Elinde tutar',sol:'Yanında durur',halo:'Arkasında durur'};
const price=(p,a,v)=>`<button class="${coins()>=p?'go':'alt'}" data-a="${a}" data-v="${v}" ${coins()>=p?'':'disabled'}><i class="coin"></i> ${nf(p)}</button>`;
const worn=()=>Object.entries(S.wear).filter(([s,v])=>ANY(v)?.s===s).map(x=>x[0]);
const info=c=>`<div><span class="tag" style="background:var(--sun);color:var(--onsun)">${RAR[c.r||0]}</span>${(c.tr||[]).map(t=>`<span class="tag" style="color:var(--ink)">${h(t)}</span>`).join('')}${pow(c)[1]?`<span class="tag" style="color:var(--ink)">${pow(c)[0]}: ${pow(c)[1]}</span>`:''}</div>`;
const MP=[900,1500,2400,3600];let page=24;const more=n=>n>page?`<button class="alt" style="margin-top:12px;width:100%" data-a="more">Daha fazla göster (${n-page})</button>`:'';
function shop(){const c=act();$('room').innerHTML=c?`<div class="live">${mascot(look(),'idle',mname())}</div><div style="display:grid;gap:8px"><h1 style="font-size:32px">${h(c.name)}</h1><p>${h(c.d||RAR[c.r]+' maskot.')}</p>${info(c)}${worn().length?'<button class="sun" data-a="fit">Eşyayı yerleştir</button>':''}</div>`:`<div style="grid-column:1/-1">${none()}</div>`;
 $('mtabs').innerHTML=[['maskot','Maskotlar'],['kiyafet','Eşyalar'],['nadir','Nadir eşyalar'],['manzara','Manzaralar']].map(([v,t])=>btn('mtab',v,t,mtab===v)).join('');let H='';
 const wearing=(k,s)=>c?mascot(look(S.active,{[s]:k})):`<div class="solo">${relicSvg(k)}</div>`;
 if(mtab==='kiyafet')H=(c?'<p style="margin-bottom:12px">Bir eşya seçtikten sonra <b>Eşyayı yerleştir</b> düğmesiyle onu görselin üstünde sürükleyip boyutlandırabilirsin.</p>':'')+'<div class="gr">'+Object.entries(ITEMS).filter(([k,x])=>x.on||ownI(k)).sort((a,b)=>a[1].p-b[1].p).map(([k,x])=>{const on=S.wear[x.s]===k;return `<div class="it ${on?'on':''}">${wearing(k,x.s)}<h3>${x.n}</h3><p class="sm dim">${SL[x.s]}</p>${ownI(k)?btn('wear',k,on?'Kaldır':'Kullan',on,'alt'):price(x.p,'buyI',k)}</div>`}).join('')+'</div>';
 if(mtab==='nadir'){const R=ownR();H=R.length?'<div class="gr">'+R.map(k=>{const x=RELICS[k],on=S.wear[x.s]===k;return `<div class="it ${on?'on':''}">${wearing(k,x.s)}<h3>${x.n}</h3><p class="sm dim">${RAR[x.r]}</p>${btn('wear',k,on?'Kaldır':'Kullan',on,'alt')}</div>`}).join('')+'</div>':'<div class="card"><h3>Buradaki parçalar satılmıyor</h3><p>Her 10 saat çalışma kutuya bir anahtar getirir. Kutudan çıkanları burada maskotuna verirsin.</p></div>'}
 if(mtab==='manzara')H='<div class="gr" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr))">'+Object.entries(SCENES).map(([k,y])=>[k,sc(k),y.n,y.p]).map(([k,x,nn,pp])=>`<div class="it ${S.scene===k?'on':''}"><svg class="sc" viewBox="${x.low?600:0} 0 400 300" style="background:linear-gradient(${x.sky})">${(x.low||x.g)()}</svg><h3>${nn}</h3>${S.scene===k?'<b>Kullanılıyor</b>':S.scenes.includes(k)?btn('scene',k,'Kullan',0,'alt'):price(pp||300,'buyS',k)}</div>`).join('')+'</div>';
 if(mtab==='maskot'){const G=cust();H=G.length?'<p style="margin-bottom:12px">Bu maskotlar kutudan rastgele çıkar. Beklemek istemezsen puanınla da alabilirsin.</p><div class="gr">'+G.sort((x,y)=>has(y)-has(x)||x.r-y.r).slice(0,page).map(x=>`<div class="it ${S.active===x.id?'on':''}">${mascot(look(x.id,{}))}<h3>${h(x.name)}</h3><div>${info(x)}</div>${!has(x)?price(MP[x.r],'unl',x.id):S.active===x.id?'<b>Yanında</b>':btn('use',x.id,'Seç',0,'alt')}</div>`).join('')+'</div>'+more(G.length):'<div class="card"><h3>Henüz maskot yok</h3><p>Yönetici yeni maskot ekleyince burada ve kutuda görünür.</p></div>'}
 $('shop').innerHTML=H}
function pay(p){if(coins()<p){toast('Biraz daha çalışman gerekiyor');return false}S.spent+=p;return true}

function box(){const k=keys(),K=k.n+k.g,t=total(),left=600-t%600,ng=GOLD.find(x=>x>t),R=new Set(ownR()),ims=cust().filter(c=>c.img),won=ims.filter(has),lock=ims.filter(c=>!has(c));
 $('boxI').innerHTML=(K?`<button class="sun" style="font-size:19px;min-height:54px" data-a="open">${k.g?'Altın anahtarla aç':'Anahtarla aç'} (${K})</button>`:R.size||won.length?`<button class="sun" data-a="lid">${Chest.isOpen?'Kapağı kapat':'Kapağı aç'}</button>`:'<b>Kutu kilitli</b>')+`<div class="bar"><i style="width:${100-left/6}%"></i></div><p>Sonraki anahtara ${dur(left)} kaldı.${ng?` ${ng/60} saatte altın anahtar gelir, nadir ya da efsane parça garantidir.`:''}</p>`;

 const ML=[...won.slice().sort((x,y)=>(y.r||0)-(x.r||0)).map(c=>`<div class="rel r${c.r||0}"><div style="width:96px;margin:auto">${mascot(look(c.id,{}))}</div><h3>${h(c.name)}</h3><p class="sm dim">${RAR[c.r||0]}${c.d?'. '+h(c.d):''}</p>${btn('use',c.id,S.active===c.id?'Yanında':'Seç',S.active===c.id,'alt')}</div>`),...lock.map(c=>`<div class="rel"><div class="num q">?</div><h3>Gizli maskot</h3><p class="sm dim">${RAR[c.r||0]}. Kutudan çıkmayı bekliyor</p></div>`)];
 $('masN').textContent=`${ML.length-lock.length} / ${ML.length}`;$('masC').innerHTML=ML.slice(0,page).join('')+(ML.length>page?`<button class="alt" data-a="more">Daha fazla göster (${ML.length-page})</button>`:'');
 $('colN').textContent=`${R.size} / ${Object.entries(RELICS).filter(([i,x])=>x.on||R.has(i)).length}`;$('col').innerHTML=Object.entries(RELICS).filter(([i,x])=>x.on||R.has(i)).map(([i,x])=>{const o=R.has(i);return `<div class="rel ${o?'r'+x.r:'no'}">${relicSvg(i)}<h3>${o?x.n:'Gizli parça'}</h3><p class="sm dim">${RAR[x.r]}${o?'. '+x.d:''}</p>${o?btn('wear',i,S.wear[x.s]===i?'Kaldır':'Kullan',S.wear[x.s]===i,'alt'):''}</div>`}).join('');Chest.on()}
function openBox(){const k=keys();if(!k.n&&!k.g)return Chest.shake();const g=k.g>0,x=Math.random(),r=g?(x<.1?3:x<.42?2:1):(x<.02?3:x<.1?2:x<.36?1:0),have=new Set(ownR());
 const pool=[...Object.keys(RELICS).filter(i=>RELICS[i].on&&!have.has(i)).map(id=>({t:'r',id,r:RELICS[id].r})),...cust().filter(c=>c.img&&!has(c)).map(c=>({t:'m',id:c.id,r:c.r||0}))];
 let P=pool.filter(p=>p.r===r);if(!P.length&&g)P=pool.filter(p=>p.r>0);if(!P.length)P=pool;const ty=[...new Set(P.map(p=>p.t))];if(ty.length>1){const t=pick(ty);P=P.filter(p=>p.t===t)}
 g?S.used.g++:S.used.n++;const w=P.length?pick(P):null;let c=null;if(!w)S.bonus+=150;else if(w.t==='r')S.relics.push({id:w.id,at:iso()});else{c=cust().find(x=>x.id===w.id);win(c.id)}save();Chest.peek=0;Chest.lid(true);$('boxI').querySelectorAll('button').forEach(b=>b.disabled=true);
 setTimeout(()=>{ding();all();const q=w&&w.t==='r'&&RELICS[w.id];sheet(c?`<p style="text-align:center;font-weight:800">${RAR[c.r||0]} maskot</p><div class="live" style="width:210px;margin:auto">${mascot(look(c.id,{}),'laugh')}</div><h2 style="text-align:center">${h(c.name)}</h2>${c.d?`<p style="text-align:center">${h(c.d)}</p>`:''}<div style="text-align:center">${info(c)}</div><button class="go" data-a="pal" data-v="${c.id}">Yanıma al</button><button data-a="close">Koleksiyona koy</button>`:q?`<p style="text-align:center;font-weight:800">${RAR[q.r]} parça</p><div style="width:170px;margin:auto">${relicSvg(w.id)}</div><h2 style="text-align:center">${q.n}</h2><p style="text-align:center">${q.d}</p><button class="go" data-a="wear" data-v="${w.id}">Maskotuma ver</button><button data-a="close">Koleksiyona koy</button>`:'<h2>Kutudaki her şey senin!</h2><p>Bu anahtar 150 puana dönüştü. Yeni maskot eklenince kutu yeniden dolar.</p><button class="go" data-a="close">Harika</button>')},1700)}

/* ---------- 3B kutu ---------- */
const LR=-Math.PI/2,Chest={isOpen:false,o:0,ry:-.5,rx:.28,vy:0,sh:0,raf:0,key:'',
 on(){if(this.live)return this.fill();this.live=true;const go=()=>{if(!this.g)this.build();this.fill();cancelAnimationFrame(this.raf);this.frame()};if(window.THREE)return go();if(this.loading)return;this.loading=1;const s=document.createElement('script');s.src='three.min.js';s.onload=()=>{if(this.live)try{go()}catch{$('cv').hidden=true}};s.onerror=()=>{$('cv').hidden=true};document.head.append(s)},
 off(){this.live=false;cancelAnimationFrame(this.raf)},
 lid(v){this.isOpen=v},shake(){this.sh=1;toast(`Kilitli. Anahtar için ${dur(600-total()%600)} daha çalış.`)},
 tap(){const k=keys();if(k.n||k.g)return $('boxI').querySelector('button')?.click();this.peek=0;if(ownR().length||cust().some(c=>c.img&&has(c))){this.isOpen=!this.isOpen;box()}else this.shake()},
 build(){const T=THREE,c=$('cv'),R=this.R=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true});R.outputEncoding=T.sRGBEncoding;R.setPixelRatio(Math.min(2,devicePixelRatio));const s=this.s=new T.Scene();this.cam=new T.PerspectiveCamera(34,1,.1,60);
  s.add(new T.HemisphereLight(0xffffff,0x5a2038,.85));const l=new T.DirectionalLight(0xfff0d8,1.05);l.position.set(4,7,6);s.add(l);const g=this.g=new T.Group();s.add(g);
  const M=(c,r=.55,m=0,x={})=>new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:r,metalness:m,...x}),wood=this.mW=M(0xb81247,.45),dark=this.mD=M(0x8c0d38,.6),gold=this.mG=M(0xffc233,.3,.15),B=(w,h,d,m,x,y,z,p=g)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
  const out=this.mO=M(0xd0154f,.42),inn=this.mI=M(0x2a5f8a,.9),lidm=this.mL=M(0xd0154f,.42,0,{side:T.DoubleSide}),tr=this.tr=[],F=o=>(tr.push(o),o);
  B(3.2,.16,2.1,dark,0,-.86,0);B(3.2,1.6,.14,[wood,wood,wood,wood,out,inn],0,0,.98);B(3.2,1.6,.14,[wood,wood,wood,wood,inn,out],0,0,-.98);B(.14,1.6,1.82,[inn,out,wood,wood,wood,wood],-1.53,0,0);B(.14,1.6,1.82,[out,inn,wood,wood,wood,wood],1.53,0,0);B(2.92,.1,1.82,inn,0,-.45,0);
  for(const x of[-1.1,1.1])for(const z of[-1.07,1.07])F(B(.26,1.62,.05,gold,x,-.02,z));B(3.3,.14,2.2,gold,0,-.88,0);B(3.28,.12,.1,gold,0,.76,1.04);
  for(const x of[-1.4,1.4])for(const z of[-.85,.85]){const f=new T.Mesh(new T.SphereGeometry(.2,20,14),gold);f.position.set(x,-1.02,z);g.add(f)}
  const st=(r,d,m)=>{const p=new T.Shape();for(let i=0;i<10;i++){const q=i%2?r*.55:r,t=Math.PI/2+i*Math.PI/5;p[i?'lineTo':'moveTo'](q*Math.cos(t),q*Math.sin(t))}p.closePath();return new T.Mesh(new T.ExtrudeGeometry(p,{depth:d,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3}),m)};
  for(const x of[-.55,.55]){const q=st(.13,.02,gold);q.position.set(x,-.15,1.06);g.add(q);F(q)}
  const P=this.P=new T.Group();P.position.set(0,.82,-1.02);g.add(P);const cyl=(r,w,m,x)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,w,40,1,false,0,Math.PI),m);o.rotation.z=Math.PI/2;o.scale.x=.78;o.position.set(x,0,1.02);P.add(o);return o};
  cyl(1.05,3.2,[lidm,wood,wood],0);F(cyl(1.09,.26,gold,-1.1));F(cyl(1.09,.26,gold,1.1));B(3.2,.06,2.08,inn,0,-.01,1.02,P);B(3.28,.12,.1,gold,0,.05,2.06,P);
  const lk=this.lk=st(.4,.1,gold);lk.position.set(0,-.02,2.1);P.add(lk);const kh=new T.Mesh(new T.CylinderGeometry(.075,.075,.06,20),M(0x3a0f28));kh.rotation.x=Math.PI/2;kh.position.set(0,.03,2.27);P.add(kh);B(.06,.16,.06,M(0x3a0f28),0,-.08,2.27,P);
  this.pl=new T.PointLight(0xffd879,0,7);this.pl.position.set(0,.7,.1);g.add(this.pl);
  const C=document.createElement('canvas');C.width=C.height=128;const x=C.getContext('2d'),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#ffe9a8ee');gr.addColorStop(1,'#ffd05a00');x.fillStyle=gr;x.fillRect(0,0,128,128);this.gl=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(C),transparent:true,depthWrite:false,opacity:0}));this.gl.scale.set(5,3.4,1);this.gl.position.set(0,1.1,0);g.add(this.gl);
  this.it=new T.Group();g.add(this.it);this.paint();
  let d=null;c.onpointerdown=e=>{d={x:e.clientX,y:e.clientY,m:0};c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.m+=Math.abs(dx)+Math.abs(dy);this.ry+=dx*.01;this.vy=dx*.01;this.rx=Math.max(-.1,Math.min(.9,this.rx+dy*.006));d.x=e.clientX;d.y=e.clientY};c.onpointerup=()=>{if(d&&d.m<8)this.tap();d=null};c.onpointercancel=()=>d=null},
 sync(){this.skin();this.fill()},
 pal(){return theme==='kedi'?{wood:0x0b0f0c,dark:0x050705,gold:0x39ff5a,out:0x0e1410,in:0x0d3a18,glow:.45}:theme==='mari'?{wood:0xe58bb0,dark:0x4a2a35,gold:0x4a2a35,out:0xf9bdd5,in:0xfff0f6,glow:0}:{wood:0x6d0412,dark:0x120305,gold:0x3b3336,out:0xd30f28,in:0x2a0509,glow:0}},
 paint(){if(!this.mW)return;const p=this.pal();for(const[m,c]of[[this.mW,p.wood],[this.mD,p.dark],[this.mG,p.gold]])m.color.set(c).convertSRGBToLinear();this.mG.emissive.set(p.glow?0x1fbf3a:0).multiplyScalar(p.glow||0);for(const m of[this.mO,this.mL,this.mI])m.u=null;this.skin()},
 // görsel seçilmemişse temanın deseni
 pat(k){const T=this.tex??={},id=theme+k;if(T[id])return T[id];const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');if(theme==='kedi'){x.fillStyle='#0b100d';x.fillRect(0,0,512,512);x.strokeStyle='#39ff5a';x.lineWidth=5;for(let i=0;i<5;i++){x.globalAlpha=.9-i*.17;x.beginPath();x.moveTo(-20,90+i*92);x.lineTo(190,90+i*92);x.lineTo(250,150+i*92);x.lineTo(540,150+i*92);x.stroke()}}else if(theme==='mari'){x.fillStyle='#f7aecb';x.fillRect(0,0,512,512);x.fillStyle='#fff';for(let r=0;r<8;r++)for(let q=0;q<9;q++){x.beginPath();x.ellipse(q*64+(r%2?32:0),r*64+32,k==='out'?7:11,k==='out'?14:11,0,0,7);x.fill()}}else{x.fillStyle='#d30f28';x.fillRect(0,0,512,512);x.fillStyle='#120305';for(const[a,b,r]of[[90,110,58],[290,70,40],[440,190,62],[210,270,52],[70,400,44],[350,410,60],[500,440,30]]){x.beginPath();x.ellipse(a,b,k==='out'?r*.6:r,r,0,0,7);x.fill()}}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;if(k==='lid'){t.center.set(.5,.5);t.rotation=LR}return T[id]=t},
 skin(){if(!this.mO||!S)return;const c=SITE.chest||{};this.tr.forEach(o=>o.visible=c.trim!==false);const pl=this.pal();for(const[k,m,col]of[['out',this.mO,pl.out],['lid',this.mL,pl.out],['in',this.mI,pl.in]]){const u=imgUrl(c[k]);if(m.u===u)continue;m.u=u;if(!u){m.map=k==='in'?null:this.pat(k);m.color.set(k==='in'?col:0xffffff).convertSRGBToLinear();m.needsUpdate=true;continue}new THREE.TextureLoader().load(u,t=>{if(m.u!==u)return;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(k==='lid'){t.center.set(.5,.5);t.rotation=LR}m.map=t;m.color.set(0xffffff);m.needsUpdate=true})}},
 fill(){if(!this.it)return;this.skin();const R=[...cust().filter(c=>c.img&&has(c)).slice(-10).map(c=>({id:c.id,u:Img.url(c.id)})).filter(x=>x.u),...ownR().map(id=>({id,u:RELICS[id].u||undefined}))].slice(0,18),k=R.map(x=>x.id+(x.u||'')).join();if(k===this.key)return;this.key=k;this.it.clear();R.forEach(({id,u},i)=>{const[,,w,H]=u?[0,0,1,1]:BOX[RELICS[id].s].split(' ').map(Number),q=256/Math.max(w,H),im=new Image();im.onload=()=>{if(this.key!==k)return;const c=document.createElement('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,(256-w*q)/2,(256-H*q)/2,w*q,H*q);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const p=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));p.userData={i,n:R.length};this.it.add(p)};if(u)im.crossOrigin='anonymous';im.src=u||'data:image/svg+xml,'+encodeURIComponent(relicSvg(id,`width="${w*q}" height="${H*q}"`))})},
 frame(){if(!this.live)return;const now=performance.now()/1000,c=$('cv'),w=c.clientWidth,H=c.clientHeight;if(w&&(this.w!==w)){this.w=w;this.R.setSize(w,H,false);this.cam.aspect=w/H;this.cam.position.set(0,.9,Math.max(8.4,8.4*1.05/Math.min(1.05,this.cam.aspect)));this.cam.lookAt(0,.45,0);this.cam.updateProjectionMatrix()}
  this.o+=((this.isOpen?1:0)-this.o)*.055;this.ry+=this.vy;this.vy*=.93;this.sh*=.93;const g=this.g,o=this.o;g.rotation.set(this.rx,this.ry+Math.sin(now*.6)*.05,Math.sin(now*45)*.05*this.sh);g.position.y=-.1-o*.45;this.P.rotation.x=-o*1.9;this.pl.intensity=o*2.6;this.gl.material.opacity=o*.8;
  this.it.children.forEach(p=>{const{i,n}=p.userData,a=now*.35+i/n*6.283,r=n<2?0:Math.min(1.7,.7+n*.09);p.position.set(Math.cos(a)*r*o,-.1+o*(1.65+Math.sin(now*1.6+i)*.1),Math.sin(a)*r*.6*o);p.scale.setScalar(.02+o*(n>9?.62:.85));p.visible=o>.05});
  this.R.render(this.s,this.cam);this.raf=requestAnimationFrame(()=>this.frame())}};

/* ---------- Maskotların kendiliğinden söylediği sözler ---------- */
const bag={},word=k=>{const L=SITE.words?.[k]?.length?SITE.words[k]:WORDS[k],B=bag[k]??={};if(B.k!==L.join('|')||!B.l.length){B.k=L.join('|');B.l=L.slice().sort(()=>Math.random()-.5)}return String(B.l.pop())};
// panelde maskota söz yazıldıysa ara sıra onu söyler
const phrase=(k,c)=>c?.say&&Math.random()<.25?c.say:word(k);
function bubble(host,t){if(!host)return;host.querySelector('.bb')?.remove();const b=document.createElement('span');b.className='bb';b.textContent=t;host.append(b);setTimeout(()=>b.remove(),6000)}
const Talk={i:0,wait(){const r=S?.run;return r?.on&&r.mode!=='break'&&cur()==='odak'?90000+Math.random()*120000:cur()==='arkadas'?5000+Math.random()*5000:14000+Math.random()*16000},
 next(first){clearTimeout(this.i);this.i=setTimeout(()=>{this.go();this.next()},first||this.wait())},
 go(){if(!S||document.hidden||dlg.open)return;const v=cur(),r=S.run;
  if(v==='odak'){if(act()&&mood!=='laugh')say(phrase(!r?'bos':r.mode==='break'||!r.on?'mola':'calis',act()))}
  else if(v==='maskot'){if(act())bubble($('room').querySelector('.live'),phrase('bos',act()))}
  else if(v==='arkadas'){const L=[...document.querySelectorAll('.pr')].filter(e=>e.querySelector('.mas'));if(!L.length)return;const e=pick(L),p=people.find(x=>x.id===e.dataset.u);bubble(e,phrase(e.querySelector('.focus')?'calis':'bos',CAT.find(c=>c.id===p?.look?.m)))}}};

/* ---------- Dalgınlık kelebeği: çalışılmayan her an ortalıkta dolaşır ---------- */
const Fly={x:-80,y:200,t:0,next:0,away:0,
 busy(){const r=S?.run;return !S||(r&&r.on&&r.mode!=='break')},
 sync(){const on=!this.busy()&&Date.now()>this.away;$('fly').hidden=!on;if(on&&!this.raf){this.last=0;this.raf=requestAnimationFrame(t=>this.step(t))}},
 aim(){const w=innerWidth,H=innerHeight;const side=Math.random()<.5,band=Math.max(30,w*.22);this.tx=side?6+Math.random()*band:w-94-Math.random()*band;this.ty=80+Math.random()*Math.max(80,H-290);this.sp=40+Math.random()*55;if(Math.random()<.45)this.tell()},
 tell(){$('flyT').textContent=S.run?.mode==='break'?pick(['Dalgınlık yaklaşıyor!','Mola uzadı mı?','Dalgınlık yaklaşıyor!']):pick(['Dalgınlık yaklaşıyor!','Seni dersten koparacak!','Dalgınlık yaklaşıyor!']);$('flyT').className='on';clearTimeout(this.tm);this.tm=setTimeout(()=>$('flyT').className='',5000)},
 step(t){this.raf=0;if($('fly').hidden||document.hidden){this.last=0;if(!$('fly').hidden)setTimeout(()=>{if(!this.raf)this.raf=requestAnimationFrame(q=>this.step(q))},600);return}
  const d=Math.min(.05,(t-(this.last||t))/1000);if(!this.last&&this.tx===undefined){this.aim();this.tell()}this.last=t;const dx=this.tx-this.x,dy=this.ty-this.y,L=Math.hypot(dx,dy);if(L<14)this.aim();else{this.x+=dx/L*this.sp*d;this.y+=dy/L*this.sp*d}
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;if(calm){this.x=innerWidth-110;this.y=90}const yy=this.y+(calm?0:Math.sin(t/330)*13);$('fly').style.transform=`translate(${this.x.toFixed(1)}px,${yy.toFixed(1)}px)`;$('flyB').style.transform=`rotate(${Math.max(-24,Math.min(24,dx*.2))}deg)`;$('flyT').style.setProperty('--dx',(Math.max(112,Math.min(innerWidth-112,this.x+44))-this.x-44)+'px');
  this.raf=requestAnimationFrame(q=>this.step(q))},
 shoo(){this.away=Date.now()+180000;$('fly').hidden=true;toast('Dalgınlığı kovdun! Şimdi tam çalışma zamanı.');setTimeout(()=>this.sync(),181000)}};

/* ---------- Pencereler ---------- */
let armed='',fitDirty=0;const dlg=$('dlg');function sheet(H){$('sh').innerHTML=H;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('close',()=>{if(fitDirty){fitDirty=0;save();all()}if(S&&!S.run&&Sound.id)Sound.stop()});
let tt;function toast(t,ms=2800){const x=$('toast');(dlg.open?dlg:document.body).append(x);x.textContent=t;x.className='on';clearTimeout(tt);tt=setTimeout(()=>x.className='',ms)}
let sy;function say(t){$('say').textContent=t;$('say').className='on';clearTimeout(sy);sy=setTimeout(()=>$('say').className='',6000)}
const subOpts=v=>S.subs.map(s=>`<option ${s.n===v?'selected':''}>${h(s.n)}</option>`).join('');
const runs=()=>S.run&&S.run.mode!=='break';
// ders sayaç çalışırken de değişebilir; kayıt son yazılan adla yapılır
function setSub(n){S.sub=n;if(runs()&&S.run.sub!==n){S.run.sub=n;S.run.task='';save();pub();toast('Bu çalışma '+n+' olarak kaydedilecek')}else save();dlg.close();all()}
const subSheet=()=>sheet(`<h2>Ne çalışıyorsun?</h2><form data-f="sub" class="row"><input id="subN" class="grow" style="width:auto" maxlength="30" placeholder="Ders adını yaz" aria-label="Ders adı" autocomplete="off"><button class="go">Tamam</button></form>${runs()?'<p class="sm dim">Sayaç durmaz. Sürenin tamamı seçtiğin derse yazılır.</p>':''}${S.subs.map(s=>`<div class="row" style="flex-wrap:nowrap"><button class="li" data-a="sub" data-v="${h(s.n)}" aria-pressed="${(runs()?S.run.sub:S.sub)===s.n}"><i class="dot" style="background:${s.c}"></i>${h(s.n)}</button><button data-a="subdel" data-v="${h(s.n)}">Sil</button></div>`).join('')}`);
const sndSheet=()=>sheet(`<h2>Arka plan sesi</h2><label>Ses düzeyi<input type="range" id="vol" min="0" max="1" step=".05" value="${S.vol}"></label><div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${Object.entries(SND).map(([k,n])=>btn('snd',k,n,S.snd===k,'li')).join('')}</div><p class="sm dim">Dokununca dinlersin. Sayaç başlayınca ses kendiliğinden açılır. Ses gelmiyorsa telefonunun sessiz modunu kapat.</p><button class="go" data-a="close">Tamam</button>`);
const BAD=[['İlk adım','İlk çalışmanı kaydet',()=>ses().length>0],['10 saat','Toplam 10 saat çalış',()=>total()>=600],['100 saat','Toplam 100 saat çalış',()=>total()>=6000],['7 gün seri','Bir hafta ara verme',()=>streak()>=7],['Maraton','Bir günde 6 saat çalış',()=>{const d={};ses().forEach(s=>d[s.d]=(d[s.d]||0)+s.m);return Object.values(d).some(x=>x>=360)}],['Erkenci','Sabah 7’den önce başla',()=>ses().some(s=>s.src==='t'&&+s.t.slice(0,2)<7&&+s.t.slice(0,2)>3)],['Çok yönlü','5 farklı ders çalış',()=>new Set(ses().map(s=>s.sub)).size>=5],['Koleksiyoncu','5 nadir parça topla',()=>S.relics.length>=5]];
let newPic=null;
function profil(){if(!S)return;newPic=null;const t=total(),l=lvl(t),nx=l*l*60;sheet(`<div class="ph"><span class="av" id="pAv">${pic(S.pic,look())}</span><div class="grow"><h2>${h(S.nick)}</h2><p class="dim">Seviye ${l}, ${rank(l)}. Sonraki seviyeye ${dur(nx-t)}.</p></div></div><form data-f="prof" style="display:grid;gap:12px"><label>Takma ad<input id="pNick" maxlength="20" required value="${h(S.nick)}"></label><label>Profil fotoğrafı<input type="file" id="pPic" accept="image/*"></label><div class="row"><button class="go grow">Kaydet</button>${S.pic?'<button type="button" class="alt" data-a="picdel">Fotoğrafı kaldır</button>':''}</div></form><h3>Tema</h3><div class="themes">${themes()}</div><h3>Rozetler</h3><div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${BAD.map(([n,d,f])=>{const o=f();return `<div class="card" style="padding:12px;gap:2px;background:${o?'var(--sun)':'var(--field)'};color:${o?'#3a0f28':'inherit'}"><b>${n}</b><span class="sm">${o?'Kazanıldı':d}</span></div>`}).join('')}</div><details><summary style="font-weight:800;padding:10px 0">Şifremi değiştir</summary><form data-f="pw" class="row"><input id="pw1" class="grow" style="width:auto" type="password" minlength="8" required autocomplete="new-password" placeholder="Yeni şifre" aria-label="Yeni şifre"><button class="alt">Değiştir</button></form></details>${admin?'<a class="go" style="display:block;text-align:center;border-radius:14px;padding:11px;font-weight:800;text-decoration:none" href="yonetim.html">Yönetim paneli</a>':''}<button class="alt" data-a="out">Çıkış yap</button>${admin?'':'<button class="dim" data-a="wipe">Hesabımı sil</button>'}`)}
const themes=()=>Object.entries(THEMES).map(([k,n])=>`<button type="button" class="th-${k}" data-a="theme" data-v="${k}" aria-pressed="${theme===k}"><b>${n}</b></button>`).join('');
async function shrink(f){const u=URL.createObjectURL(f),i=new Image();try{await new Promise((r,j)=>{i.onload=r;i.onerror=j;i.src=u});const c=document.createElement('canvas');c.width=c.height=112;const s=Math.min(i.width,i.height);c.getContext('2d').drawImage(i,(i.width-s)/2,(i.height-s)/2,s,s,0,0,112,112);return c.toDataURL('image/jpeg',.8)}catch{toast('Bu dosya açılamadı, başka bir fotoğraf dene');return null}finally{URL.revokeObjectURL(u)}}

/* eşya yerleştirme */
let fs='';const SN={head:'Baş',face:'Yüz',neck:'Boyun',body:'Giysi',hold:'El',halo:'Sırt'};
function fitSheet(){const W=worn();if(!W.includes(fs))fs=W[0];const f=act().fit?.[fs]||{};sheet(`<h2>Eşyayı yerleştir</h2><div id="fitP">${mascot(look())}</div><p class="sm dim">Parçayı seç, sonra görselin üstünde sürükle.</p><div class="row ch">${W.map(s=>btn('fits',s,ANY(S.wear[s]).n,fs===s,'alt')).join('')}</div><label>Boyut<input type="range" id="fS" min=".3" max="2.6" step=".02" value="${f.s??1}"></label><label>Açı<input type="range" id="fR" min="-90" max="90" step="1" value="${f.r??0}"></label><div class="row"><button class="go grow" data-a="fitok">Tamam</button><button class="alt" data-a="fit0">Sıfırla</button></div>`);
 const b=$('fitP');let p=null;b.onpointerdown=e=>{p=[e.clientX,e.clientY];b.setPointerCapture(e.pointerId)};b.onpointermove=e=>{if(!p)return;const k=200/(b.clientWidth-20),o=fitv();fitDirty=1;o.x=(o.x||0)+(e.clientX-p[0])*k;o.y=(o.y||0)+(e.clientY-p[1])*k;p=[e.clientX,e.clientY];refit()};b.onpointerup=b.onpointercancel=()=>p=null}
const fitv=()=>{const c=S.fits[S.active]??={};return c[fs]??={x:0,y:0,s:1,r:0}},refit=()=>{$('fitP').innerHTML=mascot(look())};

/* ---------- Dokunuşlar ---------- */
const sure=(k,b,t)=>{if(armed===k){armed='';return true}armed=k;b.textContent=t;setTimeout(()=>{if(armed===k){armed=''}},4000);return false};
const A={shoo(){Fly.shoo()},profil,theme(v){setTheme(v||nextTheme());if(S){S.theme=theme;save();all()}document.querySelectorAll('.themes [data-v]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===theme))},manual(){sheet(`<h2>Geçmiş çalışma ekle</h2><p class="dim">Sayacı açmayı unuttuysan süreyi buraya yaz.</p><form data-f="man" style="display:grid;gap:14px"><div class="row ch"><button type="button" class="alt grow" data-a="mday" data-v="0">Bugün</button><button type="button" class="alt grow" data-a="mday" data-v="-1">Dün</button></div><label>Tarih<input type="date" id="mD" required value="${iso()}" max="${iso()}"></label><div class="row" style="flex-wrap:nowrap"><label class="grow">Saat<input id="mH" type="number" inputmode="numeric" min="0" max="16" value="1"></label><label class="grow">Dakika<input id="mM" type="number" inputmode="numeric" min="0" max="59" value="0"></label></div><label>Ders<select id="mS">${subOpts(S.sub)}</select></label><button class="go">Kaydet</button></form>`)},
 mday(v){$('mD').value=add(iso(),+v)},mode(v){S.mode=v;save();stage()},len(v){S.len=+v;save();stage()},
 custom(){sheet(`<h2>Kaç dakika?</h2><form data-f="len" style="display:grid;gap:14px"><label>Süre (1 ile 240 dakika arası)<input id="cL" type="number" inputmode="numeric" min="1" max="240" required value="${S.len}"></label><button class="go">Ayarla</button></form>`)},
 subject:subSheet,sub(v){setSub(v)},subdel(v){if(S.subs.length<2)return toast('En az bir ders kalmalı');S.subs=S.subs.filter(s=>s.n!==v);if(S.sub===v)S.sub=S.subs[0].n;save();subSheet();all()},
 sound:sndSheet,snd(v){S.snd=v;save();snd();sndSheet();stage()},start,pause,finish(){finish(false)},cancel(v,b){if(sure('cancel',b,'Silinsin mi?')){S.run=null;clearInterval(iv);Sound.stop();save();pub();stage();Talk.next(12000)}},
 fix(){const m=Math.min(Math.floor(S.run.acc/60),Math.max(1,+$('fixM').value||0));dlg.close();done(m*60)},
 brk(v){dlg.close();location.hash='odak';brk(+v)},close(){dlg.close()},tobox(){dlg.close();location.hash='kutu'},
 poke(){if(mood==='laugh')return;mood='laugh';stage();say(S.run?.on?pick(['Hey, gıdıklanıyorum! Hadi derse.','Az kaldı, devam!']):pick(['Hihi! Bugün ne çalışıyoruz?','Seni gördüğüme sevindim.','25 dakikacık, var mısın?']));setTimeout(()=>{mood='idle';stage()},2200)},
 goal(){sheet(`<h2>Günlük hedefin</h2><div style="display:grid;gap:8px;grid-template-columns:repeat(3,1fr)">${[30,60,90,120,180,240,300,360,480].map(m=>btn('setgoal',m,dur(m),S.goal===m,'li')).join('')}</div>`)},setgoal(v){S.goal=+v;save();dlg.close();all()},
 exam(){sheet(`<h2>Geri sayım</h2><form data-f="exam" style="display:grid;gap:14px"><label>Adı<input id="eN" maxlength="40" required value="${h(S.exam?.n)}" placeholder="Örneğin matematik finali"></label><label>Tarih<input id="eD" type="date" required value="${h(S.exam?.d)}"></label><button class="go">Kaydet</button>${S.exam?'<button type="button" data-a="examdel">Kaldır</button>':''}</form>`)},examdel(){S.exam=null;save();dlg.close();all()},
 tdone(v){const k=S.tasks.find(x=>x.id===v);k.ok=!k.ok;if(k.ok&&S.task===v)S.task='';save();home()},tpick(v){const k=S.tasks.find(x=>x.id===v);if(S.task===v)S.task='';else{S.task=v;if(S.subs.some(s=>s.n===k.sub))S.sub=k.sub}save();home()},tdel(v){S.tasks=S.tasks.filter(x=>x.id!==v);if(S.task===v)S.task='';save();home()},
 per(v){per=v;off=0;stats()},off(v){off=Math.min(0,off+ +v);stats()},sdel(v,b){if(!sure('s'+v,b,'Emin misin?'))return;for(const k in LOG){if(!LOG[k].s)continue;const i=LOG[k].s.findIndex(s=>s.id===v);if(i>=0){LOG[k].s.splice(i,1);save(k);pub()}}all()},
 lper(v){lper=v;board()},async cheer(v,b){b.disabled=true;const m=cheers.find(c=>c.id===uid),t=iso();try{await db.doc('cheers/'+uid).set({day:t,to:{...(m?.day===t?m.to:{}),[v]:1}});toast('Alkışın iletildi')}catch(e){fail(e);b.disabled=false}},
 mtab(v){mtab=v;shop()},use(v){S.active=v;save();pub();all();toast(mname()+' artık yanında')},buyI(v){if(pay(ITEMS[v].p)){S.items.push(v);S.wear[ITEMS[v].s]=v;save();pub();all();ding()}},buyS(v){if(pay(SCENES[v].p)){S.scenes.push(v);S.scene=v;save();all();ding()}},scene(v){S.scene=v;save();all()},
 wear(v){const x=ANY(v);if(S.wear[x.s]===v)delete S.wear[x.s];else S.wear[x.s]=v;save();pub();if(dlg.open)dlg.close();all()},

 more(){page+=24;all()},unl(v){const c=CAT.find(x=>x.id===v);if(pay(MP[c.r])){win(v);S.active=v;save();pub();all();ding();toast(c.name+' koleksiyonuna eklendi')}},
 pals(){const L=mine().map(x=>x.id);sheet(`<h2>Çalışırken yanında kim olsun?</h2><div class="gr" style="grid-template-columns:repeat(auto-fill,minmax(98px,1fr))">${L.slice().reverse().slice(0,60).map(k=>`<button class="li" style="display:grid;text-align:center;gap:2px;padding:8px" data-a="pal" data-v="${k}" aria-pressed="${S.active===k}">${mascot(look(k))}<span class="sm">${h(mname(k))}</span></button>`).join('')}</div>`)},pal(v){S.active=v;save();pub();dlg.close();all();say(act()?.say||'Buradayım!')},
 fit:fitSheet,fits(v){fs=v;fitSheet()},fitok(){dlg.close()},fit0(){if(S.fits[S.active])delete S.fits[S.active][fs];fitDirty=1;fitSheet()},
 open:openBox,lid(){Chest.lid(!Chest.isOpen);box()},picdel(){S.pic='';save();pub();all();profil()},solo(){location.reload()},
 async wipe(v,b){if(!sure('wipe',b,'Tüm kayıtların silinecek ve geri gelmeyecek. Silmek için tekrar dokun.'))return;const r=await hesap('deleteMe');if(!r.ok)return toast('Hesap silinemedi, tekrar dene.');await sb.auth.signOut({scope:'local'});location.reload()},
 async out(){while(Object.values(busy).some(Boolean))await new Promise(r=>setTimeout(r,150));await sb.auth.signOut({scope:'local'});location.reload()},jm(v){join(v)}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled&&Object.hasOwn(A,b.dataset.a)&&(S||b.dataset.a==='solo'||b.dataset.a==='jm'||b.dataset.a==='theme'))A[b.dataset.a](b.dataset.v,b)});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='fS'||t.id==='fR'){fitv()[t.id==='fS'?'s':'r']=+t.value;fitDirty=1;refit()}if(e.target.id==='vol'){S.vol=+e.target.value;if(Sound.m)Sound.m.gain.value=S.vol}});
document.addEventListener('change',async e=>{const i=e.target.id;if(i==='vol')save();if((i==='jPic'||i==='pPic')&&e.target.files[0]){newPic=await shrink(e.target.files[0]);if(newPic)$(i==='jPic'?'jAv':'pAv').innerHTML=pic(newPic)}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.id||e.target.dataset.f;
 if(f==='jf')return submitJoin();
 if(f==='pw'){sb.auth.updateUser({password:$('pw1').value}).then(({error})=>{if(!error)$('pw1').value='';toast(error?'Şifre değiştirilemedi. Daha güçlü bir şifre dene.':'Şifren değişti')});return}
 if(f==='tf'){const t=$('taskText').value.trim();if(!t)return;S.tasks.unshift({id:rid(),t,sub:S.sub});S.tasks=S.tasks.slice(0,80);$('taskText').value='';save();home()}
 if(f==='sub'){const n=$('subN').value.trim();if(!n)return;const o=S.subs.find(s=>s.n.toLocaleLowerCase('tr')===n.toLocaleLowerCase('tr'));if(!o)S.subs.push({n,c:COLORS[S.subs.length%10]});setSub(o?o.n:n)}
 if(f==='len'){S.len=Math.max(1,Math.min(240,Math.round(+$('cL').value||25)));save();dlg.close();stage()}
 if(f==='exam'){S.exam={n:$('eN').value.trim(),d:$('eD').value};save();dlg.close();all()}
 if(f==='prof'){S.nick=$('pNick').value.trim()||S.nick;if(newPic)S.pic=newPic;save();pub();all();dlg.close();toast('Profilin güncellendi')}
 if(f==='man'){const d=$('mD').value,m=Math.round((+$('mH').value||0)*60+(+$('mM').value||0));if(!d||d>iso())return toast('Gelecek bir gün seçilemez');if(m<1)return toast('En az 1 dakika yaz');if(sum(d,d)+m>1200)return toast('Bir güne en fazla 20 saat yazılabilir');const n=new Date(),k0=keys();record({d,t:pad(n.getHours())+':'+pad(n.getMinutes()),m,sub:$('mS').value,task:'',p:Math.floor(m/2),src:'m'});dlg.close();all();const k1=keys();toast(`${dur(m)} eklendi, ${Math.floor(m/2)} puan geldi`+(k1.n+k1.g>k0.n+k0.g?'. Yeni anahtarın var!':''))}});
boot();
}
