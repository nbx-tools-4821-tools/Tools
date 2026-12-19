// Amazon — "Delivered with a smile" (concept). Everything is a pure function of t.
const {VW,VH,clamp,lerp,P,E,spring,kf,bell,f2,sm,S,el,css,show,group,mix}=M;
const DUR=34, OR='#FF9900', INK='#0F1111', TEAL='#007185', GREEN='#067D62';
const ST=M.stage({per:2200,bg:'#F6F4F0',grain:.03});
const D=(par,st,html)=>{ const e=el('div','a',par,html); if(st) e.style.cssText+=';'+st; return e; };
const io=E.io, io2=E.io2;
const pop=(dt,f=2.6,z=.55)=>clamp(spring(dt,f,z),0,1.25);

// ================= timeline =================
const T={ dot:0, sweep:[.12,1.18], arrow:1.18, sheen:[1.45,2.25], fall:2.2, tile:2.48, tape:2.8, ink:[2.72,3.05], morph:[3.3,4.12], move:[3.25,4.2], reveal:[3.95,4.42],
  srch:4.95, kb:[5.0,5.38], type:5.42, KD:.08, sug:5.55, sugC:6.25, kbD:[6.3,6.62], res:6.36, resC:7.15, pd:[7.2,7.68], sw:8.05, swap:[8.08,8.55], scroll:[8.85,9.25], buy:9.45, spin:[9.5,9.95], ok:9.95, sheet:10.05, trk:10.55,
  mapIn:[10.62,10.86], brk:[10.95,12.05], side:12.05, go:12.2, stops:[13.7,15.5,17.2], arrive:19.0, done:19.12, photo:19.45, exp:[19.9,21.08],
  lift:[21.05,22.35], cut:[22.95,23.28], flap:[23.38,23.48,23.74,23.84], rise:[24.5,25.8], ring:25.55, boxOut:[28.3,29.1], front:[28.2,29.4],
  arc:29.42, cfade:[29.55,30.05], orng:[29.75,30.15], emorph:[30.0,30.6], swap2:30.62, arrow2:30.66, lets:30.8, tag:31.65, conc:32.55 };
const QUERY='echo dot';

// ================= background: soft drifting warm + mint light =================
const BLW=D(ST.bg,'inset:-200px;filter:blur(90px);opacity:.75');
const BL=[['#FFD9A6',.55,720],['#BFEDE1',.5,640],['#FFE7C7',.6,820],['#D6ECF7',.45,600]].map(([c,o,r])=>D(BLW,`left:0;top:0;width:${r}px;height:${r}px;margin:${-r/2}px 0 0 ${-r/2}px;border-radius:50%;background:radial-gradient(circle,${c} 0%,rgba(255,255,255,0) 70%);opacity:${o}`));

// ================= HOOK: real Amazon logo, assembled =================
const A=window.AMZ, LS=1.5;
const LG=group(ST.world);
const LET=[['a',0,92],['m',101,231],['a',243,336],['z',345,419],['o',426,514],['n',525,604]];
function letterEl(par,k,scale,ink='#141414'){ const [ch,x0,x1]=LET[k]; const w=(x1-x0)*scale, h=112*scale;
  const d=ch==='a'?`<path d="${A.a}" transform="translate(${k===0?0:A.a2dx} 0)"/>`:`<path d="${A.zmon}"/>`;
  const e=D(par,`left:${f2((x0-301.5)*scale)}px;top:${f2((-2-91)*scale)}px;width:${f2(w)}px;height:${f2(h)}px;transform-origin:50% 62%`,
    `<svg width="${f2(w)}" height="${f2(h)}" viewBox="${x0} -2 ${x1-x0} 112" style="display:block"><defs><linearGradient id="sh${par.id||'p'}${k}" gradientUnits="userSpaceOnUse" x1="-60" y1="0" x2="60" y2="30"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g fill="${ink}">${d}</g><g fill="url(#sh${par.id||'p'}${k})">${d}</g></svg>`);
  e._grad=e.querySelector('linearGradient'); return e; }
LG.id='lg'; const LETS=LET.map((_,k)=>letterEl(LG,k,LS));
// smile (mask-revealed by a travelling dot) + arrowhead
const SMS=1.5, SMV=[80,104,332,86];
const SMI=D(ST.world,`left:${-SMV[2]*SMS/2}px;top:${-SMV[3]*SMS/2}px;width:${SMV[2]*SMS}px;height:${SMV[3]*SMS}px`,
 `<svg width="${SMV[2]*SMS}" height="${SMV[3]*SMS}" viewBox="${SMV.join(' ')}" style="display:block;overflow:visible"><defs><mask id="smk" maskUnits="userSpaceOnUse" x="40" y="60" width="420" height="180"><path id="smkp" d="M88 119 Q258 217.5 376 138" stroke="#fff" stroke-width="48" fill="none" pathLength="1" stroke-dasharray="0 2"/></mask></defs>
 <path id="smp" d="${A.smile}" fill="${OR}" mask="url(#smk)"/><g id="arr"><path id="arrp" d="${A.arrow}" fill="${OR}"/></g><circle id="dot" r="12" fill="${OR}"/></svg>`);
const smkp=SMI.querySelector('#smkp'), smp=SMI.querySelector('#smp'), arr=SMI.querySelector('#arr'), arrp=SMI.querySelector('#arrp'), dot=SMI.querySelector('#dot');
const RIP=D(ST.world,'left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;border:3px solid '+OR);
// arc-length param of the smile centreline
const QB=u=>[(1-u)**2*88+2*u*(1-u)*258+u*u*376,(1-u)**2*119+2*u*(1-u)*217.5+u*u*138];
const ARC=(()=>{ const a=[0]; let p=QB(0); for(let i=1;i<=400;i++){ const q=QB(i/400); a.push(a[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1])); p=q; } return a.map(v=>v/a[400]); })();
const QBs=s=>{ let i=0; while(i<399&&ARC[i+1]<s) i++; const f=(s-ARC[i])/((ARC[i+1]-ARC[i])||1); return QB((i+f)/400); };

// ================= DEVICE: app icon -> iPhone =================
const SW=390, SH=844, SC=1.05;
const dev=group(ST.world);
const dshadow=D(dev,'background:rgba(60,40,20,.35);filter:blur(36px)');
const frame=D(dev,'background:linear-gradient(135deg,#8E8A84,#ECE9E4 22%,#7D7A75 48%,#DAD7D2 74%,#6E6B66);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)');
const BTN=[['l',150,32],['l',205,62],['l',280,62],['r',230,96]].map(([sd,y0,h0])=>{ const b=D(dev,'width:5px;border-radius:3px;background:linear-gradient(90deg,#77736E,#D9D6D1,#77736E)'); b.sd=sd; b.y0=y0; b.h0=h0; return b; });
const body=D(dev,'background:#000;overflow:hidden');
const SPL=D(body,'background:#fff');
const KR=D(body,`inset:0;background:radial-gradient(120% 90% at 30% 20%,#E8BC82 0%,#D19C5B 55%,#BC8546 100%)`);
D(KR,'inset:0;opacity:.35;background-image:repeating-linear-gradient(90deg,rgba(90,55,20,.08) 0 2px,rgba(0,0,0,0) 2px 7px)');
const TAPE=D(body,'left:0;top:0;width:100%;background:linear-gradient(180deg,#63AEE6,#3D8FD0);clip-path:polygon(0 0,100% 0,100% 82%,93% 100%,86% 84%,79% 100%,72% 84%,65% 100%,58% 84%,51% 100%,44% 84%,37% 100%,30% 84%,23% 100%,16% 84%,9% 100%,2% 84%,0 92%)');
const SCR=D(body,`left:0;top:0;width:${SW}px;height:${SH}px;transform-origin:0 0;overflow:hidden;background:#E3E6E6;border-radius:52px;font-family:Inter`);
const W=(ax,ay)=>[-330+(ax-195)*SC,(ay-422)*SC];

