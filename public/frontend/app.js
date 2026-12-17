import { jenisLabel, RME1, rmSpec2, rmSpecs, CODE, REKAP, ROOTS, ROOT_DEF, CATS, CAT_DEF, score } from './audit-spec.js';
const $=id=>document.getElementById(id);
const privateViewIds=['app','pickModal','tlModal','usrModal','okModal','rkModal','exModal'];
const initialViews=privateViewIds.map(id=>({id,html:$(id).innerHTML}));
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=d=>{const p=d.slice(0,10).split('-');return p[2]+'/'+p[1]+'/'+p[0]};
const fmtTs=t=>fmt(t)+' '+t.slice(11,16);
function addDays(d,n){const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function inRange(d,f,t){return (!f||d>=f)&&(!t||d<=t)}
const jakartaDate=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date());
function umur(l){return Number(jakartaDate().slice(0,4))-Number(l.slice(0,4))}
const initials=n=>n.replace(/^(dr\.|Ns\.)\s*/i,'').split(/[\s,]+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();

let users=[],records=[],findings=[],notifs=[],cur=null;
const userById=id=>users.find(u=>u.id===id);
const recById=id=>records.find(r=>r.id===id);
function defAssignee(f,r){
 if(f.jenis==='Audit Coding')return (users.find(u=>u.role==='Coder'&&u.aktif)||{}).id||0;
 if(/Keperawatan/i.test(f.item))return (users.find(u=>u.role==='Perawat'&&u.aktif)||{}).id||r.dpjpId;
 return r.dpjpId;
}
function activeF(r){return findings.filter(f=>f.recId===r.id&&f.status!=='Selesai')}
function stRME(r){return !r.rmDone?'Belum Diaudit':activeF(r).some(f=>f.jenis==='Audit Dokumen')?'Belum Sesuai':'Sesuai'}
function stCode(r){return !r.codeDone?'Belum Diaudit':activeF(r).some(f=>f.jenis==='Audit Coding')?'Belum Sesuai':'Sesuai'}
function auditStatus(r){const n=(r.rmDone?1:0)+(r.codeDone?1:0);return n===0?'Belum Diaudit':n===1?'Dalam Audit':'Selesai Audit'}
function siap(r){return r.rmDone&&r.codeDone&&activeF(r).length===0}
function stVerif(r){
 if(!r.rmDone&&!r.codeDone)return '-';
 const fs=findings.filter(f=>f.recId===r.id);
 if(!fs.length)return r.rmDone&&r.codeDone?'Tanpa Temuan':'-';
 if(fs.some(f=>f.status==='Belum'))return 'Belum Ditindaklanjuti';
 if(fs.some(f=>f.status==='Proses'))return fs.some(f=>f.status==='Proses'&&f.phase==='dilengkapi')?'Perlu Dicek':'Dalam Proses';
 return 'Selesai';
}
/* ================= UI HELPERS ================= */
const PG={data:1,tm:1,cl:1,pk:1,pb:1};const SZ=10;
function badge(t,cls){const m={'Belum Diaudit':'b-gray','Dalam Audit':'b-warn','Selesai Audit':'b-ok','Sesuai':'b-ok','Belum Sesuai':'b-bad','Siap':'b-ok','Belum Siap':'b-bad','Belum':'b-bad','Proses':'b-warn','Selesai':'b-ok','Sudah Diajukan':'b-info','Belum Diajukan':'b-gray','Belum Ditindaklanjuti':'b-bad','Dalam Proses':'b-warn','Perlu Dicek':'b-info','Tanpa Temuan':'b-ok'};return `<span class="badge ${cls||m[t]||'b-info'}">${t}</span>`}
function nilaiBadge(f){return badge(f.nilai,f.nilaiV==='TDD'?'b-gray':f.nilaiV==='TL'?'b-warn':'b-bad')}
const PHASE={diminta:'Menunggu dilengkapi',dikembalikan:'Dikembalikan ke petugas',dilengkapi:'Perlu dicek verifikator'};
function stBadge(f){return badge(f.status)+(f.status==='Proses'&&f.phase?`<span class="sub">${PHASE[f.phase]}</span>`:'')}
function pager(id,total,page,key,rerender,unit){
 const pages=Math.max(1,Math.ceil(total/SZ));if(page>pages){PG[key]=page=pages}
 const a=total?(page-1)*SZ+1:0,b=Math.min(total,page*SZ);
 $(id).innerHTML=`<span>Menampilkan ${a}–${b} dari ${total} ${unit||'data'}</span><span class="pg"><button class="btn sm" ${page<=1?'disabled':''} onclick="PG.${key}--;${rerender}()">‹ Sebelumnya</button><span>Hal. ${page}/${pages}</span><button class="btn sm" ${page>=pages?'disabled':''} onclick="PG.${key}++;${rerender}()">Berikutnya ›</button></span>`;
 return (page-1)*SZ;
}
function period(p){return [$(p+'-from').value,$(p+'-to').value]}
function resetPeriod(p,fn){$(p+'-from').value='';$(p+'-to').value='';if(p!=='dash')PG[p]=1;fn()}
function showToast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(window.tt);window.tt=setTimeout(()=>t.classList.remove('show'),3200)}
function openModal(id){$(id).classList.add('open')}
function closeModal(id){$(id).classList.remove('open')}
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let okActs=[];
function showSuccess(o){
 okActs=o.actions||[];
 $('okBox').innerHTML=`<div class="pop"><div class="ok-ic">${CHECK}</div><h3>${o.title}</h3><p>${o.msg}</p>${o.stats?`<div class="stats">${o.stats.map(s=>`<div><small>${s[0]}</small><b>${s[1]}</b></div>`).join('')}</div>`:''}<div class="btns">${okActs.map((a,i)=>`<button class="btn ${a.cls||''}" onclick="okAct(${i})">${a.label}</button>`).join('')}</div></div>`;
 openModal('okModal');
}
function okAct(i){closeModal('okModal');const f=okActs[i].fn;if(f)f()}
const sortRec=(a,b)=>b.tgl.localeCompare(a.tgl)||b.id-a.id;
const isV=()=>cur&&cur.role==='Verifikator';

/* ================= AUTH ================= */
function togglePw(){const i=$('lgPass');i.type=i.type==='password'?'text':'password';$('pwBtn').textContent=i.type==='password'?'Lihat':'Sembunyikan'}
let pending=false,revision=-1,epoch='',sessionGeneration=0;
async function api(endpoint,payload){
 const res=await fetch('/api/'+endpoint,payload===undefined?{cache:'no-store'}:{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
 });
 if(res.status===204)return null;
 const result=await res.json();
 if(!res.ok){const error=new Error(result.error);error.status=res.status;throw error}
 return result;
}
function receive(state){
 const switched=cur&&(cur.id!==state.actor.id||cur.role!==state.actor.role);
 const reset=epoch&&epoch!==state.epoch;
 ({users,records,findings,notifs,revision,epoch,actor:cur}=state);
 if(reset||switched){clearViews();enterApp();return}
 for(const key of ['rm','code','view','tl']){
  if(!S[key])continue;
  const rec=recById(S[key].rec.id);
  if(rec)S[key].rec=rec;else S[key]=null;
 }
}
function clearViews(){
 for(const {id,html} of initialViews){
  $(id).innerHTML=html;
  $(id).classList.remove('open');
 }
 S.rm=S.code=S.view=S.tl=null;
 ACC.tab='akun';okActs=[];NAV.length=0;
 for(const key of Object.keys(PG))PG[key]=1;
}
function leaveApp(message){
 sessionGeneration++;cur=null;revision=-1;epoch='';users=[];records=[];findings=[];notifs=[];
 clearViews();$('app').hidden=true;$('auth').hidden=false;$('lgUser').value='';$('lgPass').value='';
 if(message)showToast(message);
}
async function command(endpoint,payload={},onError=showToast){
 if(!cur||pending)return null;
 pending=true;
 try{
  const result=await api(endpoint,{...payload,epoch});
  if(result.state){receive(result.state);updateBell()}
  else leaveApp();
  return result.info;
 }catch(error){
  if(error.status===401)leaveApp(error.message);
  else onError(error.status?error.message:'Koneksi ke server gagal. Coba lagi.');
  return null;
 }finally{pending=false}
}
async function doLogin(){
 if(pending||cur)return;
 const e=$('lgErr');
 pending=true;$('lgBtn').disabled=true;
 try{
  const result=await api('login',{username:$('lgUser').value,password:$('lgPass').value});
  sessionGeneration++;receive(result.state);
  $('lgPass').value='';e.hidden=true;enterApp();
 }catch(error){
  e.textContent=error.status?error.message:'Koneksi ke server gagal. Coba lagi.';e.hidden=false;
 }finally{pending=false;$('lgBtn').disabled=false}
}
async function logout(){
 if(pending)return;
 pending=true;
 try{await api('logout',{});leaveApp('Anda telah keluar dari sistem.')}
 catch{showToast('Gagal keluar. Periksa koneksi dan coba lagi.')}
 finally{pending=false}
}
const MENUS={V:[['dashboard','Dashboard'],['data','Data Pasien'],['audit-rm','Audit Dokumen RME'],['audit-code','Audit Coding'],['temuan','Temuan & Perbaikan'],['claim','Kesiapan Klaim'],['laporan','Laporan Audit'],['akun','Pengguna & Akun']],
 S:[['perbaikan','Permintaan Perbaikan'],['akun','Pengaturan Akun']]};
const ALLOW={V:['dashboard','data','audit-rm','audit-code','rme-view','temuan','claim','laporan','notif','akun'],S:['perbaikan','rme-view','notif','akun']};
const allowed=id=>(isV()?ALLOW.V:ALLOW.S).includes(id);
const homePage=()=>isV()?'dashboard':'perbaikan';
function enterApp(){
 $('auth').hidden=true;$('app').hidden=false;
 $('uAv').textContent=initials(cur.nama);$('uName').textContent=cur.nama.replace(/,.*$/,'');$('uRole').textContent=cur.role;
 $('sfName').textContent=cur.nama.replace(/,.*$/,'');$('sfRole').textContent='Peran: '+cur.role;
 $('nav').innerHTML=(isV()?MENUS.V:MENUS.S).map(m=>`<button data-page="${m[0]}" onclick="go('${m[0]}')">${m[1]}${m[0]==='perbaikan'?'<span class="cnt" id="navCnt" hidden></span>':''}</button>`).join('');
 NAV.length=0;go(homePage());updateBell();
 if(window.innerWidth<=950)document.body.classList.add('side-closed');
}
function toggleSide(){document.body.classList.toggle('side-closed')}

/* ================= NAVIGASI ================= */
const NAV=[];let curPage='',canHist=true;
const TITLES={};
function go(id,noPush){
 if(!cur)return;if(!allowed(id))id=homePage();
 if(!noPush&&NAV[NAV.length-1]!==id){NAV.push(id);if(NAV.length>40)NAV.shift();try{history.pushState({v:1},'')}catch(e){canHist=false}}
 show(id);
 if(window.innerWidth<=950)document.body.classList.add('side-closed');
}
function show(id){
 curPage=id;
 document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));$(id).classList.add('active');
 const navId=id==='rme-view'||id==='notif'?([...NAV].reverse().find(x=>x!=='rme-view'&&x!=='notif')||''):id;
 document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===navId));
 document.querySelectorAll('.back').forEach(b=>b.hidden=NAV.length<2);
 closeDD();window.scrollTo(0,0);RENDER[id]();
}
function back(){
 if(NAV.length>1){if(canHist){try{history.back();return}catch(e){}}NAV.pop();show(NAV[NAV.length-1])}else go(homePage())
}
window.addEventListener('popstate',()=>{
 if(!cur)return;
 if(NAV.length>1){NAV.pop();show(NAV[NAV.length-1])}else{try{history.pushState({v:1},'')}catch(e){}}
});

/* ================= NOTIFIKASI ================= */
const myNotifs=()=>notifs.filter(n=>n.to===cur.id).sort((a,b)=>b.ts.localeCompare(a.ts)||b.id-a.id);
const myUnread=()=>myNotifs().filter(n=>!n.read).map(n=>n.id);
function updateBell(){
 const n=myUnread().length;$('bellN').hidden=!n;$('bellN').textContent=n>99?'99+':n;
 const c=$('navCnt');if(c){const k=findings.filter(f=>f.assignee===cur.id&&f.status==='Proses'&&f.phase!=='dilengkapi').length;c.hidden=!k;c.textContent=k}
}
const NI_ICON={tag:'Permintaan',diterima:'Diterima',dikembalikan:'Dikembalikan',selesai:'Selesai',pengingat:'Pengingat'};
function niHTML(n,full){return `<button class="ni ${n.read?'':'unread'}" onclick="notifOpen(${n.id})"><b>${esc(n.title)}</b><span>${esc(n.msg)}</span><small>${fmtTs(n.ts)}</small></button>`}
function toggleBell(e){e.stopPropagation();const d=$('bellDD');const open=d.hidden;closeDD();if(!open)return;
 const l=myNotifs().slice(0,6);
 d.innerHTML=`<div class="bell-h"><span>Notifikasi</span><button onclick="readAll()">Tandai semua dibaca</button></div><div class="nl">${l.map(n=>niHTML(n)).join('')||'<div class="nodata" style="padding:20px;text-align:center">Belum ada notifikasi</div>'}</div><div class="bell-f"><button onclick="closeDD();go('notif')">Lihat semua</button></div>`;
 d.hidden=false}
