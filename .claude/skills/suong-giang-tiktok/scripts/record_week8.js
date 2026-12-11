const {chromium}=require('playwright');const fs=require('fs');
const F=process.env.GAME||'file://'+require('path').resolve(__dirname,'../../../../game-fable/index.html');const OUT=process.env.OUT||'tt6';fs.mkdirSync(OUT+'/raw',{recursive:true});
const HIDE=`#top,#quick,#groups,#mini,#sky,#zoomBtns,#panel,#toast,#autoChip,#goal{display:none!important}`;
const only=process.argv[2];
(async()=>{const b=await chromium.launch();
 const rec=async(name,dur,setup,during,hide)=>{if(only&&!name.startsWith(only))return;const ctx=await b.newContext({viewport:{width:720,height:1280},deviceScaleFactor:1,recordVideo:{dir:''+OUT+'/raw',size:{width:720,height:1280}}});
  const p=await ctx.newPage();await p.goto(F);await p.waitForTimeout(500);await p.evaluate(setup);await p.addStyleTag({content:hide||HIDE});
  const t0=Date.now();if(during)await during(p);const left=dur*1000-(Date.now()-t0);if(left>0)await p.waitForTimeout(left);const v=p.video();await ctx.close();fs.renameSync(await v.path(),`${OUT}/${name}.webm`);console.log('ok',name)};
 // base: dọn một bãi trống ở giữa bản đồ phẳng, đuổi thú đi chỗ khác
 const base=`const G=SG.G;G.ai.nextWave=1e9;G.rain=0;G.nextRain=1e9;G.time=60;G.reveal=true;const N=Math.sqrt(G.terr.length);const Z=innerWidth/360;const look=(x,y,z)=>{SG.cam.z=z*Z;SG.cam.x=(x-y)*32;SG.cam.y=(x+y)*16};
   const cx=Math.round(N/2),cy=Math.round(N/2);const clear=(x0,y0,r)=>{for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++){if(x<0||y<0||x>=N||y>=N)continue;const i=y*N+x;G.obj[i]=0;G.terr[i]=0;G.hill[i]=0;G.road[i]=0}};
   const away=(x0,y0,r)=>{for(const u of G.units)if(u.team===2&&Math.hypot(u.x-x0,u.y-y0)<r){u.x=1.5;u.y=1.5;u.hx=1.5;u.hy=1.5}};clear(cx,cy,11);away(cx,cy,16);`;
 const ev=c=>new Function(c);
 const follow=(get,n,k)=>async p=>{for(let i=0;i<n;i++){await p.evaluate(([g,k])=>{const u=(new Function('return '+g))();if(!u)return;SG.cam.x+=((u.x-u.y)*32-SG.cam.x)*k;SG.cam.y+=((u.x+u.y)*16-SG.cam.y)*k},[get,k]);await p.waitForTimeout(100)}};
 const kf=(keys)=>async p=>{const t0=Date.now();while(true){const t=(Date.now()-t0)/1000;if(t>keys[keys.length-1][0])break;await p.evaluate(([keys,t])=>{let a=keys[0],b=keys[keys.length-1];for(let i=0;i<keys.length-1;i++)if(t>=keys[i][0]&&t<=keys[i+1][0]){a=keys[i];b=keys[i+1];break}const f=b[0]===a[0]?1:Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));const e=f*f*(3-2*f);const Z=innerWidth/360;const x=a[1]+(b[1]-a[1])*e,y=a[2]+(b[2]-a[2])*e,z=a[3]+(b[3]-a[3])*e;SG.cam.z=z*Z;SG.cam.x=(x-y)*32;SG.cam.y=(x+y)*16},[keys,t]);await p.waitForTimeout(80)}};

 const mid=(ga,gb,k)=>async p=>{for(let i=0;i<170;i++){await p.evaluate(([ga,gb,k])=>{const a=(new Function('return '+ga))(),b=(new Function('return '+gb))();if(!a||!b)return;const x=(a.x+(b.dead?a.x:b.x))/2,y=(a.y+(b.dead?a.y:b.y))/2;SG.cam.x+=((x-y)*32-SG.cam.x)*k;SG.cam.y+=((x+y)*16-SG.cam.y)*k},[ga,gb,k]);await p.waitForTimeout(90)}};
 const hallp=`const hl=G.blds.find(b=>b.type==='hall'&&b.team===0);const hx=hl.tx+1,hy=hl.ty+1;`;

 const village=`G.teams[0].age=2;G.teams[0].res={food:9e3,wood:9e3,gold:9e3};const N2=Math.sqrt(G.terr.length);const hl=G.blds.find(b=>b.type==='hall'&&b.team===0);const hx=hl.tx+1,hy=hl.ty+1;for(let y=hy-9;y<=hy+9;y++)for(let x=hx-4;x<=hx+13;x++){if(x<0||y<0||x>=N2||y>=N2)continue;const i=y*N2+x;if(G.bld[i])continue;G.obj[i]=0;G.hill[i]=0;G.road[i]=0;if(G.terr[i]===1)G.terr[i]=0}for(const u of G.units)if(u.team===2&&Math.hypot(u.x-hx,u.y-hy)<14){u.x=1.5;u.y=1.5;u.hx=1.5;u.hy=1.5}window.__h=[hx,hy];`;
 const vk=(keys)=>async p=>{const h=await p.evaluate(()=>__h);const K=keys.map(k=>[k[0],h[0]+k[1],h[1]+k[2],k[3]]);await kf(K)(p)};
 const fight=(a,ta,b,tb,k)=>mid(`SG.G.units.find(u=>u.type==='${a}'&&u.team===${ta})`,`SG.G.units.find(u=>u.type==='${b}'&&u.team===${tb})`,k||.1);


 const LAB=`window.__lab=(txt,css)=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:0;right:0;text-align:center;font:800 34px sans-serif;color:#ffe9a8;text-shadow:0 2px 6px #000,0 0 3px #000;background:rgba(0,0,0,.45);padding:8px 0;z-index:98;pointer-events:none;'+css;d.textContent=txt;document.body.appendChild(d);return d};`;
 // s1 so sánh có tường / không tường (hai căn cứ trên một màn hình)
 await rec('s1',17,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;
   const mk=(ox,oy,walls)=>{const hall=SG.build('hall',0,cx+ox-4,cy+oy-1);for(let k=0;k<4;k++)SG.spawn('spear',0,cx+ox-.5,cy+oy-1.2+k*.8);for(let k=0;k<2;k++)SG.spawn('archer',0,cx+ox-2,cy+oy+.2+k*.8);
     if(walls){for(let k=0;k<7;k++)SG.build('wall',0,cx+ox+2,cy+oy-3+k);SG.build('tower',0,cx+ox+1,cy+oy-2);SG.build('tower',0,cx+ox+1,cy+oy+2)}
     return hall};
   const hA=mk(-4,-4,false),hB=mk(3,4,true);
   look(cx+1,cy,0.95);window.__lab('KHÔNG TƯỜNG','top:290px;font-size:40px');window.__lab('CÓ TƯỜNG + CHÒI CANH','top:800px;font-size:40px');
   const ea=[],eb=[];for(let k=0;k<10;k++){ea.push(SG.spawn('spear',1,cx-4+4.5+(k%5)*.7,cy-4-1.5+((k/5)|0)*1.1));eb.push(SG.spawn('spear',1,cx+3+4.5+(k%5)*.7,cy+4-1.5+((k/5)|0)*1.1))}
   setTimeout(()=>{ea.forEach(u=>u.order={type:'attack',id:hA,user:1});eb.forEach(u=>u.order={type:'attack',id:hB,user:1})},2200)`));
 // s2 sống sót 15 giây (đồng hồ đếm ngược)
 await rec('s2',19,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;const hall=SG.build('hall',0,cx-3,cy-1);SG.build('tower',0,cx+1,cy-2);SG.build('tower',0,cx+1,cy+2);
   for(let k=0;k<4;k++)SG.spawn('spear',0,cx+.2,cy-1.2+k*.8);for(let k=0;k<3;k++)SG.spawn('archer',0,cx-1,cy-1+k*.9);const df=G.units.filter(u=>u.team===0&&['spear','archer'].includes(u.type));look(cx+1,cy,1.4);
   const tm=window.__lab('00:15','top:330px;font-size:64px');const t0=performance.now()+2300;let done=false;
   const tick=()=>{const s=(performance.now()-t0)/1000;const left=Math.max(0,15-s);if(s>=0&&!done)tm.textContent='00:'+String(Math.ceil(left)).padStart(2,'0');
    if(s>=15&&!done){done=true;const alive=G.units.filter(u=>u.team===0&&['spear','archer'].includes(u.type)&&!u.dead).length;tm.textContent=alive>0&&!G.blds.find(b=>b.id===hall).dead?'SỐNG SÓT ✔':'THẤT THỦ ✘';tm.style.color=alive>0?'#8aff9a':'#ff8a7a'}requestAnimationFrame(tick)};tick();
   setTimeout(()=>{for(let k=0;k<14;k++)SG.spawn('wolf',1,cx+7+(k%5)*.7,cy-2.4+((k/5)|0)*1.2);G.units.filter(u=>u.type==='wolf'&&u.team===1).forEach((w,k)=>{w.order={type:'attack',id:df[k%df.length].id,user:1}})},2300)`));
 // s3 mười phút tự chơi (bảng số liệu chạy)
 await rec('s3',16,ev(`SG.start(1,0,0,1);${base.replace('clear(cx,cy,11);','').replace('away(cx,cy,16);','')}${LAB}const hl=G.blds.find(b=>b.type==='hall'&&b.team===0);const hx=hl.tx+1,hy=hl.ty+1;window.__h=[hx,hy];G.ai.nextWave=G.time+400;__setAuto(true);
   window.__st=window.__lab('','top:300px;font-size:40px;line-height:1.3;white-space:pre');SG.cam.z=1.3*(innerWidth/360)`),
   async p=>{const h=await p.evaluate(()=>__h);for(let i=0;i<70;i++){await p.evaluate(([i,hx,hy])=>{SG.ff(8);const G=SG.G;const v=G.units.filter(u=>u.team===0&&u.type==='vil'&&!u.dead).length,m=G.units.filter(u=>u.team===0&&u.type!=='vil'&&!u.dead&&!u.wild).length,b=G.blds.filter(x=>x.team===0&&!x.dead).length;const mins=Math.floor((i+1)*8/60);__st.textContent='Phút '+mins+'\nDân làng: '+v+'\nQuân: '+m+'  ·  Công trình: '+b;const z=Math.max(.8,1.3-(i/70)*.5)*(innerWidth/360);SG.cam.z+=(z-SG.cam.z)*.2;SG.cam.x=((hx+4)-(hy-1))*32;SG.cam.y=((hx+4)+(hy-1))*16},[i,h[0],h[1]]);await p.waitForTimeout(190)}});
 // s4 đêm sói kéo đến, bình minh
 await rec('s4',19,ev(`SG.start(1,5,0,1);${base}G.time=228;G.teams[0].age=3;const hall=SG.build('hall',0,cx-2,cy-1);SG.build('tower',0,cx+2,cy-2);SG.build('tower',0,cx+2,cy+2);
   for(let k=0;k<4;k++)SG.spawn('spear',0,cx+1,cy-1.2+k*.8);for(let k=0;k<2;k++)SG.spawn('archer',0,cx,cy+.2+k*.9);const df=G.units.filter(u=>u.team===0&&['spear','archer'].includes(u.type));look(cx+1.5,cy,1.35);
   setTimeout(()=>{for(let k=0;k<12;k++)SG.spawn('wolf',1,cx+7+(k%4)*.8,cy-2.2+((k/4)|0)*1.2);G.units.filter(u=>u.type==='wolf'&&u.team===1).forEach((w,k)=>{w.order={type:'attack',id:df[k%df.length].id,user:1}})},1800);
   setTimeout(()=>{G.time=289},9500)`));
 // s5 giải đấu thú dữ
 await rec('s5',30,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;look(cx,cy,1.7);const lb=window.__lab('VÒNG 1: HỔ vs GẤU','top:330px;font-size:40px');
   SG.spawn('tiger',0,cx-2,cy);SG.spawn('bear',1,cx+2,cy);const a=G.units.find(u=>u.type==='tiger'&&u.team===0),b=G.units.find(u=>u.type==='bear'&&u.team===1);let stage=1,champ=null;
   setTimeout(()=>{a.order={type:'attack',id:b.id,user:1};b.order={type:'attack',id:a.id,user:1}},2200);
   const nm={tiger:'HỔ',bear:'GẤU',ele:'VOI'};
   const iv=setInterval(()=>{const p1=stage===1?a:window.__w,p2=stage===1?b:window.__e;if(p1&&p2){const alive=u=>!(u.dead||u.hp<=0);const q1=alive(p1)?p1:p2,q2=alive(p2)?p2:p1;const mx=(q1.x+q2.x)/2,my=(q1.y+q2.y)/2;SG.cam.x+=((mx-my)*32-SG.cam.x)*.15;SG.cam.y+=((mx+my)*16-SG.cam.y)*.15}
    if(stage===1&&(a.dead||b.dead||a.hp<=0||b.hp<=0)){const w=(a.hp>0&&!a.dead)?a:b;stage=2;SG.speed=2;lb.textContent='CHUNG KẾT: '+nm[w.type]+' vs VOI';SG.spawn('ele',w.team===0?1:0,w.x+(w.team===0?3:-3),w.y);const e=G.units.filter(u=>u.type==='ele').pop();window.__w=w;window.__e=e;setTimeout(()=>{e.order={type:'attack',id:w.id,user:1};w.order={type:'attack',id:e.id,user:1}},900)}
    else if(stage===2&&(window.__w.dead||window.__w.hp<=0||window.__e.dead||window.__e.hp<=0)){stage=3;const win=(window.__w.hp>0&&!window.__w.dead)?window.__w:window.__e;lb.textContent='VÔ ĐỊCH: '+nm[win.type];lb.style.color='#8aff9a';clearInterval(iv)}},150)`));
 await b.close()})();