// ---------- app: header ----------
const HDR=D(SCR,'left:0;top:0;width:390px;height:110px;background:linear-gradient(180deg,#86D9E2 0%,#A5E5D2 100%)');
const SF=D(HDR,'left:12px;top:56px;width:366px;height:44px;border-radius:10px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)');
D(SF,'left:11px;top:10px',ic('search',24,INK));
const SFph=D(SF,'left:46px;top:0;font:400 17px/44px Inter;color:#6F7373','Search Amazon');
const SFtx=D(SF,'left:46px;top:0;font:400 17px/44px Inter;color:#0F1111;white-space:pre','');
const SFcar=D(SF,'left:46px;top:11px;width:2px;height:22px;background:#007185;border-radius:1px');
const SFcam=D(SF,'left:330px;top:10px',ic('camera',24,'#565959'));
const SFx=D(SF,'left:332px;top:11px',ic('x',21,'#A7ACAC'));
const SFring=D(SF,'left:-2px;top:-2px;width:370px;height:48px;border-radius:12px;border:2.5px solid #007185');
const DLV=D(SCR,'left:0;top:110px;width:390px;height:36px;background:#C6EEE4',`<div class="a fx" style="left:12px;top:7px;gap:5px;font:500 13.5px Inter;color:${INK}">${ic('pin',21,INK)}<span>Deliver to Alex - Seattle 98109</span>${ic('chev',15,INK)}</div>`);
// ---------- app: home ----------
const HM=D(SCR,'left:0;top:146px;width:390px;height:615px;background:#E3E6E6;overflow:hidden');
const HMc=D(HM,'left:0;top:0;width:390px;height:900px');
['Prime','Deals','Fresh','Pharmacy','Music','Video'].reduce((x,s)=>{ const w=s.length*8.6+30; D(HMc,`left:${x}px;top:10px;height:32px;width:${w}px;border-radius:16px;background:#fff;font:600 14px/32px Inter;text-align:center;color:${INK};box-shadow:0 1px 2px rgba(0,0,0,.1)`,s==='Prime'?'<span style="color:#1399FF;font-style:italic;font-weight:800">prime</span>':s); return x+w+8; },12);
const BAN=D(HMc,'left:12px;top:54px;width:366px;height:206px;border-radius:14px;overflow:hidden;background:linear-gradient(125deg,#1B2633 0%,#2F4257 60%,#3E5A73 100%)');
D(BAN,'left:20px;top:22px;font:700 12.5px Inter;letter-spacing:.08em;color:#FF9900','NEW · ALL-NEW DESIGN');
D(BAN,'left:20px;top:44px;font:800 30px/1.05 Inter;color:#fff;letter-spacing:-.02em','Echo Dot');
D(BAN,'left:20px;top:82px;width:170px;font:500 14px/1.35 Inter;color:#C9D3DC','Our most popular smart speaker, now with better sound.');
D(BAN,'left:20px;top:150px;height:34px;padding:0 16px;border-radius:17px;background:#FFD814;font:600 14px/34px Inter;color:#0F1111','Shop now');
const BANimg=el('img','a',BAN); css(BANimg,{left:'180px',top:'14px',width:'190px',height:'190px'});
const KSC=D(HMc,'left:12px;top:274px;width:366px;height:318px;border-radius:14px;background:#fff');
D(KSC,'left:16px;top:16px;font:700 18px Inter;color:#0F1111','Keep shopping for');
const KSimg=[]; ['Smart speakers','Echo Show 8','Smart home','Alexa devices'].forEach((s,i)=>{ const x=16+(i%2)*171, y=52+Math.floor(i/2)*128; D(KSC,`left:${x}px;top:${y}px;width:163px;height:100px;border-radius:8px;background:#F3F4F4`); const im=el('img','a',KSC); css(im,{left:x+37+'px',top:y+5+'px',width:'90px',height:'90px'}); KSimg.push(im); D(KSC,`left:${x}px;top:${y+104}px;font:500 12.5px Inter;color:#0F1111`,s); });
D(HMc,'left:12px;top:606px;width:366px;height:200px;border-radius:14px;background:#fff',`<div class="a" style="left:16px;top:16px;font:700 18px Inter">Deals for you</div>`);
// ---------- tab bar ----------
const TB=D(SCR,'left:0;top:761px;width:390px;height:83px;background:#fff;border-top:1px solid #D5D9D9');
[['home',TEAL],['person','#0F1111'],['cart','#0F1111'],['menu','#0F1111']].forEach(([n,c],i)=>D(TB,`left:${i*97.5+36}px;top:12px`,ic(n,28,c)));
D(TB,'left:36px;top:0;width:28px;height:3px;border-radius:0 0 3px 3px;background:'+TEAL); D(TB,'left:245px;top:6px;font:800 12px Inter;color:#FF9900','0');
// ---------- search suggestions ----------
const SG=D(SCR,'left:0;top:110px;width:390px;height:734px;background:#fff');
const SUGS=['echo dot','echo dot 5th gen','echo dot with clock','echo dot kids','echo dot 2 pack'];
const SGR=SUGS.map((s,i)=>D(SG,`left:0;top:${8+i*50}px;width:390px;height:50px;border-bottom:1px solid #EEF0F0`,`<div class="a" style="left:16px;top:14px">${ic('search',21,'#8D9696')}</div><div class="a" style="left:52px;top:0;font:400 16.5px/50px Inter;color:#0F1111">echo dot<b style="font-weight:700">${s.slice(8)}</b></div><div class="a" style="left:350px;top:14px">${ic('arrowUL',21,'#8D9696')}</div>`));
// ---------- keyboard ----------
const KB=D(SCR,'left:0;top:553px;width:390px;height:291px;background:#D1D4DA');
D(KB,'left:0;top:0;width:390px;height:44px;font:400 16px/44px Inter;color:#0F1111',`<div class="a" style="left:0;width:130px;text-align:center">"echo"</div><div class="a" style="left:130px;width:1px;top:10px;height:24px;background:#B4B8BF"></div><div class="a" style="left:130px;width:130px;text-align:center">echo dot</div><div class="a" style="left:260px;width:1px;top:10px;height:24px;background:#B4B8BF"></div><div class="a" style="left:260px;width:130px;text-align:center">echoes</div>`);
const KEYS={};
const krow=(s,y,x0)=>[...s].forEach((c,i)=>{ const k=D(KB,`left:${x0+i*38.4}px;top:${y}px;width:32.4px;height:42px;border-radius:5px;background:#fff;box-shadow:0 1px 0 #898A8D;font:400 23px/42px Inter;text-align:center;color:#0F1111`,c); KEYS[c]=k; });
krow('qwertyuiop',50,6); krow('asdfghjkl',104,25.2); krow('zxcvbnm',158,63.6);
D(KB,'left:6px;top:158px;width:44px;height:42px;border-radius:5px;background:#ADB2BB;box-shadow:0 1px 0 #898A8D'); D(KB,'left:340px;top:158px;width:44px;height:42px;border-radius:5px;background:#ADB2BB;box-shadow:0 1px 0 #898A8D');
D(KB,'left:6px;top:212px;width:88px;height:42px;border-radius:5px;background:#ADB2BB;box-shadow:0 1px 0 #898A8D;font:400 16px/42px Inter;text-align:center','123');
KEYS[' ']=D(KB,'left:100px;top:212px;width:190px;height:42px;border-radius:5px;background:#fff;box-shadow:0 1px 0 #898A8D;font:400 16px/42px Inter;text-align:center','space');
D(KB,'left:296px;top:212px;width:88px;height:42px;border-radius:5px;background:#0A84FF;box-shadow:0 1px 0 #898A8D;font:500 16px/42px Inter;text-align:center;color:#fff','search');
// ---------- results ----------
const RS=D(SCR,'left:0;top:146px;width:390px;height:615px;background:#fff;overflow:hidden');
D(RS,'left:12px;top:12px;font:700 18px Inter','Results'); D(RS,'left:12px;top:36px;font:400 12.5px Inter;color:#565959','Check each product page for other buying options.');
['Prime','Brand','Price','Customer Reviews'].reduce((x,s)=>{ const w=s.length*7.6+30; D(RS,`left:${x}px;top:62px;height:30px;width:${w}px;border-radius:8px;border:1px solid #D5D9D9;font:500 13px/28px Inter;text-align:center`,s==='Prime'?primeBadge(13):s); return x+w+8; },12);
const PRODS=[{im:'c',t:'Amazon Echo Dot (5th Gen) | Smart speaker with Alexa | Charcoal',r:4.7,n:'214,563',p:['22','99'],l:'$49.99',ch:1},{im:'wc',t:'Amazon Echo Dot (5th Gen) with clock | Smart speaker | Glacier White',r:4.7,n:'98,410',p:['32','99'],l:'$59.99'},{im:'b',t:'Amazon Echo Dot (5th Gen) | Smart speaker with Alexa | Deep Sea Blue',r:4.7,n:'214,563',p:['22','99'],l:'$49.99'}];
const RROW=PRODS.map((p,i)=>{ const r=D(RS,`left:0;top:${104+i*236}px;width:390px;height:236px;border-top:1px solid #EAEDED`);
  const box=D(r,'left:12px;top:14px;width:150px;height:206px;border-radius:8px;background:#F7F7F7'); const im=el('img','a',box); css(im,{left:'5px',top:'28px',width:'140px',height:'140px'}); r._im=im;
  const c=D(r,'left:174px;top:14px;width:206px;height:210px');
  if(p.ch) D(c,'left:0;top:0;height:20px;padding:0 7px;background:#232F3E;font:600 11.5px/20px Inter;color:#fff;border-radius:2px',`Amazon's <span style="color:#F08804">Choice</span>`);
  D(c,`left:0;top:${p.ch?26:2}px;width:206px;height:${p.ch?38:57}px;overflow:hidden;font:400 14.5px/19px Inter;color:#0F1111`,p.t);
  D(c,'left:0;top:68px;font:400 13px Inter;color:#0F1111;white-space:nowrap',`${p.r} ${stars(13,p.r)} <span style="color:${TEAL}">(${p.n})</span>`);
  D(c,'left:0;top:88px;font:400 12px Inter;color:#565959','10K+ bought in past month');
  D(c,'left:0;top:106px;font:400 13px Inter;color:#0F1111;white-space:nowrap',`<span style="position:relative;top:-9px;font-size:12px">$</span><span style="font-size:27px;font-weight:500">${p.p[0]}</span><span style="position:relative;top:-9px;font-size:12px">${p.p[1]}</span> <span style="color:#565959;font-size:12px">List: <s>${p.l}</s></span>`);
  D(c,'left:0;top:146px',primeBadge(15)); D(c,'left:0;top:166px;font:400 12.5px Inter;color:#0F1111','FREE delivery <b>Today</b>');
  D(c,'left:0;top:186px;height:26px;padding:0 14px;border-radius:13px;background:#FFD814;font:500 12.5px/26px Inter','Add to cart');
  return r; });