function toggleUserMenu(e){e.stopPropagation();const d=$('userDD');const open=d.hidden;closeDD();d.hidden=!open}
function closeDD(){$('bellDD').hidden=true;$('userDD').hidden=true}
document.addEventListener('click',e=>{if(!e.target.closest('.dd'))closeDD()});
async function readAll(){
 if(!await command('notifications',{id:'all'}))return;
 closeDD();if(curPage==='notif')renderNotif();
}
async function notifOpen(id){
 if(!await command('notifications',{id}))return;
 closeDD();
 const n=notifs.find(x=>x.id===id),f=n&&findings.find(x=>x.id===n.fid);
 if(!f){showToast('Temuan terkait tidak ditemukan.');return}
 go(isV()?'temuan':'perbaikan');openFinding(f.id);
}
function renderNotif(){
 const fl=$('nFilter').value;let l=myNotifs();if(fl==='unread')l=l.filter(n=>!n.read);
 $('nList').innerHTML=l.length?`<div style="border:1px solid var(--line);border-radius:8px;overflow:hidden">${l.map(n=>niHTML(n)).join('')}</div>`:'<div class="nodata" style="padding:20px;text-align:center">Tidak ada notifikasi</div>';
}

/* ================= DASHBOARD ================= */
function donut(items,label){
 const total=items.reduce((a,b)=>a+b.v,0),r=52,c=2*Math.PI*r;let off=0;
 let s=`<svg viewBox="0 0 140 140" class="donut" role="img" aria-label="${label}"><circle cx="70" cy="70" r="${r}" fill="none" stroke="#eef2f6" stroke-width="20"/>`;
 items.forEach(it=>{if(!it.v)return;const len=it.v/total*c;s+=`<circle cx="70" cy="70" r="${r}" fill="none" stroke="${it.c}" stroke-width="20" stroke-dasharray="${len} ${c-len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"><title>${it.l}: ${it.v}</title></circle>`;off+=len});
 s+=`<text x="70" y="69" text-anchor="middle" font-size="24" font-weight="700" fill="#243447">${total}</text><text x="70" y="87" text-anchor="middle" font-size="10" fill="#6b7c93">${label}</text></svg>`;
 return `<div class="donut-wrap">${s}<ul class="legend">${items.map(it=>`<li><i style="background:${it.c}"></i>${it.l}<span>${it.v}<em>${total?Math.round(it.v/total*100):0}%</em></span></li>`).join('')}</ul></div>`;
}
function stackRow(title,items){
 const total=items.reduce((a,b)=>a+b.v,0);
 return `<div class="stack-row"><div class="lab"><span>${title}</span><span class="muted">${total} pasien</span></div><div class="stack">${items.map(i=>i.v?`<i style="width:${i.v/total*100}%;background:${i.c}" title="${i.l}: ${i.v}">${i.v}</i>`:'').join('')}</div></div>`;
}
const COMP_COL=['#1769aa','#0e8c8c','#d79a1e','#7a56b0'];
function compHTML(keys,defs,fs,field){
 const total=fs.length;if(!total)return '<div class="nodata">Belum ada temuan pada periode ini</div>';
 const rows=keys.map((k,i)=>{const a=fs.filter(f=>f[field]===k);return {k,i,v:a.length,open:a.filter(f=>f.status!=='Selesai').length}}).sort((a,b)=>b.v-a.v);
 return `<div class="share">${rows.map(r=>r.v?`<i style="width:${r.v/total*100}%;background:${COMP_COL[r.i]}" title="${esc(r.k)}: ${r.v}"></i>`:'').join('')}</div>
 <table class="table comp"><thead><tr><th>${field==='kategori'?'Jenis temuan':'Akar masalah'}</th><th class="num">Jumlah</th><th class="num">Porsi</th><th class="num">Belum selesai</th></tr></thead><tbody>
 ${rows.map(r=>`<tr><td><b><span class="sw" style="background:${COMP_COL[r.i]}"></span>${esc(r.k)}</b><span class="dsc">${esc(defs[r.k])}</span></td><td class="num"><b>${r.v}</b></td><td class="num">${Math.round(r.v/total*100)}%</td><td class="num">${r.open}</td></tr>`).join('')}</tbody>
 <tfoot><tr><td>Total temuan</td><td class="num">${total}</td><td class="num">100%</td><td class="num">${rows.reduce((a,b)=>a+b.open,0)}</td></tr></tfoot></table>`;
}
function renderDash(){
 const [f,t]=period('dash');
 const rs=records.filter(r=>inRange(r.tgl,f,t));
 const ids=new Set(rs.map(r=>r.id));const fs=findings.filter(x=>ids.has(x.recId));
 const total=rs.length,done=rs.filter(r=>auditStatus(r)==='Selesai Audit').length,act=fs.filter(x=>x.status!=='Selesai'),ready=rs.filter(siap).length;
 const actPas=new Set(act.map(x=>x.recId)).size;
 const pc=n=>total?Math.round(n/total*100):0;
 $('dashKpi').innerHTML=`
  <div class="card sc"><div class="sc-l">Jumlah Pasien</div><div class="sc-v">${total}<span>kunjungan</span></div><div class="sc-c">Seluruh kunjungan pasien BPJS pada periode yang dipilih.</div></div>
  <div class="card sc"><div class="sc-l">Audit Sudah Selesai</div><div class="sc-v">${done}<span>dari ${total} pasien</span></div><div class="progress"><i style="width:${pc(done)}%"></i></div><div class="sc-c">${pc(done)}% pasien sudah diaudit dokumen RME dan coding-nya.</div></div>
  <div class="card sc"><div class="sc-l">Temuan Belum Selesai</div><div class="sc-v warn">${act.length}<span>temuan</span></div><div class="sc-c">Tersebar pada ${actPas} pasien. Masih perlu dilengkapi atau diverifikasi.</div></div>
  <div class="card sc"><div class="sc-l">Siap Diajukan Klaim</div><div class="sc-v ok">${ready}<span>dari ${total} pasien</span></div><div class="progress"><i style="width:${pc(ready)}%;background:var(--green)"></i></div><div class="sc-c">Audit selesai dan tidak ada temuan yang tersisa.</div></div>`;
 const cnt=fn=>rs.filter(fn).length;
 $('chStatusAudit').innerHTML=donut([{l:'Belum diaudit',v:cnt(r=>auditStatus(r)==='Belum Diaudit'),c:'#8a99aa'},{l:'Dalam audit',v:cnt(r=>auditStatus(r)==='Dalam Audit'),c:'#e0a526'},{l:'Selesai audit',v:done,c:'#16835b'}],'pasien');
 const trio=fn=>[{l:'Sesuai',v:cnt(r=>fn(r)==='Sesuai'),c:'#16835b'},{l:'Belum sesuai',v:cnt(r=>fn(r)==='Belum Sesuai'),c:'#b42318'},{l:'Belum diaudit',v:cnt(r=>fn(r)==='Belum Diaudit'),c:'#8a99aa'}];
 const leg=`<ul class="legend" style="display:flex;gap:14px;flex-wrap:wrap;margin-top:4px">${[['Sesuai','#16835b'],['Belum sesuai','#b42318'],['Belum diaudit','#8a99aa']].map(x=>`<li><i style="background:${x[1]}"></i>${x[0]}</li>`).join('')}</ul>`;
 $('chStatusPeriksa').innerHTML=stackRow('Audit Dokumen RME',trio(stRME))+stackRow('Audit Coding',trio(stCode))+leg;
 $('chStatusTemuan').innerHTML=donut([{l:'Belum',v:fs.filter(x=>x.status==='Belum').length,c:'#b42318'},{l:'Proses',v:fs.filter(x=>x.status==='Proses').length,c:'#e0a526'},{l:'Selesai',v:fs.filter(x=>x.status==='Selesai').length,c:'#16835b'}],'temuan');
 $('chJenis').innerHTML=compHTML(CATS,CAT_DEF,fs,'kategori');
 $('chRoot').innerHTML=compHTML(ROOTS,ROOT_DEF,fs,'rootCause');
}

/* ================= DATA PASIEN ================= */
function renderData(){
 const q=$('dSearch').value.toLowerCase(),j=$('dJenis').value,s=$('dStatus').value,v=$('dVerif').value,[f,t]=period('data');
 const rs=records.filter(r=>inRange(r.tgl,f,t)&&(!j||r.jenis===j)&&(!s||auditStatus(r)===s)&&(!v||stVerif(r)===v)&&(!q||(r.rm+' '+r.nama+' '+r.sep+' '+r.dpjp).toLowerCase().includes(q))).sort(sortRec);
 const o=pager('dataPager',rs.length,PG.data,'data','renderData','pasien');
 $('dataBody').innerHTML=rs.slice(o,o+SZ).map(r=>{const sv=stVerif(r);return `<tr><td class="nw">${fmt(r.tgl)}</td><td class="nw">${r.rm}</td><td>${esc(r.nama)}</td><td class="nw">${r.sep}</td><td>${jenisLabel(r.jenis)}</td><td>${esc(r.dpjp)}</td><td>${badge(auditStatus(r))}</td><td>${sv==='-'?'<span class="muted">-</span>':badge(sv)}</td>
  <td><div class="acts"><button class="btn sm" onclick="openRME(${r.id})">Lihat RME</button><button class="btn sm" onclick="openAudit('rm',${r.id})">Audit Dokumen RME</button><button class="btn sm" ${r.rmDone?'':'disabled title="Selesaikan Audit Dokumen RME terlebih dahulu"'} onclick="openAudit('code',${r.id})">Audit Coding</button></div></td></tr>`}).join('')||'<tr class="empty-row"><td colspan="9">Data tidak ditemukan</td></tr>';
}

