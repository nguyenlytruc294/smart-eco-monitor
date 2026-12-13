// CẤU HÌNH: để trống API = dữ liệu mô phỏng. Khi ESP32 sẵn sàng, điền địa chỉ, ví dụ 'http://192.168.1.50'
// ESP32 trả JSON tại GET /api/status: {"temp":27.0,"level":80,"humidity":68,"pump":true}
// Lệnh bơm: GET /api/pump?on=1 hoặc on=0
// URL: địa chỉ in vào mã QR. Để trống = tự dùng địa chỉ trang hiện tại.
const CFG={API:'https://smart-eco-monitor-default-rtdb.asia-southeast1.firebasedatabase.app',POLL:3000,URL:''};
const $=i=>document.getElementById(i),pad=n=>String(n).padStart(2,'0');
const U={'.':.5,'°':.75,'C':1.15,'%':1.7,':':.5,'/':.6,' ':.5,'+':.95,'-':.6,'(':.55,')':.55,'h':1};
const wu=s=>[...s].reduce((a,c)=>a+(U[c]!==undefined?U[c]:1),0);
function ST(id,s,fill){const e=$(id);e.textContent=s;e.setAttribute('textLength',(+e.dataset.k*wu(s)).toFixed(1));if(fill)e.setAttribute('fill',fill);}
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const full=d=>pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const demo=!CFG.API;
let hist=[],pump=true,online=true,range=1,last=new Date(),pumpLock=0;
if(demo){const n=Date.now();for(let i=144;i>=0;i--)hist.push({t:n-i*6e5,temp:27+.6*Math.sin(i/9)+Math.random()*.1,level:80+3*Math.sin(i/7),hum:68+2*Math.sin(i/11)});}
async function poll(){
 try{
  let p;
  if(demo){const l=hist[hist.length-1];p={temp:clamp(l.temp+(Math.random()-.5)*.2,26,28.5),level:clamp(l.level+(Math.random()-.5)*2,74,86),hum:clamp(l.hum+(Math.random()-.5)*1.2,63,73)};}
  else{const r=await fetch(CFG.API+'/status.json',{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();if(!j||!j.ts||Math.abs(Date.now()-j.ts)>30000)throw 0;p={temp:+j.temp,level:+j.level,hum:+j.humidity};if(typeof j.pump==='boolean'&&Date.now()>pumpLock)pump=j.pump;}
  hist.push({t:Date.now(),temp:p.temp,level:p.level,hum:p.hum});if(hist.length>2000)hist.shift();last=new Date();online=true;
 }catch(e){online=false}
 render();
}
function dlt(idT,idP,key,unit,dig,cx){
 const c=hist[hist.length-1];if(!c)return;
 const tg=c.t-36e5,base=hist.reduce((a,b)=>Math.abs(b.t-tg)<Math.abs(a.t-tg)?b:a),d=c[key]-base[key];
 ST(idT,(d>=0?'+':'')+d.toFixed(dig)+unit+' (1h)');
 $(idP).setAttribute('points',d<0?(cx-7.5)+',247 '+(cx+7.5)+',247 '+cx+',261':(cx-7.5)+',261 '+(cx+7.5)+',261 '+cx+',247');
}
function chart(){
 const x0=860,dx=150.25,yb=672,ys=2.57,Y=v=>yb-ys*v,X=k=>x0+dx*k,now=Date.now(),span=range*36e5;
 const near=t=>hist.length?hist.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a):null;
 let s='';
 for(let v=0;v<=100;v+=20){
  if(v)s+='<line x1="'+x0+'" x2="'+X(4)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="#dfe4ec" stroke-width="1.4"/>';
  s+='<text x="836" y="'+(Y(v)+7.5)+'" text-anchor="end" font-size="19.7" font-weight="500" fill="#1b2236" textLength="'+(10.3*String(v).length)+'" lengthAdjust="spacingAndGlyphs">'+v+'</text>';
 }
 const P=[];
 for(let k=0;k<5;k++){
  const t=now-span+span*k/4,lb=hm(new Date(t));P.push(near(t));
  if(k)s+='<line x1="'+X(k)+'" x2="'+X(k)+'" y1="'+Y(100)+'" y2="'+yb+'" stroke="#dfe4ec" stroke-width="1.4"/>';
  s+='<text x="'+X(k)+'" y="701" text-anchor="middle" font-size="17" font-weight="500" fill="#1b2236" textLength="'+(8.9*wu(lb)).toFixed(1)+'" lengthAdjust="spacingAndGlyphs">'+lb+'</text>';
 }
 s+='<line x1="'+x0+'" x2="'+x0+'" y1="'+Y(100)+'" y2="'+yb+'" stroke="#6c788f" stroke-width="1.8"/><line x1="'+x0+'" x2="'+X(4)+'" y1="'+yb+'" y2="'+yb+'" stroke="#6c788f" stroke-width="1.8"/>';
 [['temp','#fe3076'],['level','#1c9ca8']].forEach(function(a){
  const key=a[0],col=a[1];
  s+='<polyline fill="none" stroke="'+col+'" stroke-width="4.2" stroke-linejoin="round" points="'+P.map((h,k)=>X(k)+','+Y(h?h[key]:0)).join(' ')+'"/>';
  P.forEach((h,k)=>{s+='<circle cx="'+X(k)+'" cy="'+Y(h?h[key]:0)+'" r="6" fill="'+col+'"/>';});
 });
 $('cg').innerHTML=s;
}
function pill(r,d,t,on,txtOn,txtOff){
 $(r).setAttribute('fill',on?'#d9fbd6':'#ffe0ea');$(d).setAttribute('fill',on?'#1cb65e':'#f0457b');ST(t,on?txtOn:txtOff,on?'#1b7a47':'#b8184f');
}
function render(){
 const c=hist[hist.length-1];
 if(c){const ok=c.level>=50;ST('vT',c.temp.toFixed(1)+'°C');ST('vL',ok?'ĐỦ':'THẤP',ok?'#050c28':'#d9304f');ST('vH',Math.round(c.hum)+'%');dlt('dT','tT','temp','°C',1,440);ST('dL',ok?'Phao: đủ nước':'Phao: thiếu nước',ok?'#1b7a47':'#d9304f');$('tL').setAttribute('points','');dlt('dH','tH','hum','%',0,1263.5);
  $('sr').textContent='Nhiệt độ nước '+c.temp.toFixed(1)+' độ C, mực nước '+(ok?'đủ':'thấp')+', độ ẩm không khí '+Math.round(c.hum)+' phần trăm.';}
 ST('cnT',online?'Đang kết nối':'Mất kết nối');$('cnD').setAttribute('fill',online?'#14a569':'#f0457b');
 pill('pE','eD','eT',online,'Trực tuyến','Mất kết nối');
 pill('pP','pD','pT',pump,'Đang chạy','Đã tắt');
 $('bP').classList.toggle('poff',!pump);
 ST('iP',demo?'192.168.4.1':'Internet');ST('iT',full(last));
 chart();
}
function tick(){const d=new Date();ST('tm',pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()));ST('dt',pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear());}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('on'));b.classList.add('on');range=+b.dataset.r;chart();});
$('bP').onclick=()=>{if(demo){pump=!pump;render();return;}const pin=prompt('Nhập mã PIN để điều khiển bơm:');if(!pin)return;const on=!pump;fetch(CFG.API+'/cmd.json',{method:'PUT',body:JSON.stringify({on:on,pin:pin,t:Date.now()})}).then(r=>{if(!r.ok){alert('Sai mã PIN');return;}pump=on;pumpLock=Date.now()+8000;render();}).catch(()=>alert('Không gửi được lệnh, kiểm tra mạng.'));};
$('bR').onclick=()=>{const b=$('bR');b.classList.add('spin');poll();setTimeout(()=>b.classList.remove('spin'),800);};
function drawQR(){
 if(typeof qrcode==='undefined')return false;
 const q=qrcode(0,'M');q.addData(CFG.URL||location.href.split('#')[0]);q.make();
 const n=q.getModuleCount(),c=112/n;let s='';
 for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))s+='<rect x="'+(k*c).toFixed(2)+'" y="'+(r*c).toFixed(2)+'" width="'+(c+.3).toFixed(2)+'" height="'+(c+.3).toFixed(2)+'"/>';
 $('qr').innerHTML=s;return true;
}
let qt=0;const qi=setInterval(()=>{if(drawQR()||++qt>30)clearInterval(qi)},400);
setInterval(poll,CFG.POLL);setInterval(tick,1000);tick();poll();