// ---------- product page ----------
const PD=D(SCR,'left:0;top:146px;width:390px;height:615px;background:#fff;overflow:hidden');
const PDc=D(PD,'left:0;top:0;width:390px;height:960px');
D(PDc,`left:12px;top:10px;font:400 13px Inter;color:${TEAL}`,'Visit the Amazon Store'); D(PDc,'left:236px;top:8px;font:400 13px Inter;white-space:nowrap',`4.7 ${stars(13,4.7)} <span style="color:${TEAL}">214,563</span>`);
const PDt=D(PDc,'left:12px;top:34px;width:366px;font:400 15px/20px Inter;color:#0F1111','Amazon Echo Dot (5th Gen) | Smart speaker with Alexa | <span>Charcoal</span>');
const PDtc=PDt.querySelector('span');
const PDimgW=D(PDc,'left:0;top:84px;width:390px;height:340px;background:#fff');
D(PDimgW,'left:338px;top:10px;width:40px;height:40px;border-radius:20px;background:#F0F2F2',`<div class="a" style="left:8px;top:8px">${ic('share',24,INK)}</div>`); D(PDimgW,'left:338px;top:58px;width:40px;height:40px;border-radius:20px;background:#F0F2F2',`<div class="a" style="left:8px;top:9px">${ic('heart',23,INK)}</div>`);
const PDa=el('img','a',PDimgW), PDb=el('img','a',PDimgW); [PDa,PDb].forEach(i=>css(i,{left:'45px',top:'20px',width:'300px',height:'300px'}));
const DOTS=[...Array(6)].map((_,i)=>D(PDc,`left:${158+i*13}px;top:430px;width:8px;height:8px;border-radius:4px;background:#D5D9D9`));
const PDcol=D(PDc,'left:12px;top:450px;font:400 14px Inter;color:#0F1111','Color: <b>Charcoal</b>');
const SWT=['c','w','b'].map((k,i)=>{ const s=D(PDc,`left:${12+i*86}px;top:476px;width:76px;height:76px;border-radius:8px;border:1px solid #D5D9D9;background:#F7F7F7;overflow:hidden`); const im=el('img','a',s); css(im,{left:'3px',top:'3px',width:'68px',height:'68px'}); s._im=im; s._k=k; return s; });
const SWsel=D(PDc,'left:10px;top:474px;width:80px;height:80px;border-radius:10px;border:2.5px solid '+TEAL);
D(PDc,'left:12px;top:570px;font:300 28px Inter;color:#CC0C39;white-space:nowrap',`-54% <span style="color:#0F1111;font-weight:400"><span style="position:relative;top:-11px;font-size:14px">$</span>22<span style="position:relative;top:-11px;font-size:14px">99</span></span>`);
D(PDc,'left:12px;top:612px;font:400 13px Inter;color:#565959','List Price: <s>$49.99</s>'); D(PDc,'left:12px;top:636px',primeBadge(17));
D(PDc,'left:12px;top:662px;width:366px;font:400 14px/20px Inter;color:#0F1111','FREE delivery <b>Today 2 PM - 6 PM</b>. Order within <span style="color:#067D62">2 hrs 14 mins</span>');
D(PDc,'left:12px;top:710px;font:500 18px Inter;color:#007600','In Stock');
D(PDc,'left:12px;top:744px;width:366px;height:48px;border-radius:24px;background:#FFD814;font:500 16px/48px Inter;text-align:center','Add to Cart');
const BUY=D(PDc,'left:12px;top:802px;width:366px;height:48px;border-radius:24px;background:#FFA41C;overflow:hidden');
const BUYt=D(BUY,'left:0;top:0;width:100%;font:500 16px/48px Inter;text-align:center;color:#0F1111','Buy Now');
const BUYsp=D(BUY,'left:50%;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;border:3px solid rgba(15,17,17,.18);border-top-color:#0F1111');
const BUYck=D(BUY,'left:50%;top:50%;margin:-14px 0 0 -14px',ic('check',28,'#fff'));
D(PDc,'left:12px;top:864px;font:400 12.5px/19px Inter;color:#565959','Ships from <span style="color:#0F1111">Amazon.com</span><br>Sold by <span style="color:#0F1111">Amazon.com</span><br>Returns <span style="color:'+TEAL+'">FREE 30-day refund/replacement</span>');
// floating shared image for results -> product morph
const IMGF=el('img','a',SCR); css(IMGF,{left:0,top:0,width:'300px',height:'300px',transformOrigin:'0 0'});
// ---------- order sheet ----------
const DIM=D(SCR,'left:0;top:0;width:390px;height:844px;background:#000');
const OS=D(SCR,'left:0;top:470px;width:390px;height:400px;background:#fff;border-radius:22px 22px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.15)');
D(OS,'left:175px;top:8px;width:40px;height:5px;border-radius:3px;background:#D5D9D9');
const OSck=D(OS,'left:24px;top:30px;width:52px;height:52px',`<svg width="52" height="52" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="${GREEN}"/><path id="osck" d="M15 27l8 8 15-17" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="0 2"/></svg>`);
const osck=OSck.querySelector('#osck');
const OSt=D(OS,'left:90px;top:32px;font:700 21px Inter;color:#0F1111','Order placed, thanks!'); const OSs=D(OS,'left:90px;top:62px;font:400 13.5px Inter;color:#565959','Confirmation will be sent to your email.');
const OSa=D(OS,'left:24px;top:110px;width:342px;height:84px;border-radius:14px;background:#F3F7F6');
D(OSa,'left:16px;top:14px;font:700 17px Inter;color:'+GREEN,'Arriving today'); D(OSa,'left:16px;top:42px;font:400 14px Inter;color:#0F1111','by 6 PM · Prime delivery to Alex');
const OSimg=el('img','a',OSa); css(OSimg,{left:'262px',top:'6px',width:'72px',height:'72px'});
const OSb=D(OS,'left:24px;top:212px;width:342px;height:22px;font:400 13.5px Inter;color:#565959','Echo Dot (5th Gen) · Deep Sea Blue · Qty 1');
const TRK=D(OS,'left:24px;top:250px;width:342px;height:50px;border-radius:25px;background:#FFD814;font:600 16px/50px Inter;text-align:center;color:#0F1111','Track package');
// ---------- status bar + island (always on top of the app) ----------
const CHR=D(SCR,'left:0;top:0;width:390px;height:844px;pointer-events:none');
CHR.innerHTML=statusBar('#0F1111'); D(CHR,'left:132px;top:11px;width:126px;height:37px;border-radius:19px;background:#000'); const HIND=D(CHR,'left:128px;top:830px;width:134px;height:5px;border-radius:3px;background:#0F1111');
const SMSPL=D(SPL,'left:50%;top:50%;width:0;height:0');