/* ================= TAMPILAN RME (SISTEM) ================= */
const TABS_RITL=[['identitas','Identitas'],['sep','SEP'],['sri','Surat Perintah Rawat Inap'],['igd','Asesmen IGD'],['cppt','CPPT'],['obat','Pemberian Obat'],['lab','Laboratorium'],['rad','Radiologi'],['tindakan','Tindakan'],['resume','Resume Medis'],['koding','Kode Diagnosis/Tindakan']];
const TABS_RJTL=[['identitas','Identitas'],['sep','SEP'],['cppt','Catatan Kunjungan'],['obat','Resep Obat'],['lab','Laboratorium'],['rad','Radiologi'],['tindakan','Tindakan'],['resume','Bukti Pelayanan'],['koding','Kode Diagnosis/Tindakan']];
const tabsOf=r=>{let t=r.jenis==='RITL'?TABS_RITL:TABS_RJTL;if(r.jenis==='RITL'&&r.asal!=='IGD')t=t.filter(x=>x[0]!=='igd');return t};
const TABRE={sep:/SEP/,sri:/perintah rawat inap/i,resume:/Resume/i,cppt:/Perintah Dokter|Keperawatan/i,lab:/penunjang/i,rad:/penunjang/i,tindakan:/Informed Consent|Laporan (tindakan|operasi|anestesi)|Jenis Operasi/i};
const tabFind=(r,tab)=>TABRE[tab]?activeF(r).find(f=>TABRE[tab].test(f.item)):null;
function tabForFinding(f,r){
 for(const k of Object.keys(TABRE))if(TABRE[k].test(f.item)&&tabsOf(r).some(x=>x[0]===k))return k;
 if(f.scope==='code')return 'koding';
 if(/Diagnos/i.test(f.item))return 'resume';
 return 'identitas';
}
const TAB={rm:'identitas',code:'koding',view:'identitas',tl:'identitas'};
const cl=r=>r.clinical;
const vitS=c=>`TD ${c.td} mmHg, Nadi ${c.n} x/mnt, Suhu ${c.s} °C, RR ${c.rr} x/mnt, SpO₂ ${c.sp}%`;
const unitOf=(r,c)=>(r.jenis==='RITL'?'Rawat Inap ':'Poli ')+c.unit;
function cpptOf(r,c){
 if(r.sample)return c.cppt;
 const v=vitS(c),tn=c.terapi.map(t=>`${t[0]} ${t[1]} ${t[2]} ${t[3]}`).join('; '),kel=c.keluhan.charAt(0).toLowerCase()+c.keluhan.slice(1);
 if(r.jenis==='RJTL')return [[r.tgl+' 09:00','Dokter Spesialis ('+r.dpjp+')',`S: ${c.keluhan}.\nO: ${v}. ${c.fisik}.\nA: ${c.assess}.\nP: ${c.plan}.`,tn,'dokter']];
 return [
  [r.tgl+' 08:30','Dokter ('+r.dpjp+')',`S: ${c.keluhan}.\nO: ${v}. ${c.fisik}.\nA: ${c.assess}.\nP: ${c.plan}.`,tn,'dokter'],
  [r.tgl+' 16:00','Perawat Ruangan (Ns. Anita, S.Kep)',`S: Pasien tiba di ruang, mengeluh ${kel}.\nO: ${v}.\nA: Gangguan kenyamanan, risiko infeksi.\nP: Monitoring TTV dan pemberian terapi sesuai instruksi.`,'Monitoring TTV tiap 4 jam; terapi sesuai instruksi dokter','perawat'],
  [addDays(r.tgl,1)+' 08:30','Dokter ('+r.dpjp+')',`S: Keluhan berkurang.\nO: TTV stabil, kondisi umum membaik.\nA: ${c.assess}, perbaikan.\nP: Lanjutkan terapi.`,'Terapi diteruskan','dokter'],
  [addDays(r.tgl,Math.max(1,r.los-1))+' 08:30','Dokter ('+r.dpjp+')',`S: Keluhan minimal, pasien ingin pulang.\nO: TTV stabil.\nA: ${c.assess} membaik.\nP: Rencana KRS ${fmt(addDays(r.tgl,r.los))}, kontrol poli.`,'Obat pulang sesuai resep','dokter']];
}
const dl=a=>`<div class="dl">${a.map(x=>`<div class="${x[2]||''}"><label>${x[0]}</label><b>${x[1]}</b></div>`).join('')}</div>`;
const tb=(h,rows)=>`<table class="mini"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const docb=(title,body,right)=>`<div class="doc"><div class="doc-h"><b>${title}</b>${right||''}</div><div class="doc-b">${body}</div></div>`;
const org=t=>`<div class="org"><b>RSUD</b><small>${t}</small></div>`;
const sigHTML=(label,name,ok,badTxt)=>`<div class="sig"><div>${label}<div class="line">${ok?'<span class="stamp">✓ Ditandatangani</span>':`<span class="stamp no">${badTxt||'Belum ditandatangani'}</span>`}</div><b>${esc(name)}</b></div></div>`;
const missing=(f,what)=>`<div class="errbox" style="margin:0 0 12px"><b>${what} belum lengkap.</b> ${esc(f.ket)}</div>`;
function rmeDoc(r,tab){
 const c=cl(r),fl=tabFind(r,tab),ri=r.jenis==='RITL',keluar=addDays(r.tgl,r.los||0);
 const dxu=r.dx.u.split(' — '),dxs=r.dx.s==='-'?['-','-']:r.dx.s.split(' — ');
 if(tab==='identitas')return docb('Identitas Pasien & Episode Pelayanan',dl([['Nama pasien',esc(r.nama)],['No. RM',r.rm],['Jenis kelamin',r.jk],['Tanggal lahir / umur',`${fmt(r.lahir)} / ${umur(r.lahir)} tahun`],['Alamat',esc(r.alamat),'full'],['No. kartu BPJS',r.kartu],['Jenis pelayanan',jenisLabel(r.jenis)],
  [ri?'Tanggal masuk':'Tanggal kunjungan',fmt(r.tgl)],[ri?'Tanggal keluar':'Tanggal pelayanan',fmt(keluar)],[ri?'Ruang / kelas':'Poli tujuan',ri?`${r.ruang} / ${r.kelas}`:unitOf(r,c)],['Dokter penanggung jawab',esc(r.dpjp)],[ri?'Asal masuk':'Faskes perujuk',ri?r.asal:r.faskes],ri?['Keadaan keluar','Membaik']:['Cara pulang','Atas persetujuan dokter']]));
 if(tab==='sep')return docb('Surat Eligibilitas Peserta (SEP)',org('Surat Eligibilitas Peserta — BPJS Kesehatan')+dl([['No. SEP',r.sep],['Tanggal SEP',fmt(r.tgl)],['No. kartu',r.kartu],['Nama peserta',esc(r.nama)],['Peserta',r.peserta],['Jenis rawat',jenisLabel(r.jenis)],['Kelas hak',r.kelas],['Faskes perujuk',r.faskes],['Diagnosa awal',esc(dxu[1]||dxu[0])],['DPJP',esc(r.dpjp)]])
  +sigHTML('Pasien/Keluarga',r.nama,!fl,'Belum ditandatangani'),fl?'<span class="badge b-bad">Perlu dilengkapi</span>':'')+(fl?missing(fl,'SEP'):'');
 if(tab==='sri')return fl?docb('Surat Perintah Rawat Inap',missing(fl,'Surat perintah rawat inap')+'<div class="nodata">Dokumen belum tersedia di RME.</div>','<span class="badge b-bad">Tidak tersedia</span>')
  :docb('Surat Perintah Rawat Inap',org('Surat Perintah Rawat Inap')+dl([['Nama',esc(r.nama)],['No. rekam medik',r.rm],['Tanggal lahir',fmt(r.lahir)],['Jenis kelamin',r.jk],['Alamat',esc(r.alamat),'full'],['Asal masuk',r.asal],['Diagnosa medis',esc(dxu[1]||dxu[0])],['Dokter yang merawat',esc(r.dpjp)],['Tanggal masuk RS',fmt(r.tgl)],['Keterangan','Program terapi yang membutuhkan pantauan dokter']])+sigHTML('Dokter',r.dpjp,true));
 if(tab==='igd')return docb('Asesmen IGD',org('Instalasi Gawat Darurat')+dl([['Tgl pemeriksaan',fmt(r.tgl)+' 20:18'],['Triase',r.sample?'Kuning':'Kuning'],['Keluhan / anamnesa',esc(c.keluhan),'full'],['Tanda vital',vitS(c),'full'],['Terapi di IGD',esc(c.terapi.slice(0,3).map(t=>t[0]+' '+t[1]).join('; ')),'full']])+sigHTML('Dokter IGD',r.sample?'dr. Elma Sulastri':'dr. Dian Nitami',true));
 if(tab==='cppt'){
  const L=cpptOf(r,c),fD=activeF(r).find(f=>/Perintah Dokter/i.test(f.item)),fP=activeF(r).find(f=>/Keperawatan/i.test(f.item));
  const rows=L.map(e=>{const ok=e[4]==='dokter'?!fD:!fP;return [fmtTs(e[0]),esc(e[1]),esc(e[2]).replace(/\n/g,'<br>'),esc(e[3]),ok?'<span class="stamp">✓ '+(e[4]==='dokter'?'Diverifikasi DPJP':'Paraf')+'</span>':'<span class="stamp no">'+(e[4]==='dokter'?'Belum ditandatangani':'Belum diparaf')+'</span>']});
  return docb(ri?'Catatan Perkembangan Pasien Terintegrasi (CPPT)':'Catatan Kunjungan',(fD||fP?missing(fD||fP,'Autentikasi catatan'):'')+tb(['Tgl & jam','PPA','Hasil asesmen (SOAP)','Instruksi PPA','Verifikasi'],rows));
 }
 if(tab==='obat'){
  const rows=c.terapi.map(t=>[esc(t[0]),t[1],t[2],t[3],ri?fmt(r.tgl):fmt(r.tgl),ri?fmt(keluar):'-',ri?'Ns. Anita, S.Kep':esc(r.dpjp)]);
  return docb(ri?'Pemberian Obat':'Resep Obat',tb(['Obat / terapi','Dosis','Rute','Frekuensi','Mulai','Selesai',ri?'Pemberi':'Penulis resep'],rows));
 }
 if(tab==='lab'||tab==='rad'){
  const what=tab==='lab'?'Laboratorium':'Radiologi',list=tab==='lab'?c.lab:c.rad;
  if(fl)return docb(what,missing(fl,'Hasil pemeriksaan penunjang')+'<div class="nodata">Hasil belum terlampir di RME.</div>','<span class="badge b-bad">Belum terlampir</span>');
  if(!list.length)return docb(what,`<div class="nodata">Tidak ada pemeriksaan ${what.toLowerCase()} pada kunjungan ini.</div>`);
  return docb(what,tab==='lab'?tb(['Pemeriksaan','Hasil','Flag','Satuan','Nilai normal'],list.map(l=>[esc(l[0]),'<b>'+l[1]+'</b>',l[2]==='N'?'N':`<span class="stamp no">${l[2]}</span>`,l[3],l[4]])):list.map(l=>`<div style="margin-bottom:10px"><b>${esc(l[0])}</b><div style="margin-top:3px;font-size:13px">${esc(l[1])}</div></div>`).join(''));
 }
 if(tab==='tindakan'){
  const fi=activeF(r).find(f=>/Informed Consent/i.test(f.item)),fo=activeF(r).find(f=>/Laporan (tindakan|operasi|anestesi)|Jenis Operasi/i.test(f.item));
  const rows=r.dx.p.map(p=>{const a=p.split(' — ');return [a[0],esc(a[1]),fmt(r.tgl),esc(r.dpjp)]});
  return docb('Tindakan / Prosedur',tb(['Kode','Tindakan','Tanggal','Operator'],rows)+`<div style="margin-top:12px"><table class="mini"><tbody><tr><th style="width:40%">Informed consent</th><td>${fi?`<span class="stamp no">Belum lengkap</span> ${esc(fi.ket)}`:'<span class="stamp">✓ Tersedia</span>'}</td></tr><tr><th>Laporan tindakan/operasi</th><td>${fo?`<span class="stamp no">Belum tersedia</span> ${esc(fo.ket)}`:'<span class="stamp">✓ Tersedia</span>'}</td></tr></tbody></table></div>`);
 }
 if(tab==='resume'){
  const ok=!fl;
  return docb(ri?'Resume Medis':'Bukti Pelayanan Rawat Jalan',org(ri?'Resume Medis Pasien Pulang':'Bukti Pelayanan')+(fl?missing(fl,'Autentikasi'):'')+dl([['Nama pasien',esc(r.nama)],['No. RM',r.rm],['No. SEP',r.sep],['Usia',umur(r.lahir)+' tahun'],[ri?'Tanggal masuk':'Tanggal kunjungan',fmt(r.tgl)],ri?['Tanggal pulang',fmt(keluar)]:['Unit',unitOf(r,c)],
   ri?['Lama rawat',r.los+' hari']:['Cara pulang','Atas persetujuan dokter'],ri?['Keadaan keluar','Membaik']:['Keadaan','Membaik'],['Diagnosa utama',esc(r.dx.u),'full'],['Diagnosa sekunder',esc(r.dx.s),'full'],['Informasi klinis',esc(c.keluhan)+'. '+esc(c.fisik)+'.','full'],
   ['Terapi',esc(c.terapi.map(t=>t[0]+' '+t[1]).join('; ')),'full'],['Anjuran',r.sample?'Kontrol 23-10-2026 di Klinik Saraf. Diit tinggi protein: putih telur, ikan gabus.':esc(c.plan),'full']])+sigHTML('Dokter Penanggung Jawab',r.dpjp,ok),ok?'':'<span class="badge b-bad">Belum ditandatangani</span>');
 }
 if(tab==='koding'){
  const rows=[['Diagnosis utama (ICD-10)',dxu[0],esc(dxu[1]||'')]];
  if(r.dx.s!=='-')rows.push(['Diagnosis sekunder (ICD-10)',dxs[0],esc(dxs[1]||'')]);
  r.dx.p.forEach(p=>{const a=p.split(' — ');rows.push(['Tindakan (ICD-9-CM)',a[0],esc(a[1])])});
  return docb('Kode Diagnosis dan Tindakan',tb(['Jenis','Kode','Deskripsi'],rows));
 }
 return '';
}
function rmeLeftHTML(t){
 const st=S[t],head=`<div class="pane-head sticky-info"><div><h3>Data RME Pasien</h3></div><span class="badge b-info">SIMRS</span></div>`;
 if(!st)return head+`<div class="empty">${EMPTY_SVG}<b>Belum ada RME dipilih</b><button class="btn primary" onclick="openPick('${t}')">Pilih Data RME</button></div>`;
 const r=st.rec,tabs=tabsOf(r);if(!tabs.some(x=>x[0]===TAB[t]))TAB[t]=tabs[0][0];
 const extra=(t==='view'||t==='tl')?'':`<button class="btn sm" onclick="openPick('${t}')">Ganti RME</button>`;
 return `<div class="pane-head sticky-info"><div><h3>Data RME Pasien</h3></div><div style="display:flex;gap:8px;align-items:center"><span class="badge b-info">SIMRS</span>${extra}</div></div>
 <div class="pt-strip"><div><label>No. RM</label><b>${r.rm}</b></div><div><label>Nama</label><b>${esc(r.nama)}</b></div><div><label>No. SEP</label><b>${r.sep}</b></div><div><label>Pelayanan · Kunjungan</label><b>${jenisLabel(r.jenis)} · ${fmt(r.tgl)}</b></div></div>
 <div class="rtabs">${tabs.map(x=>`<button class="${TAB[t]===x[0]?'on':''}" onclick="rmeTab('${t}','${x[0]}')">${x[1]}${tabFind(r,x[0])?'<i title="Ada temuan"></i>':''}</button>`).join('')}</div>
 <div class="rme-scroll ${t==='view'?'view-scroll':t==='tl'?'tl-scroll':''}" id="${t}Doc">${rmeDoc(r,TAB[t])}</div>`;
}
function rmeTab(t,k){TAB[t]=k;$(t+'Left').innerHTML=rmeLeftHTML(t)}
function openRME(recId,fid){
 const r=recById(recId);if(!r)return;
 closeModal('tlModal');closeModal('pickModal');
 S.view={rec:r,fid:fid||0};
 const f=fid?findings.find(x=>x.id===fid):null;TAB.view=f?tabForFinding(f,r):'identitas';
 go('rme-view');
}
function renderView(){
 const st=S.view;if(!st){go(homePage(),true);return}
 const f=st.fid?findings.find(x=>x.id===st.fid):null;
 $('viewCtx').innerHTML=f?`<div class="ctx"><div><b>Temuan: ${esc(f.item)} ${nilaiBadge(f)}</b><span>${esc(f.bagian)} · Keterangan: ${esc(f.ket)}</span></div><button class="btn primary" onclick="backToFinding(${f.id})">${isV()?'Kembali ke Tindak Lanjut':'Kembali ke Permintaan'}</button></div>`:'';
 $('viewLeft').innerHTML=rmeLeftHTML('view');
}
function backToFinding(id){back();openFinding(id)}

/* ================= PILIH RME ================= */
let pickTarget='rm';
function openPick(t){pickTarget=t;PG.pk=1;$('pkSearch').value='';$('pkJenis').value='';$('pkStatus').value='';renderPick();openModal('pickModal')}
function renderPick(){
 const q=$('pkSearch').value.toLowerCase(),j=$('pkJenis').value,s=$('pkStatus').value,k=pickTarget==='rm'?'rmDone':'codeDone';
 const rs=records.filter(r=>(!j||r.jenis===j)&&(!s||(s==='sudah')===r[k])&&(!q||(r.rm+' '+r.nama+' '+r.sep).toLowerCase().includes(q))).sort(sortRec);
 const o=pager('pkPager',rs.length,PG.pk,'pk','renderPick','pasien');
 $('pkBody').innerHTML=rs.slice(o,o+SZ).map(r=>{const blocked=pickTarget==='code'&&!r.rmDone;
  return `<tr><td class="nw">${fmt(r.tgl)}</td><td class="nw">${r.rm}</td><td>${esc(r.nama)}</td><td>${jenisLabel(r.jenis)}</td><td>${esc(r.dpjp)}</td><td>${blocked?'<span class="badge b-gray">Audit dokumen belum selesai</span>':r[k]?badge(pickTarget==='rm'?stRME(r):stCode(r)):badge('Belum Diaudit')}</td><td><button class="btn sm primary" ${blocked?'disabled':''} onclick="openAudit('${pickTarget}',${r.id})">Pilih</button></td></tr>`}).join('')||'<tr class="empty-row"><td colspan="7">Data tidak ditemukan</td></tr>';
}

/* ================= AUDIT (RME & CODING) ================= */
const S={rm:null,code:null,view:null,tl:null};
const EMPTY_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
function openAudit(t,id){
 const r=recById(id);
 if(!isV()||!r)return;
 if(t==='code'&&!r.rmDone){showToast('Selesaikan Audit Dokumen RME terlebih dahulu sebelum Audit Coding.');return}
 closeModal('pickModal');
 const ans=(t==='rm'?r.rmAns:r.codeAns)||{},note=(t==='rm'?r.rmNote:r.codeNote)||{};
 S[t]={rec:r,ans:{...ans},note:{...note},step:1,saved:t==='rm'?r.rmDone:r.codeDone,version:(t==='rm'?r.rmRevision:r.codeRevision)||0,catatan:(t==='rm'?r.rmCat:r.codeCat)||'',rekap:t==='code'?JSON.parse(JSON.stringify(r.codeRekap||{})):null};
 TAB[t]=t==='rm'?'identitas':'koding';
 go(t==='rm'?'audit-rm':'audit-code');
}
function renderAudit(t){
 $(t+'Left').innerHTML=rmeLeftHTML(t);
 $(t+'Right').classList.toggle('locked',!S[t]);
 if(t==='rm')renderRM();else renderCode();
}
function specHTML(secs,st,pre){
 return secs.map(s=>{
  const grouped=!!s.opts[0].g;
  const head=grouped
   ?`<tr><th rowspan="2" style="width:30px">No</th><th rowspan="2">Komponen Analisa</th><th colspan="2">Ada</th><th rowspan="2" class="c">Tidak Ada</th></tr><tr><th class="c">${s.opts[0].t}</th><th class="c">${s.opts[1].t}</th></tr>`
   :`<tr><th style="width:30px">No</th><th>Indikator</th>${s.opts.map(o=>`<th class="c">${o.t}</th>`).join('')}</tr>`;
  const rows=s.items.map((it,i)=>{
   const k=s.k+i,v=st.ans[k],o=s.opts.find(x=>x.v===v),need=o&&!o.pos;
   return `<tr data-k="${k}"><td class="n">${i+1}</td><td><b>${esc(it.n)}</b>${it.d?`<div class="d">${esc(it.d)}</div>`:''}</td>${s.opts.map(op=>`<td class="c"><input type="radio" name="${pre}_${k}" value="${op.v}" ${v===op.v?'checked':''} aria-label="${esc(it.n)}: ${op.t}"></td>`).join('')}</tr>
   <tr class="noterow" data-n="${k}" ${need?'':'hidden'}><td></td><td colspan="${1+s.opts.length}"><input placeholder="Keterangan penilaian (wajib)" value="${esc(st.note[k]||'')}" data-note="${k}"></td></tr>`;
  }).join('');
  return `<div class="sec"><div class="sec-title">${s.title}</div><table class="check-table"><thead>${head}</thead><tbody>${rows}</tbody>${pre==='cd'?`<tfoot><tr><td></td><td>Sub Total</td><td class="c" colspan="${s.opts.length}" data-sub="${s.k}"></td></tr></tfoot>`:''}</table></div>`;
 }).join('');
}
function bindSpec(host,secs,st,onchg){
 host.onchange=e=>{
  const t=e.target;if(t.type!=='radio'||t.name.startsWith('rk_'))return;
  const k=t.name.split('_').slice(1).join('_'),sec=secs.find(s=>k.startsWith(s.k)&&/^\d+$/.test(k.slice(s.k.length)));
  const o=sec.opts.find(x=>x.v===t.value),need=!o.pos;
  st.ans[k]=t.value;
  const tr=host.querySelector(`tr[data-n="${k}"]`);if(tr)tr.hidden=!need;
  const row=host.querySelector(`tr[data-k="${k}"]`);if(row)row.classList.remove('unans');
  if(!need)delete st.note[k];
  onchg();
 };
 host.oninput=e=>{const k=e.target.dataset&&e.target.dataset.note;if(k){st.note[k]=e.target.value;e.target.classList.remove('need')}};
}
function issues(secs,st){let a=0,n=0;secs.forEach(s=>s.items.forEach((it,i)=>{const k=s.k+i,v=st.ans[k];if(!v)a++;else{const o=s.opts.find(x=>x.v===v);if(!o.pos&&!(st.note[k]||'').trim())n++}}));return{a,n}}
function markIssues(host,secs,st){
 let first=null;
 secs.forEach(s=>s.items.forEach((it,i)=>{const k=s.k+i,v=st.ans[k];
  if(!v){const tr=host.querySelector(`tr[data-k="${k}"]`);if(tr){tr.classList.add('unans');first=first||tr}}
  else{const o=s.opts.find(x=>x.v===v);if(!o.pos&&!(st.note[k]||'').trim()){const inp=host.querySelector(`input[data-note="${k}"]`);if(inp){inp.classList.add('need');first=first||inp}}}}));
 if(first)first.scrollIntoView({block:'center',behavior:'smooth'});
}
function sumHTML(sc,extra){
 return `<div class="sumrow"><span>Terjawab <b>${sc.ans}/${sc.tot}</b></span><span class="ok">${sc.pos} sesuai</span><span class="bad">${sc.neg} temuan</span><span class="muted">${sc.tdd} TDD</span>${extra||''}</div><div class="progress" style="margin-top:8px"><i style="width:${sc.tot?sc.ans/sc.tot*100:0}%"></i></div>`;
}
/* ---- Audit RME ---- */
function renderRM(){
 const st=S.rm;
 if(!st){$('rmTabs').innerHTML='';$('rmBody').innerHTML='';$('rmSum').innerHTML='';$('rmBtns').innerHTML='';$('rmBadge').textContent='Belum dipilih';return}
 const s1=score(RME1,st.ans),s2=score(rmSpec2(st.rec),st.ans);
 $('rmBadge').textContent=`Tahap ${st.step}/2`;
 $('rmTabs').innerHTML=`<button class="${st.step===1?'on':''}" onclick="rmStep(1)">1. Kelengkapan RM <span id="rmT1">(${s1.ans}/${s1.tot})</span></button><button class="${st.step===2?'on':''}" onclick="rmStep(2)">2. Berkas Pendukung <span id="rmT2">(${s2.ans}/${s2.tot})</span></button>`;
 const secs=st.step===1?RME1:rmSpec2(st.rec),body=$('rmBody');
 body.innerHTML=specHTML(secs,st,'rm'+st.step)+(st.step===2?`<div class="field"><label>Catatan auditor</label><textarea id="rmCatatan" placeholder="Catatan pemeriksaan" oninput="S.rm.catatan=this.value">${esc(st.catatan)}</textarea></div>`:'');
 bindSpec(body,secs,st,rmUpdate);rmUpdate();body.parentElement.scrollTop=0;
}
function rmUpdate(){
 const st=S.rm;if(!st)return;
 const a=score(RME1,st.ans),b=score(rmSpec2(st.rec),st.ans),all=score(rmSpecs(st.rec),st.ans);
 if($('rmT1'))$('rmT1').textContent=`(${a.ans}/${a.tot})`;if($('rmT2'))$('rmT2').textContent=`(${b.ans}/${b.tot})`;
 $('rmSum').innerHTML=sumHTML(all,`<span>Kelengkapan <b>${all.pct}%</b></span>`);
 let h='';
 if(st.step===1)h=`<button class="btn primary" onclick="rmStep(2)">Lanjut ke Berkas Pendukung</button>`;
 else h=`<button class="btn" onclick="rmStep(1)">Kembali</button><button class="btn primary" onclick="saveRM()">Simpan Hasil Audit RME</button>`;
 if(st.saved)h+=`<button class="btn success" onclick="toCode()">Lanjut ke Audit Coding</button>`;
 $('rmBtns').innerHTML=h;
}
function rmStep(n){S.rm.step=n;renderRM()}
async function saveRM(){
 const st=S.rm;if(!st)return;
 const s1=RME1,s2=rmSpec2(st.rec),i1=issues(s1,st),i2=issues(s2,st);
 if(i1.a+i1.n+i2.a+i2.n){
  const want=st.step===1?((i1.a+i1.n)?1:2):((i2.a+i2.n)?2:1);
  if(want!==st.step){st.step=want;renderRM()}
  setTimeout(()=>markIssues($('rmBody'),want===1?s1:s2,st),40);
  showToast(i1.a+i2.a?`Masih ada ${i1.a+i2.a} komponen yang belum dijawab.`:'Keterangan wajib diisi untuk penilaian selain Lengkap/Benar/Ya.');return;
 }
 const res=await submitAudit(st,'rme');
 if(!res||S.rm?.rec.id!==st.rec.id)return;
 S.rm.saved=true;S.rm.version=S.rm.rec.rmRevision;rmUpdate();
 const lengkap=res.added===0;
 showSuccess({title:'Hasil audit berhasil disimpan',msg:`Audit Dokumen RME ${st.rec.rm} — ${esc(st.rec.nama)} tercatat. ${lengkap?'Dokumen dinyatakan lengkap.':'Temuan dicatat pada menu Temuan & Perbaikan.'}`,
  stats:[['Kelengkapan',res.sc.pct+'%'],['Status',lengkap?'Lengkap':'Belum Lengkap'],['Temuan',res.added]],
  actions:[{label:'Tutup'},{label:'Lanjut ke Audit Coding',cls:'primary',fn:toCode}]});
}
function toCode(){if(S.rm)openAudit('code',S.rm.rec.id)}
function submitAudit(st,scope){
 return command('audit',{scope,id:st.rec.id,version:st.version,
  answers:st.ans,notes:st.note,comment:st.catatan,recap:st.rekap});
}
/* ---- Audit Coding ---- */
function renderCode(){
 const st=S.code;
 if(!st){$('codeBody').innerHTML='';$('codeSum').innerHTML='';$('codeBtns').innerHTML='';return}
 const r=st.rec;
 $('codeBody').innerHTML=`<div class="field"><label>Diagnosis utama yang diaudit</label><input value="${esc(r.dx.u)}" readonly></div>
  <div class="field"><label>Diagnosis sekunder</label><input value="${esc(r.dx.s)}" readonly></div>
  <div class="field"><label>Tindakan/prosedur yang diaudit</label><div style="border:1px solid #cfd9e4;border-radius:7px;padding:8px 10px;background:#f8fafc;font-size:13px">${r.dx.p.map(esc).join('<br>')}</div></div>
  ${specHTML(CODE,st,'cd')}
  ${rekapHTML(st)}
  <div class="recap"><div class="row"><div><div class="small muted">Persentase kesesuaian</div><div class="pct" id="cPct">0%</div></div><div class="cnt"><span class="ok">Ya: <b id="cYes">0</b></span><span class="bad">Tidak: <b id="cNo">0</b></span><span class="muted">TDD: <b id="cTdd">0</b></span></div></div></div>
  <div class="field" style="margin-top:12px"><label>Catatan auditor/coder</label><textarea id="codeNote" placeholder="Catatan audit coding" oninput="S.code.catatan=this.value">${esc(st.catatan)}</textarea></div>`;
 bindSpec($('codeBody'),CODE,st,codeUpdate);bindRekap(st);codeUpdate();$('codeBody').parentElement.scrollTop=0;
}
function codeUpdate(){
 const st=S.code;if(!st)return;const sc=score(CODE,st.ans);
 CODE.forEach(sec=>{const e=document.querySelector(`[data-sub="${sec.k}"]`),x=score([sec],st.ans);if(e)e.textContent=`${x.pos} / ${x.tot}`});
 $('cYes').textContent=sc.pos;$('cNo').textContent=sc.neg;$('cTdd').textContent=sc.tdd;$('cPct').textContent=sc.pct+'%';
 $('codeSum').innerHTML=sumHTML(sc,`<span>Kesesuaian <b>${sc.pct}%</b></span>`);
 $('codeBtns').innerHTML=`<button class="btn primary" onclick="saveCode()">Simpan Hasil Audit Coding</button>`;
}
function rekapHTML(st){
 return `<div class="sec"><div class="sec-title">Rekapitulasi Temuan Audit</div><table class="check-table rk"><thead><tr><th style="width:30px">No</th><th>Kategori</th><th class="c">Ada</th><th class="c">Tidak</th><th>Temuan</th></tr></thead><tbody>${REKAP.map(([k,l],i)=>{const x=st.rekap[k]||{};return `<tr data-rk="${k}"><td class="n">${i+1}</td><td><b>${l}</b></td><td class="c"><input type="radio" name="rk_${k}" value="Ada" ${x.v==='Ada'?'checked':''} aria-label="${l}: Ada"></td><td class="c"><input type="radio" name="rk_${k}" value="Tidak" ${x.v==='Tidak'?'checked':''} aria-label="${l}: Tidak"></td><td><input type="text" data-rt="${k}" value="${esc(x.t||'')}" placeholder="Keterangan temuan"></td></tr>`}).join('')}</tbody></table></div>`;
}
function bindRekap(st){
 const h=$('codeBody');
 h.querySelectorAll('input[name^="rk_"]').forEach(el=>el.addEventListener('change',()=>{const k=el.name.slice(3);st.rekap[k]=Object.assign(st.rekap[k]||{},{v:el.value});h.querySelector(`tr[data-rk="${k}"]`).classList.remove('unans')}));
 h.querySelectorAll('input[data-rt]').forEach(el=>el.addEventListener('input',()=>{const k=el.dataset.rt;st.rekap[k]=Object.assign(st.rekap[k]||{},{t:el.value});el.classList.remove('need')}));
}
function rekapIssues(st){let a=0,n=0,c=0,any=0;REKAP.forEach(([k])=>{const x=st.rekap[k]||{};if(!x.v)a++;else if(x.v==='Ada'&&k!=='sesuai'){any++;if(!(x.t||'').trim())n++}});if((st.rekap.sesuai||{}).v==='Ada'&&any)c=1;return{a,n,c}}
function markRekap(st){const h=$('codeBody');let first=null;REKAP.forEach(([k])=>{const x=st.rekap[k]||{},tr=h.querySelector(`tr[data-rk="${k}"]`);if(!x.v){tr.classList.add('unans');first=first||tr}else if(x.v==='Ada'&&k!=='sesuai'&&!(x.t||'').trim()){const i=h.querySelector(`input[data-rt="${k}"]`);i.classList.add('need');first=first||i}});if(first)first.scrollIntoView({block:'center',behavior:'smooth'})}
async function saveCode(){
 const st=S.code;if(!st)return;
 const i=issues(CODE,st),rk=rekapIssues(st);
 if(i.a+i.n+rk.a+rk.n+rk.c){
  if(i.a+i.n)markIssues($('codeBody'),CODE,st);else markRekap(st);
  showToast(i.a?`Masih ada ${i.a} indikator yang belum dijawab.`:i.n?'Keterangan wajib diisi untuk penilaian Tidak atau TDD.':rk.a?`Rekapitulasi temuan audit: ${rk.a} kategori belum dipilih.`:rk.n?'Kolom Temuan wajib diisi pada kategori bernilai Ada.':'Kategori Sesuai tidak dapat bernilai Ada bersamaan dengan temuan lain.');return}
 const res=await submitAudit(st,'code');
 if(!res||S.code?.rec.id!==st.rec.id)return;
 S.code.saved=true;S.code.version=S.code.rec.codeRevision;
 showSuccess({title:'Hasil audit berhasil disimpan',msg:`Audit Coding ${st.rec.rm} — ${esc(st.rec.nama)} tercatat.`,
  stats:[['Kesesuaian',res.sc.pct+'%'],['Ya / Tidak',res.sc.pos+' / '+res.sc.neg],['Temuan',res.added]],
  actions:[{label:'Tutup'},{label:'Lihat Temuan',cls:'primary',fn:()=>go('temuan')}]});
}

/* ================= TEMUAN (dikelompokkan per No. RM) ================= */
const grpStatus=fs=>fs.some(f=>f.status==='Belum')?'Belum':fs.some(f=>f.status==='Proses')?'Proses':'Selesai';
function renderTemuan(){
 const q=$('tSearch').value.toLowerCase(),j=$('tJenis').value,s=$('tStatus').value,[a,b]=period('tm');
 const by={};findings.forEach(f=>{const o=by[f.recId]=by[f.recId]||{};(o[f.jenis]=o[f.jenis]||[]).push(f)});
 const groups=[];
 records.forEach(r=>{const o=by[r.id];if(!o||!inRange(r.tgl,a,b)||(q&&!(r.rm+' '+r.nama).toLowerCase().includes(q)))return;
  const rows=['Audit Dokumen','Audit Coding'].filter(x=>o[x]&&(!j||j===x)).map(x=>({jenis:x,fs:o[x],st:grpStatus(o[x])})).filter(g=>!s||g.st===s);
  if(rows.length)groups.push({r,rows})});
 groups.sort((x,y)=>sortRec(x.r,y.r));
 const o=pager('tmPager',groups.length,PG.tm,'tm','renderTemuan','pasien');
 $('tmBody').innerHTML=groups.slice(o,o+SZ).map(g=>g.rows.map((x,i)=>`<tr class="${i?'':'gstart'}">${i?'':`<td class="nw" rowspan="${g.rows.length}">${fmt(g.r.tgl)}</td><td class="nw" rowspan="${g.rows.length}">${g.r.rm}</td><td rowspan="${g.rows.length}">${esc(g.r.nama)}</td>`}<td class="nw">${x.jenis}</td><td>${x.fs.length}</td><td>${badge(x.st)}</td><td><button class="btn sm go" onclick="openGroup(${g.r.id},'${x.jenis}')" title="Lihat detail temuan" aria-label="Detail ${x.jenis} RM ${g.r.rm}">&gt;</button></td></tr>`).join('')).join('')||'<tr class="empty-row"><td colspan="7">Belum ada temuan</td></tr>';
}
function kvHTML(f,r){
 const asg=userById(f.assignee);
 return `<div class="kv"><div><label>Status temuan</label>${stBadge(f)}</div><div><label>Tanggal temuan</label><b>${fmt(f.tgl)}</b></div>
 <div class="full"><label>Bagian instrumen</label><b>${esc(f.bagian)}</b></div>
 <div class="full"><label>Indikator yang dinilai</label><b>${esc(f.item)}</b>${f.desc?`<span class="sub">Definisi operasional: ${esc(f.desc)}</span>`:''}</div>
 <div class="hl2"><label>Hasil penilaian</label>${nilaiBadge(f)}</div><div><label>Diminta kepada</label><b>${asg?esc(asg.nama)+' ('+asg.role+')':'Belum ditag'}</b></div>
 <div class="full hl2"><label>Keterangan auditor</label><b>${esc(f.ket)||'-'}</b></div></div>`;
}
/* ---- Detail temuan (modal per No. RM + jenis audit) ---- */
const TL={recId:0,jenis:'',fid:0,tab:'t'};
const stOrd={Belum:0,Proses:1,Selesai:2};
function tlList(){return findings.filter(f=>f.recId===TL.recId&&f.jenis===TL.jenis&&(isV()||f.assignee===cur.id)).sort((x,y)=>stOrd[x.status]-stOrd[y.status]||x.id-y.id)}
function openGroup(recId,jenis,fid){TL.recId=recId;TL.jenis=jenis;TL.fid=fid||0;TL.tab='t';TAB.tl='identitas';renderTL();openModal('tlModal')}
function openFinding(id){const f=findings.find(x=>x.id===id);if(f)openGroup(f.recId,f.jenis,id)}
function tlOpen(id){TL.fid=id;TL.tab='t';renderTL()}
function tlBackList(){TL.fid=0;TL.tab='t';renderTL()}
function tlTab(t){TL.tab=t;const r=recById(TL.recId),f=TL.fid?findings.find(x=>x.id===TL.fid):null;if(t==='r'&&f)TAB.tl=tabForFinding(f,r);renderTL()}
function tlAfter(){if(!tlList().length){closeModal('tlModal');return}TL.fid=0;TL.tab='t';renderTL()}
function tlTable(list){
 const V=isV();
 return `<div class="table-wrap"><table class="table"><thead><tr><th>No</th><th>Indikator</th><th>Penilaian</th><th>Keterangan</th><th>Status</th><th>Aksi</th></tr></thead><tbody>${list.map((f,i)=>{
  const dicek=f.status==='Proses'&&f.phase==='dilengkapi',minta=f.status==='Proses'&&f.phase!=='dilengkapi';
  const lb=V?(f.status==='Belum'?'Tindak Lanjut':dicek?'Verifikasi':'Detail'):(minta?'Lengkapi':'Detail'),pr=V?(f.status==='Belum'||dicek):minta;
  return `<tr><td>${i+1}</td><td><b>${esc(f.item)}</b><span class="sub">${esc(f.short)}</span></td><td>${nilaiBadge(f)}</td><td>${esc(f.ket)}</td><td>${stBadge(f)}</td><td><button class="btn sm ${pr?'primary':''}" onclick="tlOpen(${f.id})">${lb}</button></td></tr>`}).join('')||'<tr class="empty-row"><td colspan="6">Tidak ada temuan</td></tr>'}</tbody></table></div>`;
}
function tlDetail(f,r){
 const V=isV(),lock=f.status==='Selesai',asg=userById(f.assignee),id=f.id;
 const lg=`<div class="section-title" style="margin:16px 0 8px">Riwayat</div><ul class="logl">${f.log.slice().reverse().map(l=>`<li>${esc(l.txt)}<small>${fmtTs(l.ts)} · ${esc(l.by)}</small></li>`).join('')}</ul>`;
 const rb=t=>`<button class="btn" onclick="tlTab('r')">${t||'Lihat Rekam Medis'}</button>`,tut=`<button class="btn" onclick="closeModal('tlModal')">Tutup</button>`;
 let act='';
 if(V){
  const root=`<div class="field"><label>Akar masalah</label><select id="tlRoot" ${lock?'disabled':''}>${ROOTS.map(x=>`<option ${x===f.rootCause?'selected':''}>${x}</option>`).join('')}</select></div>`;
  if(f.status==='Belum'){
   const def=defAssignee(f,r);
   act=root+`<div class="act-box"><div class="t">Tag petugas untuk diminta melengkapi</div><div class="field"><label>Tag kepada</label><select id="tlTo">${users.filter(u=>u.aktif&&u.id!==cur.id).map(u=>`<option value="${u.id}" ${u.id===def?'selected':''}>@${esc(u.nama)} — ${u.role}</option>`).join('')}</select></div><div class="field" style="margin:0"><label>Pesan</label><textarea id="tlMsg">Mohon dilengkapi: ${esc(f.item)} — ${esc(f.ket)}</textarea></div></div>
    <div class="acts" style="margin-top:12px"><button class="btn primary" onclick="tlAct(${id},'tag')">Tag & Minta Dilengkapi</button>${rb()}${tut}</div>`;
  }else if(f.status==='Proses'&&f.phase!=='dilengkapi'){
   act=root+`<div class="act-box"><div class="t">Menunggu ${asg?esc(asg.nama):'petugas'} melengkapi</div></div>
    <div class="acts" style="margin-top:12px">${rb()}<button class="btn" onclick="tlAct(${id},'ingat')">Kirim Pengingat</button><button class="btn" onclick="tlAct(${id},'simpan')">Simpan Akar Masalah</button>${tut}</div>`;
  }else if(f.status==='Proses'){
   act=root+`<div class="act-box"><div class="t">${asg?esc(asg.nama):'Petugas'} sudah melengkapi — periksa di Rekam Medis</div><div class="field" style="margin:0"><label>Catatan verifikator</label><textarea id="tlNote" placeholder="Wajib diisi bila dikembalikan"></textarea></div></div>
    <div class="acts" style="margin-top:12px">${rb('Periksa di Rekam Medis')}<button class="btn success" onclick="tlAct(${id},'sesuai')">Sesuai — Verifikasi Selesai</button><button class="btn danger" onclick="tlAct(${id},'kembali')">Belum Sesuai — Kembalikan</button></div>`;
  }else act=`<div class="acts">${rb()}${tut}</div>`;
 }else{
  if(f.status==='Proses'&&f.phase!=='dilengkapi')act=`<div class="act-box"><div class="t">Mohon lengkapi dokumen ini</div><div class="field" style="margin:0"><label>Catatan (opsional)</label><textarea id="tlNote" placeholder="Catatan untuk verifikator"></textarea></div></div><div class="acts" style="margin-top:12px">${rb()}<button class="btn success" onclick="tlAct(${id},'lengkap')">Tandai Sudah Dilengkapi</button>${tut}</div>`;
  else act=`<div class="act-box"><div class="t">${f.status==='Selesai'?'Sudah terverifikasi selesai':'Menunggu pengecekan verifikator'}</div></div><div class="acts" style="margin-top:12px">${rb()}${tut}</div>`;
 }
 return `<div style="margin-bottom:12px"><button class="btn sm" onclick="tlBackList()">‹ Daftar temuan</button></div>${kvHTML(f,r)}${act}${lg}`;
}
function tlRekap(r){
 const x=r.codeRekap;if(!x)return '';
 return `<div class="section-title" style="margin:16px 0 8px">Rekapitulasi Temuan Audit</div><div class="table-wrap"><table class="table"><thead><tr><th>Kategori</th><th>Hasil</th><th>Temuan</th></tr></thead><tbody>${REKAP.map(([k,l])=>{const v=x[k]||{};return `<tr><td>${l}</td><td>${v.v==='Ada'?badge('Ada',k==='sesuai'?'b-ok':'b-bad'):badge('Tidak','b-gray')}</td><td>${esc(v.t||'-')}</td></tr>`}).join('')}</tbody></table></div>`;
}
function tlRME(f,r){
 const ctx=f?`<div class="ctx"><div><b>Temuan: ${esc(f.item)} ${nilaiBadge(f)}</b><span>${esc(f.bagian)} · Keterangan: ${esc(f.ket)}</span></div><button class="btn primary" onclick="tlTab('t')">${isV()?'Kembali ke Tindak Lanjut':'Kembali ke Permintaan'}</button></div>`:'';
 return ctx+`<div id="tlLeft" class="pane">${rmeLeftHTML('tl')}</div>`;
}
function renderTL(){
 const r=recById(TL.recId),V=isV(),f=TL.fid?findings.find(x=>x.id===TL.fid):null;S.tl={rec:r,fid:TL.fid};
 const body=TL.tab==='r'?tlRME(f,r):f?tlDetail(f,r):tlTable(tlList())+(TL.jenis==='Audit Coding'?tlRekap(r):'');
 $('tlBox').className='modal-box lg';
 $('tlBox').innerHTML=`<div class="modal-head"><h3>${V?'Detail Temuan':'Detail Permintaan Perbaikan'}</h3><button class="btn" onclick="closeModal('tlModal')">Tutup</button></div>
 <div class="kv4"><div><label>Tanggal</label><b>${fmt(r.tgl)}</b></div><div><label>No. RM</label><b>${r.rm}</b></div><div><label>Nama pasien</label><b>${esc(r.nama)}</b></div><div><label>Jenis audit</label><b>${TL.jenis}</b></div></div>
 <div class="tabs2"><button class="${TL.tab==='t'?'on':''}" onclick="tlTab('t')">Temuan & Tindak Lanjut</button><button class="${TL.tab==='r'?'on':''}" onclick="tlTab('r')">Rekam Medis</button></div>
 <div id="tlBody">${body}</div>`;
}
async function tlAct(id,action){
 const f=findings.find(x=>x.id===id);if(!f)return;
 const note=action==='tag'?$('tlMsg')?.value.trim():$('tlNote')?.value.trim();
 if(action==='kembali'&&!note){showToast('Catatan verifikator wajib diisi untuk mengembalikan temuan.');return}
 const result=await command('finding',{id,action,note,to:Number($('tlTo')?.value)||undefined,
  root:$('tlRoot')?.value,version:f.version||0});
 if(!result)return;
 if(TL.recId===f.recId&&$('tlModal').classList.contains('open'))tlAfter();
 const assignee=result.assigneeName||'petugas';
 const r=recById(f.recId);
 if(action==='tag')showToast(`Notifikasi dikirim ke ${assignee}. Status temuan: Proses.`);
 if(action==='ingat')showToast('Pengingat dikirim.');
 if(action==='simpan')showToast('Akar masalah disimpan.');
 if(action==='kembali')showToast(`Temuan dikembalikan ke ${assignee}.`);
 if(action==='lengkap')showSuccess({title:'Berhasil dikirim',msg:'Verifikator sudah menerima notifikasi dan akan memeriksa perbaikan Anda.',actions:[{label:'Tutup',cls:'primary'}]});
 if(action==='sesuai'&&r)showSuccess({title:'Temuan terverifikasi selesai',msg:`Status temuan ${r.rm} diperbarui menjadi Selesai.`,
  stats:[['Temuan aktif',activeF(r).length],['Status verifikasi',stVerif(r)],['Kesiapan',siap(r)?'Siap':'Belum Siap']],
  actions:[{label:'Tutup'},{label:'Lihat Kesiapan Klaim',cls:'primary',fn:()=>{closeModal('tlModal');go('claim')}}]});
 if(['temuan','perbaikan','data','dashboard','claim'].includes(curPage))RENDER[curPage]();
}
/* ================= PERMINTAAN PERBAIKAN (petugas) ================= */
function renderPerbaikan(){
 const mine=findings.filter(f=>f.assignee===cur.id);
 const minta=mine.filter(f=>f.status==='Proses'&&f.phase!=='dilengkapi'),tunggu=mine.filter(f=>f.status==='Proses'&&f.phase==='dilengkapi'),sel=mine.filter(f=>f.status==='Selesai');
 $('pbKpi').innerHTML=`<div class="card kpi"><small>Perlu dilengkapi</small><strong class="warn">${minta.length}</strong><em>menunggu tindakan Anda</em></div><div class="card kpi"><small>Menunggu verifikasi</small><strong>${tunggu.length}</strong><em>sudah Anda lengkapi</em></div><div class="card kpi"><small>Selesai</small><strong class="ok">${sel.length}</strong><em>terverifikasi</em></div>`;
 const q=$('pSearch').value.toLowerCase(),s=$('pStatus').value;
 const fs=mine.filter(f=>{const r=recById(f.recId);const st=f.status==='Selesai'?'selesai':f.phase==='dilengkapi'?'tunggu':'minta';return (!s||st===s)&&(!q||(r.rm+' '+r.nama+' '+f.item+' '+f.ket).toLowerCase().includes(q))}).sort((a,b)=>{const w=f=>f.status==='Selesai'?2:f.phase==='dilengkapi'?1:0;return w(a)-w(b)||b.tgl.localeCompare(a.tgl)});
 const o=pager('pbPager',fs.length,PG.pb,'pb','renderPerbaikan','permintaan');
 $('pbBody').innerHTML=fs.slice(o,o+SZ).map(f=>{const r=recById(f.recId);return `<tr><td class="nw">${fmt(f.tgl)}</td><td class="nw">${r.rm}</td><td>${esc(r.nama)}</td><td><b>${esc(f.item)}</b> ${nilaiBadge(f)}<span class="sub">Keterangan: ${esc(f.ket)}</span></td><td>${stBadge(f)}</td><td><button class="btn sm ${f.status==='Proses'&&f.phase!=='dilengkapi'?'primary':''}" onclick="openFinding(${f.id})">${f.status==='Proses'&&f.phase!=='dilengkapi'?'Lengkapi':'Detail'}</button></td></tr>`}).join('')||'<tr class="empty-row"><td colspan="6">Belum ada permintaan perbaikan untuk Anda</td></tr>';
}

/* ================= KESIAPAN KLAIM ================= */
function renderClaim(){
 const q=$('cSearch').value.toLowerCase(),[a,b]=period('cl');
 $('clKpi').innerHTML=`<div class="card kpi"><small>Siap klaim</small><strong class="ok">${records.filter(siap).length}</strong><em class="muted">semua audit sesuai</em></div><div class="card kpi"><small>Belum siap</small><strong class="warn">${records.filter(r=>!siap(r)).length}</strong><em class="muted">masih ada temuan / belum diaudit</em></div><div class="card kpi"><small>Sudah diajukan</small><strong>${records.filter(r=>r.claim==='Sudah Diajukan').length}</strong><em class="muted">status pengajuan klaim</em></div>`;
 const rs=records.filter(r=>inRange(r.tgl,a,b)&&(!q||r.rm.toLowerCase().includes(q))).sort(sortRec);
 const o=pager('clPager',rs.length,PG.cl,'cl','renderClaim','pasien');
 $('clBody').innerHTML=rs.slice(o,o+SZ).map(r=>`<tr><td class="nw">${fmt(r.tgl)}</td><td class="nw">${r.rm}</td><td>${badge(stRME(r))}</td><td>${badge(stCode(r))}</td><td>${activeF(r).length}</td><td>${badge(siap(r)?'Siap':'Belum Siap')}</td><td>${badge(r.claim)}</td></tr>`).join('')||'<tr class="empty-row"><td colspan="7">Data tidak ditemukan</td></tr>';
}
/* ================= LAPORAN ================= */
const LP_NM={'2026-09':'September 2026','2026-10':'Oktober 2026','2026-11':'November 2026'};
function lpData(){
 const p=$('lpPeriode').value,au=$('lpAudit').value,j=$('lpJenis').value;
 const months=p?[p]:Object.keys(LP_NM);
 const recs=records.filter(r=>months.includes(r.tgl.slice(0,7))&&(!j||r.jenis===j));
 const ids=new Set(recs.map(r=>r.id)),fsAll=findings.filter(f=>ids.has(f.recId)),fs=fsAll.filter(f=>!au||f.jenis===au);
 const rows=months.map(m=>{const rs=recs.filter(r=>r.tgl.startsWith(m)),i2=new Set(rs.map(r=>r.id)),ff=fs.filter(f=>i2.has(f.recId));
  return [LP_NM[m],rs.length,rs.filter(r=>r.rmDone).length,rs.filter(r=>r.codeDone).length,ff.length,ff.filter(f=>f.status!=='Selesai').length,rs.filter(siap).length]});
 if(rows.length>1)rows.push(rows.reduce((a,r)=>a.map((x,i)=>i?x+r[i]:'Total'),['Total',0,0,0,0,0,0]));
 const cr=recs.filter(r=>r.codeDone&&r.codeRekap);
 const crs=cr.slice().sort(sortRec),isA=(r,k)=>r.codeRekap[k]&&r.codeRekap[k].v==='Ada';
 const rekap=REKAP.map(([k,l])=>[l,crs.filter(r=>isA(r,k)).length,crs.filter(r=>r.codeRekap[k]&&r.codeRekap[k].v==='Tidak').length,crs.filter(r=>isA(r,k)).map(r=>r.rm).join(', ')||'-']);
 const rekapRecs={};REKAP.forEach(([k])=>{rekapRecs[k]={Ada:crs.filter(r=>r.codeRekap[k]&&r.codeRekap[k].v==='Ada'),Tidak:crs.filter(r=>r.codeRekap[k]&&r.codeRekap[k].v==='Tidak')}});
 const rekapDoc=crs.map(r=>[fmt(r.tgl),r.rm,r.nama,...REKAP.map(([k])=>isA(r,k)?'Ada':'-'),REKAP.filter(([k])=>k!=='sesuai'&&isA(r,k)).map(([k,l])=>l+': '+(r.codeRekap[k].t||'-')).join('; ')||'-']);
 const kat=CATS.map(c=>[c,fs.filter(f=>f.kategori===c).length,fs.filter(f=>f.kategori===c&&f.status!=='Selesai').length]);
 const list=fs.map(f=>({r:recById(f.recId),f})).sort((a,b)=>sortRec(a.r,b.r)||a.f.id-b.f.id).map(x=>[fmt(x.r.tgl),x.r.rm,x.r.nama,x.f.jenis,x.f.item,x.f.nilai,x.f.ket,x.f.status]);
 return {au,j,periode:p?LP_NM[p]:'September – November 2026',audit:au||'Semua',pel:j?jenisLabel(j):'Semua',rows,rekap,showRekap:au!=='Audit Dokumen',nRekap:cr.length,rekapDoc,rekapRecs,kat,list};
}
const trs=a=>a.map(r=>`<tr>${r.map(c=>`<td>${esc(String(c))}</td>`).join('')}</tr>`).join('');
function renderLaporan(){
 const d=lpData();
 $('lpBody').innerHTML=d.rows.map((r,i)=>`<tr ${r[0]==='Total'?'style="font-weight:700;background:#f8fafc"':''}>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('');
 $('lpRekapCard').hidden=!d.showRekap;
 $('lpRekap').innerHTML=REKAP.map(([k,l],i)=>`<tr><td>${l}</td><td>${rkBtn(k,'Ada',d.rekap[i][1])}</td><td>${rkBtn(k,'Tidak',d.rekap[i][2])}</td></tr>`).join('');
 $('lpKat').innerHTML=trs(d.kat);
}
const rkBtn=(k,v,n)=>n?`<button class="btn sm" onclick="openRekapList('${k}','${v}')" aria-label="Lihat ${n} dokumen">${n} dokumen ›</button>`:'0';
const RK={k:'',v:'Ada',rid:0};
function openRekapList(k,v){Object.assign(RK,{k,v,rid:0});renderRK();openModal('rkModal')}
function codeResultHTML(r){
 const A=r.codeAns||{},N=r.codeNote||{};let tp=0,tt=0,td=0;
 const secs=CODE.map(s=>{const x=score([s],A);tp+=x.pos;tt+=x.tot;td+=x.tdd;
  return `<div class="section-title" style="margin:14px 0 6px">${s.title}</div><div class="table-wrap"><table class="table"><thead><tr><th>No</th><th>Indikator</th><th>Hasil</th><th>Keterangan</th></tr></thead><tbody>${s.items.map((it,i)=>{const v=A[s.k+i],o=s.opts.find(q=>q.v===v);return `<tr><td>${i+1}</td><td>${esc(it.n)}</td><td>${o?badge(o.l||o.t,o.pos?'b-ok':o.neu?'b-gray':'b-bad'):'-'}</td><td>${esc(N[s.k+i]||'-')}</td></tr>`}).join('')}</tbody><tfoot><tr><td></td><td><b>Sub Total</b></td><td colspan="2"><b>${x.pos} / ${x.tot}</b></td></tr></tfoot></table></div>`}).join('');
 return `<div class="kv4"><div><label>Tanggal</label><b>${fmt(r.tgl)}</b></div><div><label>No. RM</label><b>${r.rm}</b></div><div><label>Nama pasien</label><b>${esc(r.nama)}</b></div><div><label>Kesesuaian total</label><b>${tp} / ${tt}${' ('+(tt-td>0?Math.round(tp/(tt-td)*100):0)+'%)'}</b></div></div>`+secs+tlRekap(r)+(r.codeCat?`<div class="section-title" style="margin:14px 0 6px">Catatan auditor</div><div>${esc(r.codeCat)}</div>`:'');
}
function renderRK(){
 const box=$('rkBox'),close=`<button class="btn" onclick="closeModal('rkModal')">Tutup</button>`;
 if(RK.rid){box.innerHTML=`<div class="modal-head"><h3>Hasil Audit Coding</h3>${close}</div><div style="margin-bottom:12px"><button class="btn sm" onclick="RK.rid=0;renderRK()">‹ Daftar RM</button></div>`+codeResultHTML(recById(RK.rid));return}
 const d=lpData(),l=d.rekapRecs[RK.k][RK.v],lab=REKAP.find(x=>x[0]===RK.k)[1];
 box.innerHTML=`<div class="modal-head"><h3>${lab} — ${RK.v} (${l.length} dokumen)</h3>${close}</div><div class="table-wrap"><table class="table"><thead><tr><th>Tanggal</th><th>No. RM</th><th>Nama Pasien</th><th>Temuan</th><th>Aksi</th></tr></thead><tbody>${l.map(r=>`<tr><td class="nw">${fmt(r.tgl)}</td><td class="nw">${r.rm}</td><td>${esc(r.nama)}</td><td>${esc((r.codeRekap[RK.k]||{}).t||'-')}</td><td><button class="btn sm go" onclick="RK.rid=${r.id};renderRK()" title="Lihat hasil audit coding" aria-label="Hasil audit coding RM ${r.rm}">&gt;</button></td></tr>`).join('')}</tbody></table></div>`;
}
function openExport(){openModal('exModal')}
/* --- unduh berkas --- */
function dlBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function exportReport(f){
 const d=lpData(),tag=($('lpPeriode').value||'semua-periode'),name=`Laporan_Audit_${tag}.${f}`;
 try{dlBlob(f==='pdf'?buildPdfReport(d):buildXlsxReport(d),name)}catch(e){showToast('Laporan gagal dibuat.');return}
 closeModal('exModal');
 showSuccess({title:'Laporan berhasil dibuat',msg:`File ${name} sedang diunduh.`,actions:[{label:'Tutup',cls:'primary'}]});
}
/* --- Excel (.xlsx) tanpa pustaka: ZIP tanpa kompresi --- */
function crc32(u){if(!crc32.t){crc32.t=[];for(let n=0,c;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crc32.t[n]=c>>>0}}let c=-1;for(let i=0;i<u.length;i++)c=crc32.t[(c^u[i])&255]^(c>>>8);return (c^-1)>>>0}
function zipStore(files,mime){
 const enc=new TextEncoder(),u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255],parts=[],cent=[];let off=0;
 files.forEach(f=>{const nm=enc.encode(f[0]),d=enc.encode(f[1]),crc=crc32(d);
  const lh=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);
  parts.push(lh,nm,d);cent.push({nm,crc,len:d.length,off});off+=lh.length+nm.length+d.length});
 let cs=0;const cp=[];
 cent.forEach(c=>{const h=new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c.crc),...u32(c.len),...u32(c.len),...u16(c.nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(c.off)]);cp.push(h,c.nm);cs+=h.length+c.nm.length});
 const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(cent.length),...u16(cent.length),...u32(cs),...u32(off),0,0]);
 return new Blob([...parts,...cp,end],{type:mime});
}
const xe=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const colL=i=>String.fromCharCode(65+i);
function sheetXML(rows,widths){
 const body=rows.map((row,ri)=>`<row r="${ri+1}">${row.map((c,ci)=>{if(c===null||c===undefined)return '';const o=typeof c==='object'?c:{v:c},ref=colL(ci)+(ri+1),st=o.s?` s="${o.s}"`:'';
  return typeof o.v==='number'?`<c r="${ref}"${st}><v>${o.v}</v></c>`:`<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`}).join('')}</row>`).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData></worksheet>`;
}
function buildXlsxReport(d){
 const T=v=>({v,s:4}),H=a=>a.map(v=>({v,s:2})),B=a=>a.map(v=>({v,s:3}));
 const meta=[[T('LAPORAN REKAPITULASI AUDIT RME DAN CODING')],['RSUD — Unit Kerja Rekam Medis'],['Periode: '+d.periode],['Jenis audit: '+d.audit+' | Jenis pelayanan: '+d.pel],['Dicetak: '+fmt(jakartaDate())+' oleh '+cur.nama],[]];
 const sh=[
  ['Ringkasan',sheetXML([...meta,H(['Periode','Data pasien','Audit RME','Audit coding','Temuan','Temuan aktif','Siap klaim']),...d.rows.map(r=>B(r))],[22,14,12,14,10,14,12])],
  ['Rekap Coding',sheetXML([...meta,H(['Kategori','Ada','Tidak','No. RM (Ada)']),...d.rekap.map(r=>B(r)),[],['Jumlah audit coding: '+d.nRekap]],[30,10,10,90])],
  ['Rekap per Dokumen',sheetXML([...meta,H(['Tanggal','No. RM','Nama pasien',...REKAP.map(x=>x[1]),'Temuan']),...d.rekapDoc.map(r=>B(r))],[12,10,24,10,14,14,14,16,16,16,70])],
  ['Temuan per Jenis',sheetXML([...meta,H(['Jenis temuan','Jumlah','Belum selesai']),...d.kat.map(r=>B(r))],[28,12,16])],
  ['Daftar Temuan',sheetXML([...meta,H(['Tanggal','No. RM','Nama pasien','Jenis audit','Indikator','Penilaian','Keterangan','Status']),...d.list.map(r=>B(r))],[12,10,24,15,48,16,48,10])]];
 const n=sh.length,X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const files=[
  ['[Content_Types].xml',X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sh.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'</Types>'],
  ['_rels/.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
  ['xl/workbook.xml',X+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sh.map((s,i)=>`<sheet name="${s[0]}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')+'</sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sh.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')+`<Relationship Id="rId${n+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',X+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9AA8B8"/></left><right style="thin"><color rgb="FF9AA8B8"/></right><top style="thin"><color rgb="FF9AA8B8"/></top><bottom style="thin"><color rgb="FF9AA8B8"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>'],
  ...sh.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,s[1]])];
 return zipStore(files,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
/* --- PDF tanpa pustaka --- */
function buildPdfReport(d){
 const W=842,H=595,M=36,CW=W-2*M,SZ=8.5,LH=11,PAD=4;let pages=[],ops=[],y=M;
 const cx=document.createElement('canvas').getContext('2d');
 const mw=(s,sz,b)=>{cx.font=(b?'bold ':'')+sz+'px Helvetica,Arial,sans-serif';return cx.measureText(s).width};
 const enc=s=>String(s).replace(/[–—−]/g,'-').replace(/[•·]/g,'-').replace(/[^\x20-\x7e\xa0-\xff]/g,'?').replace(/[\\()]/g,m=>'\\'+m);
 const txt=(x,yt,s,sz,b)=>ops.push(`BT /F${b?2:1} ${sz} Tf ${x.toFixed(1)} ${(H-yt-sz*0.85).toFixed(1)} Td (${enc(s)}) Tj ET`);
 const rect=(x,yt,w,h,fill)=>ops.push(fill?`0.86 0.9 0.945 rg ${x.toFixed(1)} ${(H-yt-h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f 0 g`:`0.6 0.66 0.72 RG 0.5 w ${x.toFixed(1)} ${(H-yt-h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
 const newPage=()=>{pages.push(ops.join('\n'));ops=[];y=M};
 const wrap=(s,w,sz,b)=>{const out=[];String(s).split('\n').forEach(par=>{let line='';par.split(' ').forEach(wd=>{while(mw(wd,sz,b)>w&&wd.length>1){let k=wd.length;while(k>1&&mw(wd.slice(0,k),sz,b)>w)k--;if(line){out.push(line);line=''}out.push(wd.slice(0,k));wd=wd.slice(k)}const t=line?line+' '+wd:wd;if(mw(t,sz,b)<=w)line=t;else{out.push(line);line=wd}});out.push(line)});return out};
 const para=(s,sz,b,gap)=>{if(y+sz+gap>H-M-16)newPage();txt(M,y,s,sz,b);y+=sz+(gap||4)};
 function table(fr,head,rows){
  const ws=fr.map(f=>f*CW);
  const row=(cells,hd)=>{const ls=cells.map((c,i)=>wrap(c,ws[i]-2*PAD,SZ,hd));const h=Math.max(...ls.map(l=>l.length))*LH+2*PAD;
   if(y+h>H-M-16){newPage();if(!hd)row(head,true)}
   let x=M;ls.forEach((l,i)=>{if(hd)rect(x,y,ws[i],h,true);rect(x,y,ws[i],h);l.forEach((t,k)=>txt(x+PAD,y+PAD+k*LH,t,SZ,hd));x+=ws[i]});y+=h};
  row(head,true);rows.forEach(r=>row(r.map(String),false));y+=10;
 }
 para('LAPORAN REKAPITULASI AUDIT RME DAN CODING',14,true,6);
 para('RSUD — Unit Kerja Rekam Medis',10,false,10);
 para('Periode: '+d.periode,9,false,3);para('Jenis audit: '+d.audit+'   |   Jenis pelayanan: '+d.pel,9,false,3);para('Dicetak: '+fmt(jakartaDate())+' oleh '+cur.nama,9,false,12);
 para('1. Ringkasan per Periode',10.5,true,5);
 table([.22,.13,.13,.14,.12,.14,.12],['Periode','Data pasien','Audit RME','Audit coding','Temuan','Temuan aktif','Siap klaim'],d.rows);
 if(d.showRekap){para('2. Rekapitulasi Temuan Audit Coding (jumlah audit: '+d.nRekap+')',10.5,true,5);table([.2,.06,.06,.68],['Kategori','Ada','Tidak','No. RM (Ada)'],d.rekap);para('Rekapitulasi per Dokumen RM',9.5,true,4);table([.07,.06,.12,.08,.08,.08,.08,.08,.08,.08,.19],['Tanggal','No. RM','Nama pasien','Sesuai','Overcoding Dx','Undercoding Dx','Miscoding Dx','Tdk Sesuai Tindakan','Undercoding Tindakan','Dok Tidak Lengkap','Temuan'],d.rekapDoc.length?d.rekapDoc:[['-','-','Belum ada audit coding','','','','','','','','']])}
 para((d.showRekap?'3':'2')+'. Temuan per Jenis',10.5,true,5);
 table([.5,.25,.25],['Jenis temuan','Jumlah','Belum selesai'],d.kat);
 para((d.showRekap?'4':'3')+'. Daftar Temuan',10.5,true,5);
 table([.08,.07,.14,.1,.25,.09,.19,.08],['Tanggal','No. RM','Nama pasien','Jenis audit','Indikator','Penilaian','Keterangan','Status'],d.list.length?d.list:[['-','-','Tidak ada temuan','-','-','-','-','-']]);
 pages.push(ops.join('\n'));
 const n=pages.length;pages=pages.map((c,i)=>{ops=[];txt(M,H-M+8,'VeriCheck+ — RSUD — Unit Kerja Rekam Medis',7.5,false);txt(W-M-70,H-M+8,`Halaman ${i+1} dari ${n}`,7.5,false);return c+'\n'+ops.join('\n')});
 const objs=[];const add=s=>objs.push(s);
 add('<< /Type /Catalog /Pages 2 0 R >>');add('');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 const kids=[];pages.forEach(c=>{add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);const ci=objs.length;add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${ci} 0 R >>`);kids.push(objs.length+' 0 R')});
 objs[1]=`<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
 let out='%PDF-1.4\n';const offs=[];objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const xr=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
 const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;
 return new Blob([u],{type:'application/pdf'});
}

/* ================= PENGGUNA & AKUN ================= */
const ACC={tab:'akun'},UF={q:'',role:'',st:''};
function renderAkun(){
 const V=isV();if(!V)ACC.tab='akun';
 $('accTabs').innerHTML=`<button class="${ACC.tab==='akun'?'on':''}" onclick="ACC.tab='akun';renderAkun()">Pengaturan Akun</button>`+(V?`<button class="${ACC.tab==='users'?'on':''}" onclick="ACC.tab='users';renderAkun()">Data Pengguna</button>`:'');
 $('accAct').innerHTML=ACC.tab==='users'?`<button class="btn primary" onclick="openUser(0)">Tambah Pengguna</button>`:'';
 if(ACC.tab==='akun'){
  $('accBody').innerHTML=`<div class="grid g2"><div class="card"><div class="section-title">Profil</div>
   <div class="field"><label>Nama lengkap</label><input id="acNama" value="${esc(cur.nama)}"></div>
   <div class="field"><label>Username</label><input value="${esc(cur.username)}" readonly></div>
   <div class="field"><label>Peran</label><input value="${esc(cur.role)}" readonly></div>
   <div class="field"><label>Unit / jabatan</label><input id="acUnit" value="${esc(cur.unit)}"></div>
   <div class="field"><label>Email</label><input id="acEmail" value="${esc(cur.email)}"></div>
   <button class="btn primary" onclick="saveProfile()">Simpan Profil</button></div>
   <div class="card"><div class="section-title">Ubah Kata Sandi</div>
   <div class="field"><label>Kata sandi saat ini</label><input id="acOld" type="password" autocomplete="current-password"></div>
   <div class="field"><label>Kata sandi baru</label><input id="acNew" type="password" autocomplete="new-password"></div>
   <div class="field"><label>Ulangi kata sandi baru</label><input id="acNew2" type="password" autocomplete="new-password"></div>
   <div id="acErr" class="hint-err" style="margin:-4px 0 10px" hidden></div>
   <button class="btn primary" onclick="savePw()">Ubah Kata Sandi</button>
   <hr style="border:0;border-top:1px solid var(--line);margin:22px 0 14px"><div class="section-title">Data Simulasi</div><button class="btn danger" onclick="resetDemo()">Reset Data Simulasi</button></div></div>`;
 }else{
  $('accBody').innerHTML=`<div class="card"><div class="toolbar"><input type="text" id="uQ" placeholder="Cari nama / username" value="${esc(UF.q)}" oninput="UF.q=this.value;renderUsers()"><select id="uR" onchange="UF.role=this.value;renderUsers()"><option value="">Semua peran</option>${['Verifikator','DPJP','Coder','Perawat'].map(r=>`<option ${UF.role===r?'selected':''}>${r}</option>`).join('')}</select><select id="uS" onchange="UF.st=this.value;renderUsers()"><option value="">Semua status</option><option value="a" ${UF.st==='a'?'selected':''}>Aktif</option><option value="n" ${UF.st==='n'?'selected':''}>Nonaktif</option></select></div>
   <div class="table-wrap"><table class="table"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Unit</th><th>Status</th><th>Aksi</th></tr></thead><tbody id="usrBody"></tbody></table></div></div>`;
  renderUsers();
 }
}
function renderUsers(){
 const q=UF.q.toLowerCase();
 const l=users.filter(u=>(!UF.role||u.role===UF.role)&&(!UF.st||(UF.st==='a')===u.aktif)&&(!q||(u.nama+' '+u.username).toLowerCase().includes(q)));
 $('usrBody').innerHTML=l.map(u=>`<tr><td>${esc(u.nama)}</td><td>${esc(u.username)}</td><td>${u.role}</td><td>${esc(u.unit)}</td><td>${u.aktif?badge('Aktif','b-ok'):badge('Nonaktif','b-gray')}</td><td><div class="users-actions"><button class="btn sm" onclick="openUser(${u.id})">Ubah</button><button class="btn sm" onclick="resetPw(${u.id})">Reset Sandi</button>${u.id===cur.id?'':`<button class="btn sm ${u.aktif?'danger':''}" onclick="toggleAktif(${u.id})">${u.aktif?'Nonaktifkan':'Aktifkan'}</button>`}</div></td></tr>`).join('')||'<tr class="empty-row"><td colspan="6">Pengguna tidak ditemukan</td></tr>';
}
async function saveProfile(){
 const nama=$('acNama').value.trim();
 if(!nama){showToast('Nama tidak boleh kosong.');return}
 if(!await command('profile',{nama,unit:$('acUnit').value,email:$('acEmail').value}))return;
 $('uAv').textContent=initials(nama);$('uName').textContent=nama.replace(/,.*$/,'');$('sfName').textContent=nama.replace(/,.*$/,'');
 showSuccess({title:'Profil diperbarui',msg:'Perubahan data akun sudah disimpan.',actions:[{label:'Tutup',cls:'primary'}]});
}
async function savePw(){
 const o=$('acOld').value,n=$('acNew').value,n2=$('acNew2').value,e=$('acErr');
 const display=message=>{e.textContent=message;e.hidden=false};
 if(n.length<6){display('Kata sandi baru minimal 6 karakter.');return}
 if(n!==n2){display('Ulangi kata sandi tidak sama.');return}
 if(!await command('password',{old:o,password:n},display))return;
 e.hidden=true;$('acOld').value=$('acNew').value=$('acNew2').value='';
 showSuccess({title:'Kata sandi diubah',msg:'Gunakan kata sandi baru pada saat masuk berikutnya.',actions:[{label:'Tutup',cls:'primary'}]});
}
function openUser(id){
 const u=id?userById(id):{nama:'',username:'',role:'DPJP',unit:'',email:'',aktif:true};
 $('usrBox').innerHTML=`<div class="modal-head"><h3>${id?'Ubah Pengguna':'Tambah Pengguna'}</h3><button class="btn" onclick="closeModal('usrModal')">Tutup</button></div>
 <div class="field"><label>Nama lengkap</label><input id="uNama" value="${esc(u.nama)}"></div>
 <div class="field"><label>Username</label><input id="uUser" value="${esc(u.username)}" ${id?'readonly':''}></div>
 <div class="field"><label>Peran</label><select id="uRole">${['Verifikator','DPJP','Coder','Perawat'].map(r=>`<option ${u.role===r?'selected':''}>${r}</option>`).join('')}</select></div>
 <div class="field"><label>Unit / jabatan</label><input id="uUnit" value="${esc(u.unit)}"></div>
 <div class="field"><label>Email</label><input id="uMail" value="${esc(u.email)}"></div>
 ${id?'':'<div class="field"><label>Kata sandi awal</label><input id="uPw" type="password"></div>'}
 <div id="uErr" class="hint-err" style="margin-bottom:10px" hidden></div>
 <div class="acts"><button class="btn primary" onclick="saveUser(${id})">Simpan</button><button class="btn" onclick="closeModal('usrModal')">Batal</button></div>`;
 openModal('usrModal');
}
async function saveUser(id){
 const e=$('uErr'),display=message=>{e.textContent=message;e.hidden=false};
 const result=await command('users',{action:'save',id,nama:$('uNama').value,username:$('uUser').value,
  role:$('uRole').value,unit:$('uUnit').value,email:$('uMail').value,password:$('uPw')?.value},display);
 if(!result)return;
 closeModal('usrModal');renderUsers();showToast(id?'Data pengguna diperbarui.':'Pengguna baru ditambahkan.');
}
async function resetPw(id){
 const result=await command('users',{action:'reset-password',id});
 if(result)showToast(`Kata sandi ${result.name} direset menjadi: ${result.password}`);
}
async function toggleAktif(id){
 const result=await command('users',{action:'toggle',id,active:userById(id)?.aktif});
 if(result){renderUsers();showToast(`${result.name} ${result.active?'diaktifkan':'dinonaktifkan'}.`)}
}
async function resetDemo(){
 if(!confirm('Kembalikan seluruh data simulasi (pasien, temuan, notifikasi, pengguna) ke kondisi awal?'))return;
 const result=await command('reset-demo');
 if(!result)return;
 if(!result.signedOut)go('akun');
 showToast(result.signedOut?'Data simulasi dipulihkan. Silakan masuk kembali.':'Data simulasi dikembalikan ke kondisi awal.');
}
/* ================= RENDER MAP & INIT ================= */
const RENDER={dashboard:renderDash,data:renderData,temuan:renderTemuan,claim:renderClaim,laporan:renderLaporan,perbaikan:renderPerbaikan,notif:renderNotif,akun:renderAkun,'rme-view':renderView,'audit-rm':()=>renderAudit('rm'),'audit-code':()=>renderAudit('code')};
async function refreshState(initial=false){
 if(pending||(!initial&&(!cur||document.hidden)))return;
 const started=sessionGeneration;
 try{
  const result=await api('state'+(revision<0?'':'?revision='+revision));
  if(!result||started!==sessionGeneration||pending||result.state.revision<=revision)return;
  const wasSignedIn=!!cur;
  const before=wasSignedIn?myUnread():[];
  receive(result.state);
  if(!wasSignedIn){enterApp();return}
  updateBell();
  const fresh=myNotifs().find(n=>!n.read&&!before.includes(n.id));
  if(fresh)showToast('Notifikasi baru: '+fresh.title);
  if(['dashboard','data','temuan','claim','laporan','perbaikan','notif','rme-view'].includes(curPage))RENDER[curPage]();
  if($('tlModal').classList.contains('open')&&(!recById(TL.recId)||(TL.fid&&!findings.some(f=>f.id===TL.fid)))){
   closeModal('tlModal');
  }
 }catch(error){
  if(cur&&started===sessionGeneration&&!pending&&error.status===401)leaveApp(error.message);
 }
}

Object.assign(window,{
 ACC,PG,RK,S,UF,back,backToFinding,closeDD,closeModal,doLogin,exportReport,go,logout,notifOpen,
 okAct,openAudit,openExport,openFinding,openGroup,openPick,openRME,openRekapList,openUser,readAll,
 renderAkun,renderClaim,renderDash,renderData,renderLaporan,renderNotif,renderPerbaikan,renderPick,
 renderRK,renderTemuan,renderUsers,resetDemo,resetPeriod,resetPw,rmeTab,rmStep,saveCode,
 saveProfile,savePw,saveRM,saveUser,tlAct,tlBackList,tlOpen,tlTab,toCode,toggleAktif,toggleBell,
 togglePw,toggleSide,toggleUserMenu
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  ['pickModal','tlModal','usrModal','okModal'].forEach(closeModal);
  closeDD();
 }
});
try{history.replaceState({v:1},'')}catch{canHist=false}
refreshState(true);
window.addEventListener('focus',()=>refreshState());
window.setInterval(refreshState,10000);