// ================= MAP layer (3D canvas, clipped: phone screen -> full frame) =================
const MW=el('div','a',ST.root); css(MW,{left:0,top:0,width:VW+'px',height:VH+'px'}); ST.root.insertBefore(MW,ST.ovl);
let MAP=null;
const PINS=D(MW,'left:0;top:0;width:0;height:0');
const HOMEP=D(PINS,'left:0;top:0;width:0;height:0');
const HPpulse=D(HOMEP,'left:-60px;top:-22px;width:120px;height:44px;border-radius:50%;border:3px solid #2F7CF6');
const HPb=D(HOMEP,'left:-30px;top:-84px;width:60px;height:84px;transform-origin:30px 84px',`<svg width="60" height="84" viewBox="0 0 60 84" style="display:block;filter:drop-shadow(0 6px 10px rgba(0,40,120,.35))"><defs><linearGradient id="hpg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C9BFF"/><stop offset="1" stop-color="#1A63E6"/></linearGradient></defs><path d="M30 82c-4-10-26-26-26-48a26 26 0 0 1 52 0c0 22-22 38-26 48z" fill="#fff"/><path d="M30 75c-4-9-22-23-22-41a22 22 0 0 1 44 0c0 18-18 32-22 41z" fill="url(#hpg)"/><g transform="translate(15 18) scale(1.25)">${ic('house',24,'#fff').replace(/<\/?svg[^>]*>/g,'')}</g></svg>`);
const HPl=D(HOMEP,'left:-60px;top:4px;width:120px;text-align:center;font:700 19px Inter;color:#1A63E6;-webkit-text-stroke:0;text-shadow:0 0 4px #fff,0 0 4px #fff,0 0 4px #fff','Home');
const DEPO=D(PINS,'left:0;top:0;width:0;height:0');
const DPb=D(DEPO,'left:-26px;top:-62px;width:52px;height:62px',`<svg width="52" height="62" viewBox="0 0 52 62" style="display:block;filter:drop-shadow(0 4px 8px rgba(0,0,0,.3))"><path d="M26 60c-3-8-22-20-22-36a22 22 0 0 1 44 0c0 16-19 28-22 36z" fill="#fff"/><path d="M26 54c-3-7-18-17-18-30a18 18 0 0 1 36 0c0 13-15 23-18 30z" fill="#232F3E"/></svg>`);
const DPs=D(DEPO,'left:-18px;top:-48px;width:36px;height:14px',`<svg width="36" height="14" viewBox="80 108 330 80" style="display:block"><path d="${A.smile}" fill="${OR}"/><path d="${A.arrow}" fill="${OR}"/></svg>`);
const DPl=D(DEPO,'left:-110px;top:2px;width:220px;text-align:center;font:650 15px Inter;color:#232F3E;text-shadow:0 0 4px #fff,0 0 4px #fff,0 0 4px #fff','Amazon Delivery Station');
const VB=D(PINS,'left:0;top:0;width:0;height:0');
const VBav=D(VB,'left:-44px;top:-112px;width:88px;height:88px;border-radius:50%;background:#fff;padding:5px;box-shadow:0 10px 24px rgba(0,30,80,.3)');
const VBin=D(VBav,'left:5px;top:5px;width:78px;height:78px;border-radius:50%;overflow:hidden');
D(VB,'left:-11px;top:-28px;width:22px;height:14px',`<svg width="22" height="14" viewBox="0 0 22 14"><path d="M0 0h22L11 13z" fill="#fff"/></svg>`);
const VBeta=D(VB,'left:38px;top:-104px;height:38px;padding:0 14px 0 12px;border-radius:19px;background:rgba(18,22,28,.88);color:#fff;font:700 17px/38px Inter;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.25)');
// sidebar (Apple-Maps-style floating glass panel)
const SBX=40, SBY=40, SBWd=470, SBH=1000;
const SB=D(MW,`left:${SBX}px;top:${SBY}px;width:${SBWd}px;height:${SBH}px;border-radius:30px;background:rgba(255,255,255,.8);backdrop-filter:blur(26px) saturate(1.7);-webkit-backdrop-filter:blur(26px) saturate(1.7);box-shadow:0 30px 60px rgba(20,30,50,.18),0 0 0 1px rgba(255,255,255,.6) inset;overflow:hidden;font-family:Inter`);
const SBit=[];
const sbi=(st,html)=>{ const e=D(SB,st,html); SBit.push(e); return e; };
sbi('left:28px;top:30px;width:120px;height:37px',`<svg width="120" height="37" viewBox="0 0 603 182"><g fill="#0F1111"><path d="${A.zmon}"/><path d="${A.a}"/><path d="${A.a}" transform="translate(${A.a2dx} 0)"/></g><path d="${A.smile}" fill="${OR}"/><path d="${A.arrow}" fill="${OR}"/></svg>`);
const SBtagW=sbi('left:292px;top:36px;width:150px;height:28px;border-radius:14px;background:#E9F4F1');
const SBlive=D(SBtagW,'left:12px;top:10px;width:8px;height:8px;border-radius:4px;background:'+GREEN), SBlr=D(SBtagW,'left:8px;top:6px;width:16px;height:16px;border-radius:8px;border:2px solid '+GREEN);
const SBtag=D(SBtagW,'left:28px;top:0;font:600 13px/28px Inter;color:'+GREEN+';white-space:nowrap','Out for delivery');
const SBtitle=sbi('left:28px;top:88px;width:420px;height:52px'); const SBt1=D(SBtitle,'left:0;top:0;font:750 42px/1 Inter;letter-spacing:-.025em;color:#0F1111;white-space:nowrap','Arriving today');
const SBt2=D(SBtitle,'left:0;top:0;font:750 42px/1 Inter;letter-spacing:-.025em;color:'+GREEN+';white-space:nowrap',`<span style="display:inline-block;vertical-align:-4px;margin-right:10px;width:40px;height:40px;border-radius:20px;background:${GREEN}">${ic('check',40,'#fff')}</span>Delivered`);
const SBsub=sbi('left:28px;top:142px;font:400 18px Inter;color:#565959','Expected by 3:42 PM');
const ETA=sbi('left:28px;top:186px;width:414px;height:116px;border-radius:20px;background:rgba(240,243,243,.9)');
D(ETA,'left:22px;top:18px;font:600 13px Inter;letter-spacing:.06em;color:#565959','ARRIVING IN');
const ETAn=D(ETA,'left:22px;top:38px;height:64px;width:120px;overflow:hidden'); const ETAa=D(ETAn,'left:0;top:0;font:750 60px/64px Inter;letter-spacing:-.03em;color:#0F1111'), ETAb=D(ETAn,'left:0;top:64px;font:750 60px/64px Inter;letter-spacing:-.03em;color:#0F1111');
const ETAu=D(ETA,'left:100px;top:62px;font:600 24px Inter;color:#0F1111','min');
D(ETA,'left:250px;top:24px;width:1px;height:68px;background:#D5D9D9');
const ETAtr=D(ETA,'left:272px;top:26px',ic('truck',30,'#232F3E'));
D(ETA,'left:272px;top:96px;width:120px;height:4px;border-radius:2px;background:#DDE1E1'); const ETAbar=D(ETA,'left:272px;top:96px;width:0;height:4px;border-radius:2px;background:linear-gradient(90deg,#2F8BFA,#5FB0FF)'); const ETAtip=D(ETA,'left:272px;top:93px;width:10px;height:10px;border-radius:5px;background:#fff;box-shadow:0 0 0 2.5px #2F8BFA,0 0 10px rgba(47,139,250,.7)'); const ETAd=D(ETA,'left:272px;top:64px;font:600 17px Inter;color:#0F1111;white-space:nowrap','2.1 mi away');
const TRKR=sbi('left:28px;top:330px;width:414px;height:62px');
D(TRKR,'left:10px;top:10px;width:394px;height:4px;border-radius:2px;background:#DDE1E1'); const TRf=D(TRKR,'left:10px;top:10px;width:0;height:4px;border-radius:2px;background:'+GREEN+';overflow:hidden'); const TRsh=D(TRf,'left:0;top:0;width:60px;height:4px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.85),rgba(255,255,255,0))');
const TRd=['Ordered','Shipped','Out for delivery','Delivered'].map((s,i)=>{ const x=10+i*131.3; const d=D(TRKR,`left:${x-9}px;top:3px;width:18px;height:18px;border-radius:9px;background:#DDE1E1;border:3px solid #fff;box-sizing:border-box`); D(TRKR,`left:${i===0?0:i===3?x-90:x-60}px;top:30px;width:${i===0||i===3?100:120}px;text-align:${i===0?'left':i===3?'right':'center'};font:500 13px Inter;color:#565959`,s); return d; });
const DRV=sbi('left:28px;top:412px;width:414px;height:132px;border-radius:20px;background:rgba(240,243,243,.9)');
const DRVav=D(DRV,'left:18px;top:24px;width:84px;height:84px;border-radius:42px;overflow:hidden;box-shadow:0 0 0 3px #fff');
const DRVlr=D(DRV,'left:80px;top:86px;width:22px;height:22px;border-radius:11px;border:2px solid '+GREEN), DRVl=D(DRV,'left:84px;top:90px;width:14px;height:14px;border-radius:7px;background:'+GREEN+';box-shadow:0 0 0 3px #fff');
D(DRV,'left:120px;top:28px;font:700 21px Inter;color:#0F1111','Marcus'); D(DRV,'left:120px;top:58px;font:400 14px Inter;color:#565959','Your delivery driver');
D(DRV,'left:120px;top:82px;font:500 13.5px Inter;color:#0F1111;white-space:nowrap',`${ic('star',14,'#DE7921').replace('display:block','display:inline-block;vertical-align:-2px')} 4.9 · 2,341 deliveries`);
D(DRV,'left:300px;top:44px;width:44px;height:44px;border-radius:22px;background:#fff',`<div class="a" style="left:11px;top:11px">${ic('msg',22,TEAL)}</div>`); D(DRV,'left:354px;top:44px;width:44px;height:44px;border-radius:22px;background:#fff',`<div class="a" style="left:11px;top:11px">${ic('phone',22,TEAL)}</div>`);
const STP=sbi('left:28px;top:566px;width:414px;height:80px');
const STPn=D(STP,'left:0;top:0;height:40px;width:40px;overflow:hidden'); const STPa=D(STPn,'left:0;top:0;width:40px;font:750 34px/40px Inter;color:#0F1111'), STPb=D(STPn,'left:0;top:40px;width:40px;font:750 34px/40px Inter;color:#0F1111');
const STPt=D(STP,'left:28px;top:0;font:750 34px/40px Inter;letter-spacing:-.02em;color:#0F1111;white-space:nowrap','stops away');
const STPnext=D(STP,'left:0;top:0;font:750 34px/40px Inter;letter-spacing:-.02em;color:#1A63E6;white-space:nowrap',"You're next");
const STPs=D(STP,'left:0;top:46px;font:400 15px Inter;color:#565959','Marcus is delivering nearby');
const STPd=[0,1,2].map(i=>D(STP,`left:${322+i*30}px;top:8px;width:22px;height:22px;border-radius:11px;background:#E9F0FE`,`<div class="a" style="left:4px;top:4px">${ic('box',14,'#1A63E6')}</div>`));
const ITM=sbi('left:28px;top:664px;width:414px;height:100px;border-radius:20px;background:rgba(240,243,243,.9)');
const ITMimg=el('img','a',ITM); css(ITMimg,{left:'12px',top:'10px',width:'80px',height:'80px'});
D(ITM,'left:104px;top:26px;font:650 16.5px Inter;color:#0F1111','Echo Dot (5th Gen)'); D(ITM,'left:104px;top:52px;font:400 14px Inter;color:#565959','Deep Sea Blue · Qty 1');
const PH=D(SB,'left:28px;top:782px;width:414px;height:196px');
D(PH,'left:0;top:0;font:650 16px Inter;color:#0F1111',`<span style="display:inline-block;vertical-align:-4px;margin-right:6px">${ic('camera',20,'#0F1111')}</span>Photo on delivery`);
D(PH,'left:0;top:30px;width:414px;height:166px;border-radius:18px;background:#E9E6E0');
const PHR=[SBX+28,SBY+782+30,414,166]; // screen rect of the delivery photo
// phone-state map UI (on the phone screen, before the breakout)
const PMU=el('div','a',ST.root); css(PMU,{left:0,top:0,width:SW+'px',height:SH+'px',transformOrigin:'0 0',overflow:'hidden',borderRadius:'52px',fontFamily:'Inter'}); ST.root.insertBefore(PMU,ST.ovl);
PMU.innerHTML=statusBar('#0F1111'); D(PMU,'left:132px;top:11px;width:126px;height:37px;border-radius:19px;background:#000');
D(PMU,'left:16px;top:60px;width:44px;height:44px;border-radius:22px;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.15)',`<div class="a" style="left:10px;top:10px">${ic('back',24,INK)}</div>`);
const PMs=D(PMU,'left:10px;top:560px;width:370px;height:270px;border-radius:26px;background:rgba(255,255,255,.9);backdrop-filter:blur(20px);box-shadow:0 10px 30px rgba(0,0,0,.18)');
D(PMs,'left:20px;top:20px;font:750 26px Inter;color:#0F1111','Arriving today'); D(PMs,'left:20px;top:56px;font:400 15px Inter;color:#565959','Expected by 3:42 PM');
const PMav=D(PMs,'left:20px;top:100px;width:58px;height:58px;border-radius:29px;overflow:hidden');
D(PMs,'left:92px;top:106px;font:700 17px Inter','Marcus is 3 stops away'); D(PMs,'left:92px;top:132px;font:400 14px Inter;color:#565959','Your delivery driver');
D(PMs,'left:20px;top:184px;width:330px;height:5px;border-radius:3px;background:#E3E6E6'); D(PMs,'left:20px;top:184px;width:230px;height:5px;border-radius:3px;background:'+GREEN);
D(PMs,'left:20px;top:206px;width:330px;height:46px;border-radius:23px;background:#F0F2F2;font:600 15px/46px Inter;text-align:center;color:#0F1111','See all updates');

// ================= BOX layer =================
const BW_=el('div','a',ST.root); css(BW_,{left:0,top:0,width:VW+'px',height:VH+'px',background:'radial-gradient(90% 80% at 60% 45%,#FBFAF7 0%,#F1EEE8 70%,#E9E5DE 100%)'}); ST.root.insertBefore(BW_,ST.ovl);
let BOX=null;

// ================= headlines =================
const HL=[];
function headline(eyebrow, lines, x, y, t0, t1, size=104){ const g=D(ST.ovl,'left:0;top:0;width:0;height:0');
  const eb=D(g,`left:${x}px;top:${y-size*1.05-34}px;font:700 22px Inter;letter-spacing:.02em;color:${OR};white-space:nowrap`,eyebrow);
  const k=M.kText(g,lines,{size,color:INK,weight:720,ls:'-0.045em',lh:1.04,font:'IT'}); k.box.style.left=x+'px'; k.box.style.top=(y-size*1.02)+'px';
  HL.push({g,eb,k,t0,t1}); }
headline('Search',[['Find'],['anything.']],1010,560,4.75,6.95);
headline('Prime delivery',[['Get','it'],[['today.',OR]]],1010,560,7.2,9.3);
headline('Buy Now',[['One','tap.'],[['Done.',OR]]],1010,560,9.55,10.48);
headline('Delivered',[['Unbox','the'],[['moment.',OR]]],150,560,21.3,24.6,112);
headline('Echo Dot · Deep Sea Blue',[['From','click'],['to',['doorstep.',OR]]],150,560,26.1,28.3,104);

// ================= end card (2D) =================
const ES=1.25, EX=960, EY=470;
const EG=D(ST.ovl,`left:0;top:0;width:${VW}px;height:${VH}px;transform-origin:960px 520px`);
EG.id='eg'; const ELW=D(EG,`left:${EX}px;top:${EY}px;width:0;height:0`); ELW.id='el'; const ELETS=LET.map((_,k)=>letterEl(ELW,k,ES));
const ESV=el('div','a',EG); css(ESV,{left:0,top:0,width:VW+'px',height:VH+'px'});
ESV.innerHTML=`<svg width="${VW}" height="${VH}" style="display:block;overflow:visible"><defs><filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs>
 <path id="arcg" fill="none" stroke-linecap="round" filter="url(#glw)"/><path id="arcs" stroke-linejoin="round"/>
 <g id="esm" transform="translate(${EX-301.5*ES} ${EY-91*ES}) scale(${ES})"><path d="${A.smile}" fill="${OR}"/><g id="earr"><path d="${A.arrow}" fill="${OR}"/></g></g></svg>`;
const arcg=ESV.querySelector('#arcg'), arcs=ESV.querySelector('#arcs'), esm=ESV.querySelector('#esm'), earr=ESV.querySelector('#earr');
const TAG=M.kText(EG,[['Delivered','with','a',['smile.',OR]]],{size:46,color:INK,weight:650,ls:'-0.03em',font:'IT'});
const CONC=D(EG,'left:0;top:760px;width:1920px;text-align:center;font:500 15px Inter;color:#8A8F8F;letter-spacing:.02em','Concept film · Not affiliated with or endorsed by Amazon');

// ================= cursor =================
const CUR=M.cursor(ST.world,{ink:'#111',accent:OR,scale:1.35});
function setupCursor(){ const w=W;
  CUR.setPath([[4.55,...w(340,560)],[4.85,...w(205,80)],[5.0,...w(205,80)],[5.3,...w(352,300)],[6.0,...w(330,250)],[6.2,...w(180,193)],[6.32,...w(180,193)],[6.9,...w(250,380)],[7.1,...w(90,340)],[7.25,...w(90,340)],
    [7.8,...w(240,560)],[8.0,...w(217,666)],[8.12,...w(217,666)],[8.7,...w(300,700)],[8.85,...w(300,700)],[9.25,...w(300,470)],[9.32,...w(300,470)],[9.43,...w(200,743)],[9.6,...w(200,743)],[10.2,...w(300,690)],[10.5,...w(200,745)],[10.8,...w(225,760)]]);
  CUR.setClicks([T.srch,T.sugC,T.resC,T.sw,T.buy,T.trk]); CUR.setPresses([[T.scroll[0],T.scroll[1]]]); CUR.setLabels([]); CUR.setVisible([[4.5,10.75]]);
}

// ================= cameras =================
function camRaw(t){ return {
  tx:kf(t,[[0,0],[3.5,0],[4.4,-40,io],[7.0,-60,io],[9.2,-20,io],[10.15,0,io]]),
  ty:kf(t,[[0,0],[2.5,8],[3.3,0,io],[4.4,0],[6.2,20,io],[8.4,40,io],[9.6,10,io],[10.15,0,io]]),
  d:kf(t,[[0,-260],[1.25,-40,E.out],[2.3,130,io],[3.1,150,io],[4.4,0,io],[6.0,60,io],[7.6,110,io],[9.2,70,io],[10.15,0,io]]),
  yaw:kf(t,[[0,-12],[1.3,-2,io],[2.3,6,io],[3.2,-4,io],[4.4,5,io],[6.4,-3,io],[8.4,4,io],[10.1,0,io]]),
  pitch:kf(t,[[0,9],[1.3,1,io],[2.3,-4,io],[3.2,3,io],[4.4,-2,io],[6.4,2,io],[8.4,-2,io],[10.1,0,io]]),
  roll:kf(t,[[0,-1.5],[1.6,0,io],[4.4,0],[6,.6,io],[8,-.6,io],[10.1,0,io]]) }; }
let VT=null;
function buildVanTiming(){ const R_=MAP.route, L=R_.L, ds=2, n=Math.ceil(L/ds)+1, v=new Float64Array(n), turn=new Float64Array(n);
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  for(let i=0;i<n;i++){ const s=Math.min(L,i*ds); const d=wrap(R_.at(s+22).ang-R_.at(s-22).ang); turn[i]=d;
    let sp=1-.5*clamp(Math.abs(d)/(Math.PI/2)); sp*=lerp(.05,1,E.sine(clamp(s/110))); sp*=lerp(.16,1,E.sine(clamp((L-s)/105))); v[i]=sp; }
  const vs=new Float64Array(n), ts=new Float64Array(n), K=12; for(let i=0;i<n;i++){ let a=0,w=0; for(let j=-K;j<=K;j++){ const q=Math.min(n-1,Math.max(0,i+j)), g=Math.exp(-.5*(j/(K/2))**2); a+=v[q]*g; w+=g; } vs[i]=Math.max(.035,a/w); }
  for(let i=1;i<n;i++) ts[i]=ts[i-1]+ds/((vs[i]+vs[i-1])/2);
  VT={n,ds,L,ts,vs,turn,T:ts[n-1]}; }
const vanS=t=>{ if(!VT) return 0; if(t<=T.go) return 0; if(t>=T.arrive) return VT.L; const q=(t-T.go)/(T.arrive-T.go)*VT.T; let lo=0,hi=VT.n-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(VT.ts[m]<=q) lo=m; else hi=m; }
  return Math.min(VT.L,(lo+(q-VT.ts[lo])/((VT.ts[hi]-VT.ts[lo])||1))*VT.ds); };
const vanLean=t=>{ if(!VT||t<=T.go||t>=T.arrive) return 0; const i=Math.min(VT.n-1,Math.round(vanS(t)/VT.ds)); return -VT.turn[i]*VT.vs[i]*VT.vs[i]*.09; };
// phone zoom into the screen (10.95 -> 11.95)
const ZE=t=>E.sine(P(t,11.15,12.4)), ZS=t=>Math.exp(Math.log(4.9)*ZE(t)), ZX=t=>lerp(-330,0,E.sine(P(t,11.1,12.35)));
function mapCamRaw(t){
  const v=MAP.route.at(vanS(t)); const ph=io(P(t,11.6,12.6)), fol=io(P(t,11.9,13.2)), arr=io(P(t,18.6,20.4));
  const tx=lerp(lerp(0,-60,ph),v.x,fol), tz=lerp(lerp(52,90,ph),v.z,fol);
  return { tx:lerp(tx,480,arr), tz:lerp(tz,-296,arr),
    dist:t<12.4?3150/ZS(t):kf(t,[[12.4,3150/4.9],[13.6,560,io],[16,500,io],[18.6,470,io],[20.6,380,io]]),
    elev:kf(t,[[11.75,89.9],[12.95,60,io],[14.0,52,io],[16,48,io],[18.6,54,io],[20.6,60,io]]),
    azim:kf(t,[[11.65,90],[13.15,18,io],[14.7,-10,io],[16.6,10,io],[18.6,24,io],[21,48,io]]),
    ox:kf(t,[[11.8,0],[12.85,1,io]]), oy:0 }; }

// ================= helpers =================
const phoneRect=(t)=>{ const z=ZS(t), x=ZX(t); const a=ST.proj(x-SW*SC/2*z,-SH*SC/2*z), b=ST.proj(x+SW*SC/2*z,SH*SC/2*z); return [a.x,a.y,b.x,b.y]; };
const setImg=(im,k)=>{ const u=window.SHOTS[k]; if(im._k!==k){ im.src=u; im._k=k; } };
let SMP=null;
function smileProfile(){ const k=4, x0=80, y0=100, w=330, h=90, c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const g=c.getContext('2d'); g.scale(k,k); g.translate(-x0,-y0); g.fill(new Path2D(A.smile));
  const d=g.getImageData(0,0,c.width,c.height).data; const cols=[]; for(let X=0;X<c.width;X++){ let top=-1,bot=-1; for(let Y=0;Y<c.height;Y++){ if(d[(Y*c.width+X)*4+3]>100){ if(top<0) top=Y; bot=Y; } } if(top>=0) cols.push([x0+X/k,y0+top/k,y0+(bot+1)/k]); }
  const N=48, out=[]; for(let i=0;i<=N;i++){ const c2=cols[Math.round((cols.length-1)*(.004+.992*i/N))]; out.push(c2); } return out; }
let ready0=false;
function setup(){ setupCursor(); SMP=smileProfile();
  setImg(BANimg,'b'); ['b','c','w','wc'].forEach((k,i)=>setImg(KSimg[i],k)); RROW.forEach((r,i)=>setImg(r._im,PRODS[i].im)); SWT.forEach(s=>setImg(s._im,s._k)); setImg(OSimg,'b'); setImg(ITMimg,'b');
  PMav.innerHTML=memoji('pm'); DRVav.innerHTML=memoji('dv'); VBin.innerHTML=memoji('vb');
  TAG.box.style.left=(960-TAG.box.offsetWidth/2)+'px'; TAG.box.style.top='640px';
}

// ================= render =================
function render(t){
  if(!ready0){ setup(); ready0=true; }
  ST.setCamera(sm(camRaw,t)); ST.tickGrain(t);
  BL.forEach((b,i)=>{ const ph=i*1.9; S(b,{x:VW/2+200+Math.sin(t*.23+ph)*620+Math.sin(t*.51+ph*2)*160,y:VH/2+200+Math.cos(t*.19+ph*1.3)*360+Math.sin(t*.37+ph)*120,s:1+.2*Math.sin(t*.31+ph)}); });

  // ---------- hook ----------
  const hookOn=t<3.35; show(LG,hookOn);
  if(hookOn){ LETS.forEach((e,k)=>{ const land=[.24,.4,.58,.78,.92,1.06][k], t0=land-.42, p=pop(t-t0,2.2,.62), o=clamp((t-t0)/.14);
      const dir=[[-1,-1],[0,1],[1,-1],[-1,1],[1,1],[0,-1]][k];
      const ord=[2,1,0,0,1,2][k], sg=k<3?-1:1, f=E.io(P(t,T.fall+ord*.05,T.fall+.42+ord*.05));
      S(e,{x:(1-p)*dir[0]*140+sg*f*(260+ord*90),y:(1-p)*dir[1]*120-f*40,z:(1-p)*(k%2?-700:500)+f*320,rx:(1-p)*dir[1]*70,ry:(1-p)*dir[0]*-80+sg*f*-50,rz:(1-p)*dir[0]*12,s:1-.04*bell(t,land+.06,.12)+.012*Math.sin(t*2.4+k*.9),o:o*(1-E.io(P(t,T.fall+ord*.05+.05,T.fall+ord*.05+.36))),blur:Math.max(0,14*(1-p))+f*12});
      const sx=lerp(-160,760,io(P(t,...T.sheen))); e._grad.setAttribute('gradientTransform',`translate(${f2(sx)} 0)`); }); }
  // smile: dot sweep, arrow pop, then becomes the app icon smile
  { const sw=E.io(P(t,...T.sweep)); smkp.setAttribute('stroke-dasharray',`${sw.toFixed(4)} 2`);
    const [px,py]=QBs(sw); const dIn=pop(t-T.dot,3.2,.5), dOut=1-E.in(P(t,1.08,1.24));
    dot.setAttribute('cx',f2(px)); dot.setAttribute('cy',f2(py)); dot.setAttribute('r',f2(Math.max(.01,lerp(13,7.5,sw)*dIn*dOut)));
    const ap=pop(t-T.arrow,2.6,.5); arr.setAttribute('transform',`translate(372 140) scale(${Math.max(.001,ap).toFixed(3)}) rotate(${f2((1-clamp(ap))*-35)}) translate(-372 -140)`);
    const rp=P(t,.02,.6); show(RIP,rp>0&&rp<1); S(RIP,{x:(88-301.5)*LS,y:(119-91)*LS,s:lerp(.2,1.3,E.out(rp)),o:(1-rp)*.8});
    // positions: logo (hook) -> tile (centre) -> phone splash
    const tl=io(P(t,2.22,3.02)), mv=io(P(t,...T.move)), sp=io(P(t,...T.morph));
    const dx=lerp(-330,-330,0); const devX=lerp(0,-330,mv);
    const sx=lerp((246-301.5)*LS,0,tl)+devX, sy=(lerp((146-91)*LS,22,tl)-38*Math.sin(Math.PI*tl))*(1-sp);
    const ss=lerp(1,.42,tl)*lerp(1,.62,sp)*(1+.035*bell(t,2.85,.22));
    const inkK=io(P(t,...T.ink)); const col=mix('#FF9900','#141414',inkK);
    smp.setAttribute('fill',col); arrp.setAttribute('fill',col); dot.setAttribute('fill',col);
    const so=1-io(P(t,3.97,4.3)); show(SMI,so>0); S(SMI,{x:sx,y:sy,s:ss,o:so,z:30}); }

  // ---------- device: tile -> phone ----------
  const tileIn=pop(t-T.tile,1.75,.74), ph=E.io2(P(t,...T.morph)), mv=io(P(t,...T.move));
  const devOn=t>T.tile-.02&&t<12.45; show(dev,devOn);
  if(devOn){
    const Wd=lerp(300,SW*SC+18,ph)*Math.max(.001,tileIn), Hd=lerp(300,SH*SC+18,ph)*Math.max(.001,tileIn), Rd=lerp(70,62,ph)*Math.max(.001,tileIn);
    const zoomOn=t>11.05;
    S(dev,{x:zoomOn?ZX(t):lerp(0,-330,mv),y:0,s:zoomOn?ZS(t):1,rz:(1-clamp(tileIn))*-6});
    css(body,{left:f2(-Wd/2)+'px',top:f2(-Hd/2)+'px',width:f2(Wd)+'px',height:f2(Hd)+'px',borderRadius:f2(Rd)+'px'});
    const bz=9*ph; css(SPL,{left:f2(bz)+'px',top:f2(bz)+'px',right:f2(bz)+'px',bottom:f2(bz)+'px',borderRadius:f2(Math.max(0,Rd-bz))+'px'});
    KR.style.opacity=(1-io(P(t,3.47,3.87))).toFixed(3);
    const tp=io(P(t,T.tape,T.tape+.32)); css(TAPE,{height:f2(Hd*.27*(1-ph*.9))+'px',clipPath:TAPE.style.clipPath}); TAPE.style.transform=`translateX(${f2((1-tp)*-Wd*1.05)}px)`; TAPE.style.opacity=(1-io(P(t,3.35,3.6))).toFixed(3);
    const frw=10*clamp((ph-.35)/.65);
    css(frame,{left:f2(-Wd/2-frw)+'px',top:f2(-Hd/2-frw)+'px',width:f2(Wd+2*frw)+'px',height:f2(Hd+2*frw)+'px',borderRadius:f2(Rd+frw)+'px'}); frame.style.opacity=clamp((ph-.3)/.4).toFixed(3);
    BTN.forEach(b=>{ const k=clamp((ph-.85)/.15); css(b,{left:f2(b.sd==='l'?-Wd/2-frw-4:Wd/2+frw-1)+'px',top:f2(-Hd/2+b.y0*SC)+'px',height:f2(b.h0*SC)+'px'}); b.style.opacity=k.toFixed(3); });
    css(dshadow,{left:f2(-Wd/2+24)+'px',top:f2(-Hd/2+50)+'px',width:f2(Wd-48)+'px',height:f2(Hd-30)+'px',borderRadius:f2(Rd)+'px'}); dshadow.style.opacity=(clamp(tileIn)*.85*(1-io(P(t,11.15,11.6)))).toFixed(3);
    // app reveal (iris from the centre)
    const rv=P(t,...T.reveal); const ir=lerp(0,560,E.io2(rv)); const m=rv>=1?'none':`radial-gradient(circle at 195px 422px,#000 ${f2(Math.max(0,ir-80))}px,transparent ${f2(ir)}px)`;
    SCR.style.webkitMaskImage=m; SCR.style.maskImage=m; show(SCR,rv>0&&t<11.0);
    SCR.style.transform=`translate(${f2(bz)}px,${f2(bz)}px) scale(${SC})`;
    renderApp(t);
  }

  // ---------- map ----------
  const mapOn=t>T.mapIn[0]&&t<21.05; show(MW,mapOn); show(PMU,t>T.mapIn[0]&&t<11.75);
  if(mapOn){
    const [x0,y0,x1,y1]=phoneRect(t); const full=t>12.41;
    const cx0=x0+(x1-x0)/2, rr=52*(x1-x0)/SW;
    MW.style.clipPath=full?'none':`inset(${f2(y0)}px ${f2(VW-x1)}px ${f2(VH-y1)}px ${f2(x0)}px round ${f2(rr)}px)`;
    MW.style.opacity=io(P(t,...T.mapIn)).toFixed(3);
    const mc=sm(mapCamRaw,t,10.62,21);
    const oxF=1190, ox=lerp(full?VW/2:cx0,oxF,mc.ox), oy=lerp(full?VH/2:(y0+y1)/2,560,mc.ox);
    MAP.scene.fog.near=mc.dist+500; MAP.scene.fog.far=mc.dist*2.2+1800;
    MAP.render({s:vanS(t),t,tx:mc.tx,tz:mc.tz,dist:mc.dist,elev:mc.elev,azim:mc.azim,ox,oy,moving:clamp((t-T.go)/.6)*(1-clamp((t-T.arrive+.5)/.5)),lean:vanLean(t),routeO:1-io(P(t,T.arrive-.1,T.arrive+.5))});
    // pins
    const hp=MAP.project(480,0,-296), dp=MAP.project(-480,0,400), vp=MAP.route.at(vanS(t)), vv=MAP.project(vp.x,22,vp.z);
    const hIn=pop(t-12.2,2.2,.5), hB=bell(t,T.arrive+.08,.18);
    S(HOMEP,{x:hp.x,y:hp.y}); S(HPb,{s:Math.max(.001,hIn)*(1+.18*hB),y:-14*hB}); HPl.style.opacity=clamp((t-12.4)/.2).toFixed(3);
    const pu=((t-12.2)%1.4+1.4)%1.4/1.4; S(HPpulse,{s:lerp(.3,1.4,E.out(pu)),o:(1-pu)*.8*clamp((t-12.2)/.3)});
    const dIn=pop(t-12.3,2.2,.5); S(DEPO,{x:dp.x,y:dp.y,s:Math.max(.001,dIn),o:clamp((t-12.3)/.1)*(1-io(P(t,14.5,15)))});
    const vIn=pop(t-12.5,2.4,.55); S(VB,{x:vv.x,y:vv.y+3*Math.sin(t*3),s:Math.max(.001,vIn)*.95,o:clamp((t-12.5)/.1)*(1-io(P(t,T.arrive+.1,T.arrive+.4)))});
    animMemoji(VBin,t,2); S(VBav,{rz:3.5*Math.sin(t*1.4),y:-2*Math.sin(t*2.1)}); S(VBeta,{x:1.5*Math.sin(t*1.4)});
    const eta=Math.max(1,Math.ceil(12*(1-P(t,T.go,T.arrive-.4)))); VBeta.textContent=t>T.arrive-.4?'Arriving':`${eta} min`;
    // sidebar
    const sIn=k=>pop(t-(T.side+k*.06),2.3,.68);
    SB.style.opacity=clamp((t-T.side)/.15).toFixed(3); S(SB,{x:(1-sIn(0))*-90});
    SBit.forEach((e2,k)=>S(e2,{y:(1-sIn(k+1))*26,o:clamp((t-T.side-k*.06)/.15)}));
    renderSidebar(t);
  }
  show(PMU,t>T.mapIn[0]&&t<11.75);
  if(t>T.mapIn[0]&&t<11.75){ const [x0,y0,x1,y1]=phoneRect(t); const k=(x1-x0)/SW; PMU.style.transform=`translate(${f2(x0)}px,${f2(y0)}px) scale(${k.toFixed(4)})`;
    PMU.style.opacity=(io(P(t,10.64,10.92))*(1-io(P(t,11.38,11.68)))).toFixed(3); PMU.style.borderRadius='52px'; S(PMs,{y:(1-pop(t-10.7,1.7,.82))*300+E.io(P(t,11.28,11.68))*340}); animMemoji(PMav,t,1); }

  // ---------- box ----------
  const boxOn=t>T.photo-.05&&t<30.2; show(BW_,boxOn);
  if(boxOn){
    const e=E.io(P(t,...T.exp)), pin=clamp(pop(t-T.photo,2.0,.8));
    const tcx=PHR[0]+PHR[2]/2, tcy=PHR[1]+PHR[3]/2, ps=lerp(.9,1,pin);
    const sc=lerp(PHR[2]/VW*ps,1,e), cx=lerp(tcx,VW/2,e), cy=lerp(tcy,VH/2,e), tx=cx-VW/2*sc, ty=cy-VH/2*sc;
    const rx0=lerp(tcx-PHR[2]/2*ps,0,e), ry0=lerp(tcy-PHR[3]/2*ps,0,e), rx1=lerp(tcx+PHR[2]/2*ps,VW,e), ry1=lerp(tcy+PHR[3]/2*ps,VH,e);
    const lx0=(rx0-tx)/sc, ly0=(ry0-ty)/sc, lx1=(rx1-tx)/sc, ly1=(ry1-ty)/sc;
    BW_.style.transformOrigin='0 0'; BW_.style.transform=e>=1?'none':`translate(${f2(tx)}px,${f2(ty)}px) scale(${sc.toFixed(5)})`;
    BW_.style.clipPath=e>=1?'none':`inset(${f2(ly0)}px ${f2(VW-lx1)}px ${f2(VH-ly1)}px ${f2(lx0)}px round ${f2(lerp(18,0,e)/sc)}px)`;
    BW_.style.opacity=(clamp((t-T.photo)/.12)*(1-io(P(t,...T.cfade)))).toFixed(3);
    BOX.render(boxState(t));
  }
  // ---------- headlines ----------
  HL.forEach(h=>{ const on=t>h.t0-.05&&t<h.t1+.6; show(h.g,on); if(!on) return; M.kAnim(h.k,t,[h.t0+.08,h.t0+.18,h.t0+.28,h.t0+.38],h.t1,{stag:.025,dy:.45});
    const ei=pop(t-h.t0,2.4,.7), eo=E.in2(P(t,h.t1,h.t1+.3)); S(h.eb,{y:(1-ei)*20-eo*20,o:clamp((t-h.t0)/.15)*(1-eo),blur:(1-clamp(ei))*8+eo*8}); });
  // ---------- end: ring -> smile -> logo ----------
  renderEnd(t);
  CUR.render(t);
}

// ---------- app screens ----------
function renderApp(t){
  // search field
  const typing=t>T.srch&&t<T.res; const n=Math.max(0,Math.min(QUERY.length,Math.floor((t-T.type)/T.KD)+1));
  SFtx.textContent=t<T.type?'':QUERY.slice(0,n); SFph.style.opacity=(t>T.srch+.05)?0:1;
  const cw=SFtx.offsetWidth; SFcar.style.left=f2(47+cw)+'px'; SFcar.style.opacity=(typing&&(Math.floor(t*2.6)%2===0||(t>T.type&&t<T.type+.75)))?1:0;
  SFring.style.opacity=(io(P(t,T.srch,T.srch+.12))*(1-io(P(t,T.sugC,T.sugC+.15)))).toFixed(3);
  show(SFcam,t<T.srch+.05); show(SFx,t>T.srch+.05); S(SF,{s:1-.025*bell(t,T.srch+.02,.1)});
  // home
  const hmO=1-io(P(t,T.srch+.02,T.srch+.22)); show(HM,hmO>0); HM.style.opacity=hmO.toFixed(3);
  S(HMc,{y:-io(P(t,4.45,4.95))*28}); S(BANimg,{rz:Math.sin(t*1.3)*3,y:Math.sin(t*1.7)*4,s:1+.02*Math.sin(t*1.1)});
  // suggestions + keyboard
  const sgO=io(P(t,T.srch+.02,T.srch+.2))*(1-io(P(t,T.res-.02,T.res+.18))); show(SG,sgO>0); SG.style.opacity=sgO.toFixed(3);
  SGR.forEach((r,i)=>{ const p=pop(t-(T.sug+i*.06),2.6,.75); S(r,{y:(1-p)*16,o:clamp((t-T.sug-i*.06)/.12)}); r.style.background=i===1&&t>T.sugC&&t<T.sugC+.3?`rgba(0,113,133,${f2(.12*(1-P(t,T.sugC,T.sugC+.3)))})`:'transparent'; });
  const ku=io2(P(t,...T.kb))*(1-io2(P(t,...T.kbD))); show(KB,ku>0); S(KB,{y:(1-ku)*300});
  Object.entries(KEYS).forEach(([c,k])=>{ let pr=0; for(let i=0;i<QUERY.length;i++) if(QUERY[i]===c) pr=Math.max(pr,bell(t,T.type+i*T.KD+.02,.07)); k.style.background=pr>.01?mix('#FFFFFF','#AEB3BC',pr):(c===' '?'#fff':'#fff'); });
  // results
  const rsO=io(P(t,T.res,T.res+.18))*(1-io(P(t,T.pd[0]+.05,T.pd[0]+.3))); show(RS,rsO>0); RS.style.opacity=rsO.toFixed(3);
  RROW.forEach((r,i)=>{ const p=pop(t-(T.res+.05+i*.08),2.5,.72); S(r,{y:(1-p)*40,o:clamp((t-T.res-.05-i*.08)/.12)}); }); S(RROW[0],{y:(1-pop(t-(T.res+.05),2.5,.72))*40,o:clamp((t-T.res-.05)/.12),s:1-.015*bell(t,T.resC+.02,.1)});
  // shared image morph (result -> product page)
  const mp=E.io2(P(t,...T.pd)); const morphing=t>T.pd[0]&&t<T.pd[1]+.02; show(IMGF,morphing); RROW[0]._im.style.opacity=morphing||t>T.pd[1]?0:1;
  if(morphing){ setImg(IMGF,'c'); const sx=lerp(12+5,45,mp), sy=lerp(146+104+14+28,146+84+20,mp), sz=lerp(140,300,mp); IMGF.style.transform=`translate(${f2(sx)}px,${f2(sy)}px) scale(${(sz/300).toFixed(4)})`; }
  // product page
  const pdO=io(P(t,T.pd[0]+.12,T.pd[0]+.36)); show(PD,pdO>0); PD.style.opacity=pdO.toFixed(3);
  const scr=io(P(t,...T.scroll))*230; S(PDc,{y:-scr});
  const swp=P(t,...T.swap), sq=Math.abs(Math.cos(swp*Math.PI));
  setImg(PDa,'c'); setImg(PDb,'b'); const sw2=E.io(swp), fl=`translateY(${f2(Math.sin(t*1.5)*4)}px) rotate(${f2(Math.sin(t*1.1)*1.5)}deg)`;
  PDa.style.opacity=(t>T.pd[1]?1-sw2:0).toFixed(3); PDb.style.opacity=sw2.toFixed(3);
  PDa.style.transform=`translateX(${f2(-sw2*120)}px) scale(${(1-.25*sw2).toFixed(3)}) ${fl}`; PDa.style.filter=sw2>.01?`blur(${f2(sw2*8)}px)`:'none';
  PDb.style.transform=`translateX(${f2((1-sw2)*120)}px) scale(${(1.15-.15*sw2).toFixed(3)}) ${fl}`; PDb.style.filter=sw2<.99?`blur(${f2((1-sw2)*8)}px)`:'none';
  const blue=t>T.swap[0]+(T.swap[1]-T.swap[0])/2; PDcol.innerHTML=`Color: <b>${blue?'Deep Sea Blue':'Charcoal'}</b>`; PDtc.textContent=blue?'Deep Sea Blue':'Charcoal';
  const swx=lerp(10,10+172,io2(P(t,T.sw+.02,T.sw+.3))); SWsel.style.left=f2(swx)+'px'; S(SWT[2],{s:1-.06*bell(t,T.sw+.03,.1)});
  DOTS.forEach((d,i)=>{ d.style.background=i===(blue?1:0)?'#0F1111':'#D5D9D9'; });
  // buy now
  const bp=bell(t,T.buy+.03,.1); const spn=P(t,...T.spin), okk=io2(P(t,T.ok,T.ok+.25));
  BUYt.style.opacity=(1-io(P(t,T.buy+.03,T.buy+.15))).toFixed(3); BUYsp.style.opacity=(clamp((t-T.buy-.08)/.1)*(1-clamp((t-T.ok)/.08))).toFixed(3); BUYsp.style.transform=`rotate(${f2(t*620)}deg)`;
  const bw=lerp(366,48,okk); css(BUY,{left:f2(12+(366-bw)/2)+'px',width:f2(bw)+'px',background:mix('#FFA41C','#067D62',okk)}); S(BUY,{s:1-.03*bp}); S(BUYck,{s:Math.max(.001,pop(t-T.ok-.1,3,.55)),o:clamp((t-T.ok-.1)/.08)});
  // order sheet
  const os=pop(t-T.sheet,1.9,.78); show(OS,t>T.sheet); show(DIM,t>T.sheet); DIM.style.opacity=(clamp(os)*.32).toFixed(3); S(OS,{y:(1-os)*420});
  osck.setAttribute('stroke-dasharray',`${io(P(t,T.sheet+.22,T.sheet+.5)).toFixed(3)} 2`); S(OSck,{s:Math.max(.001,pop(t-T.sheet-.12,2.8,.5))});
  [OSt,OSs,OSa,OSb,TRK].forEach((e,k)=>{ const p=pop(t-(T.sheet+.18+k*.05),2.6,.75); S(e,{y:(1-p)*18,o:clamp((t-T.sheet-.18-k*.05)/.12)}); });
  S(TRK,{y:(1-pop(t-(T.sheet+.38),2.6,.75))*18,o:clamp((t-T.sheet-.38)/.12),s:1-.04*bell(t,T.trk+.03,.1)});
  HIND.style.opacity=t>T.sheet?0:1;
}
// ---------- sidebar ----------
function roll(a,b,va,vb,p){ a.textContent=va; b.textContent=vb; S(a,{y:-p*a.parentNode.offsetHeight}); S(b,{y:-p*b.parentNode.offsetHeight}); }
function renderSidebar(t){
  const done=io(P(t,T.done,T.done+.3));
  SBt1.style.opacity=(1-done).toFixed(3); S(SBt1,{y:-done*30}); SBt2.style.opacity=done.toFixed(3); S(SBt2,{y:(1-done)*30,s:1+.05*bell(t,T.done+.25,.2)});
  SBsub.textContent=t>T.done?'Left at your front door · 3:41 PM':'Expected by 3:42 PM'; SBtag.textContent=t>T.done?'Delivered':'Out for delivery';
  // ETA rolling number
  const ev=12*(1-P(t,T.go,T.arrive-.4)), up=Math.ceil(ev-1e-6), fr=up-ev, k=(up>1&&fr<.15&&t>T.go)?0:0;
  { const c=Math.max(1,up), nx=c-1, q=ev-Math.floor(ev); const kk=(t>T.go&&c>1&&q<.14)?io(1-q/.14):0; ETAa.textContent=String(c); ETAb.textContent=String(Math.max(0,nx)); S(ETAa,{y:-kk*64}); S(ETAb,{y:-kk*64}); ETAu.style.left=(22+38*ETAa.textContent.length+10)+'px';
    if(t>T.arrive-.4){ ETAa.textContent='0'; S(ETAa,{y:0}); S(ETAb,{y:64}); } }
  { const pr=io(P(t,T.go,T.arrive)); ETAbar.style.width=f2(120*pr)+'px'; S(ETAtip,{x:120*pr-5,s:1+.15*Math.sin(t*5)}); S(ETAtr,{x:2.2*Math.sin(t*2.6),y:-1.2*Math.abs(Math.sin(t*5.2))});
    const lp=(t%1.3)/1.3; S(SBlr,{s:lerp(.6,1.5,E.out(lp)),o:(1-lp)}); S(DRVlr,{s:lerp(.7,1.4,E.out((t*.8)%1)),o:1-(t*.8)%1});
    animMemoji(DRVav,t,3); S(ITMimg,{y:3*Math.sin(t*1.6),rz:4*Math.sin(t*.9)});
    const sh=((t-T.side)*.7)%1; S(TRsh,{x:lerp(-70,394*.9,sh)});
    STPd.forEach((d,i)=>{ const gone=[T.stops[0],T.stops[1],T.stops[2]][2-i]; const q=E.in(P(t,gone,gone+.25)); S(d,{s:Math.max(.001,1-q+.12*bell(t,gone-.05,.12)),o:1-q,y:Math.sin(t*2.2+i)*1.5}); }); }
  ETAd.textContent=t>T.arrive?'At your door':`${(2.1*(1-io(P(t,T.go,T.arrive)))).toFixed(1)} mi away`;
  // tracker
  const tf=lerp(lerp(.667,.94,io(P(t,T.go,T.arrive))),1,io(P(t,T.done,T.done+.5))); TRf.style.width=f2(394*tf*clamp((t-T.side-.2)/.5))+'px';
  TRd.forEach((d,i)=>{ const on=i<2||(i===2)||(i===3&&t>T.done+.4); d.style.background=on?GREEN:'#DDE1E1'; d.style.transform=i===2&&t<T.done?`scale(${(1+.18*Math.sin(t*6)).toFixed(3)})`:(i===3?`scale(${(1+.4*bell(t,T.done+.45,.2)).toFixed(3)})`:'none'); });
  // stops
  const st=t<T.stops[0]?3:t<T.stops[1]?2:t<T.stops[2]?1:0; const prev=st+1;
  const lastChange=[...T.stops].reverse().find(x=>t>=x); const ch=lastChange!==undefined?io(P(t,lastChange,lastChange+.3)):1;
  if(st>0){ STPa.textContent=String(prev); STPb.textContent=String(st); const k=lastChange!==undefined&&st<3?ch:1; S(STPa,{y:-(st<3?k:1)*40}); S(STPb,{y:-(st<3?k:1)*40}); if(st===3){ STPa.textContent='3'; S(STPa,{y:0}); }
    STPt.textContent=(st===1&&ch>.5)?'stop away':'stops away'; }
  const nx=io(P(t,T.stops[2],T.stops[2]+.3)); STPn.style.opacity=STPt.style.opacity=(1-nx).toFixed(3); STPnext.style.opacity=nx.toFixed(3); S(STPnext,{y:(1-nx)*24});
  const dl=io(P(t,T.done,T.done+.3)); STPnext.textContent=t>T.done?'Delivered':"You're next"; STPnext.style.color=t>T.done?GREEN:'#1A63E6';
  STPs.textContent=t>T.done?'Handed to the front door':t>T.stops[2]?'Marcus is heading to you':'Marcus is delivering nearby';
  // photo card
  const pp=pop(t-(T.photo-.15),2.4,.72); show(PH,t>T.photo-.2); S(PH,{y:(1-pp)*40,o:clamp((t-T.photo+.15)/.15)});
}
// ---------- box scene state ----------
function boxState(t){
  const ls=P(t,...T.lift), up=Math.pow(Math.sin(Math.PI*E.io(ls)),1.1);
  const land=t-T.lift[1], sq=land>0?Math.exp(-land*7)*Math.sin(land*22)*.07:0;
  const by=.95*up, ry=-.55+Math.PI*2*E.io(P(t,T.lift[0]+.05,T.lift[1]-.05))+.18*Math.sin(t*.4);
  const bxo=4.6*E.in(P(t,...T.boxOut));
  const flap=(k)=>pop(t-T.flap[k],1.45,.52)*1.0;
  const rp=P(t,...T.rise), ey=lerp(.57+by,1.9,E.io2(rp))+(t>T.rise[1]?.05*Math.sin((t-T.rise[1])*2.2):0);
  // camera: photo -> hero orbit -> into the box -> around the Echo -> front-low
  const ex=E.io(P(t,...T.exp)), fr=E.io2(P(t,...T.front));
  const az=kf(t,[[19.4,38],[20.98,30,io],[22.4,12,io],[24.4,-8,io],[26,8,io],[28.2,34,io]])*(1-fr);
  const el=lerp(kf(t,[[19.4,34],[20.98,17,io],[22.4,21,io],[24.4,36,io],[26,26,io],[28.2,16,io]]),-21,fr);
  const rad=lerp(kf(t,[[19.4,4.4],[20.98,5.6,io],[22.4,5.5,io],[24.4,5.7,io],[26,4.6,io],[28.2,3.8,io]]),lerp(3.0,2.5,io(P(t,29.3,30.1))),fr);
  const mid=io(P(t,24.6,26.2)), tgx=lerp(lerp(-.85*ex,-.7,mid),0,fr), tgy=lerp(kf(t,[[19.4,.5],[20.98,.62],[22.4,.6,io],[24.4,.8,io],[26,1.55,io],[28.2,1.8,io]]),ey-.2,fr);
  const a=az*Math.PI/180, e=el*Math.PI/180;
  const cam={x:tgx+Math.cos(e)*Math.sin(a)*rad,y:tgy+Math.sin(e)*rad,z:Math.cos(e)*Math.cos(a)*rad,tx:tgx,ty:tgy,tz:0,fov:30};
  return { cam, box:{x:bxo,y:by,z:0,ry,rx:.22*Math.sin(Math.PI*ls)*Math.sin(ls*5),rz:.1*Math.sin(Math.PI*2*ls),sy:1-sq},
    flaps:{front:flap(0),back:flap(1),left:flap(2),right:flap(3)}, cut:P(t,...T.cut)*1.25,
    echo:{x:0,y:ey,o:t>23.3?1:0,ry:Math.PI*2*E.io(P(t,T.rise[0],T.rise[1]+.3))+Math.max(0,t-T.rise[1])*.35,rx:.12*Math.sin(Math.PI*rp),shadow:0},
    ring:io(P(t,T.ring,T.ring+.35)), spin:t*2, boxShadow:1-io(P(t,...T.boxOut)) };
}
// ---------- end card ----------
function renderEnd(t){
  const on=t>T.arc-.05; show(EG,on); if(!on) return;
  const N=48, mo=E.io(P(t,...T.emorph));
  let ringPts=null; if(BOX&&t<30.2){ ringPts=[]; for(let i=0;i<=N;i++){ const a=Math.PI+Math.PI*i/N; const w=BOX.echoRingWorld(a); ringPts.push(BOX.project(w.x,w.y,w.z)); } window._ringPts=ringPts; } else ringPts=window._ringPts;
  const tx=v=>EX+(v-301.5)*ES, ty=v=>EY+(v-91)*ES;
  const top=[], bot=[], mid=[];
  for(let i=0;i<=N;i++){ const [sx,st,sb]=SMP[i]; const r=ringPts?ringPts[i]:{x:tx(sx),y:ty((st+sb)/2)};
    const rp=ringPts?ringPts[Math.max(0,i-1)]:r, rn=ringPts?ringPts[Math.min(N,i+1)]:r; let nx=-(rn.y-rp.y), ny=rn.x-rp.x; const nl=Math.hypot(nx,ny)||1; nx/=nl; ny/=nl; if(ny>0){ nx=-nx; ny=-ny; }
    const hw=3.2; top.push([lerp(r.x+nx*hw,tx(sx),mo),lerp(r.y+ny*hw,ty(st),mo)]); bot.push([lerp(r.x-nx*hw,tx(sx),mo),lerp(r.y-ny*hw,ty(sb),mo)]); mid.push([lerp(r.x,tx(sx),mo),lerp(r.y,ty((st+sb)/2),mo)]); }
  const poly='M'+top.map(p=>f2(p[0])+' '+f2(p[1])).join(' L')+' L'+bot.reverse().map(p=>f2(p[0])+' '+f2(p[1])).join(' L')+' Z';
  const d='M'+mid.map(p=>f2(p[0])+' '+f2(p[1])).join(' L');
  const cy=io(P(t,...T.orng)); const col=mix('#3FD6FF',OR,cy);
  const ao=clamp((t-T.arc)/.15)*(1-io(P(t,30.56,30.72)));
  arcs.setAttribute('d',poly); arcs.setAttribute('fill',col); arcs.setAttribute('stroke',col); arcs.setAttribute('stroke-width',f2(lerp(1.5,.6,mo))); arcs.style.opacity=ao.toFixed(3);
  arcg.setAttribute('d',d); arcg.setAttribute('stroke',col); arcg.setAttribute('stroke-width',f2(lerp(14,24,mo))); arcg.style.opacity=(ao*(1-cy*.85)*.9).toFixed(3);
  const so=io(P(t,30.5,30.64)); esm.style.opacity=so.toFixed(3);
  const ap=pop(t-T.arrow2,2.6,.5); earr.setAttribute('transform',`translate(372 140) scale(${Math.max(.001,ap).toFixed(3)}) rotate(${f2((1-clamp(ap))*-35)}) translate(-372 -140)`);
  ELETS.forEach((e,k)=>{ const t0=T.lets+k*.055, p=pop(t-t0,2.4,.6); S(e,{y:(1-p)*-70,s:lerp(.8,1,clamp(p)),o:clamp((t-t0)/.12),blur:Math.max(0,10*(1-p))}); e._grad.setAttribute('gradientTransform',`translate(${f2(lerp(-160,760,io(P(t,32.4,33.3))))} 0)`); });
  M.kAnim(TAG,t,[T.tag,T.tag+.08,T.tag+.16,T.tag+.24],undefined,{stag:.02,dy:.5});
  CONC.style.opacity=io(P(t,T.conc,T.conc+.4)).toFixed(3);
  const push=io(P(t,30.6,34)); EG.style.transform=`scale(${(1+.045*push).toFixed(4)})`;
}

window.render=render; window.DURATION=DUR;
window.ready=document.fonts.ready.then(()=>Promise.all([document.fonts.load('600 20px Inter'),document.fonts.load('720 60px IT')])).then(()=>{
  window.SHOTS=BOX3D.productShots([['c','charcoal'],['w','white'],['wc','white',{clock:true}],['b','blue']]);
  MAP=MAP3D.init(VW,VH); buildVanTiming(); MW.insertBefore(MAP.canvas,MW.firstChild); css(MAP.canvas,{position:'absolute',left:0,top:0});
  BOX=BOX3D.init(VW,VH); BW_.appendChild(BOX.canvas); css(BOX.canvas,{position:'absolute',left:0,top:0});
  setup(); ready0=true;
  return Promise.all([...document.images].map(i=>i.decode().catch(()=>0)));
}).then(()=>new Promise(r=>setTimeout(r,200))).then(()=>{render(0);return true;});
