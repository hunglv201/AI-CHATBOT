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



 const LAB=`window.__lab=(txt,css)=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:0;right:0;text-align:center;font:800 34px sans-serif;color:#ffe9a8;text-shadow:0 2px 6px #000,0 0 3px #000;background:rgba(0,0,0,.45);padding:8px 0;z-index:98;pointer-events:none;'+css;d.textContent=txt;document.body.appendChild(d);return d};
   window.__alive=(ids)=>ids.filter(id=>{const u=SG.G.ents.get(id);return u&&!u.dead&&u.hp>0}).length;`;
 // t1 bao nhiêu lính giáo hạ một con voi (3 vòng)
 await rec('t1',40,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;SG.speed=2;look(cx,cy,1.5);const lb=window.__lab('','top:310px;font-size:36px');
   const rounds=[4,8,12];let r=-1,st=0,E=null,Ss=[],t0=0;
   const start=()=>{r++;if(r>=rounds.length){lb.textContent='Xong!';return}const n=rounds[r],oy=cy+r*0;SG.spawn('ele',0,cx-3,oy);for(let k=0;k<n;k++)SG.spawn('spear',1,cx+2.5+(k%4)*.7,oy-1.4+((k/4)|0)*1);
     E=G.units.filter(u=>u.type==='ele'&&u.team===0&&!u.dead).pop();Ss=G.units.filter(u=>u.type==='spear'&&u.team===1&&!u.dead).map(u=>u.id);lb.textContent='VÒNG '+(r+1)+': 1 VOI vs '+n+' LÍNH GIÁO';lb.style.color='#ffe9a8';st=1;t0=performance.now();
     setTimeout(()=>{if(!E)return;E.order={type:'attack',id:Ss[0],user:1};Ss.forEach(id=>{const u=G.ents.get(id);if(u)u.order={type:'attack',id:E.id,user:1}})},1200)};
   setTimeout(start,1800);
   setInterval(()=>{if(st===1){const eleDead=E.dead||E.hp<=0;const left=window.__alive(Ss);if(E){SG.cam.x+=((E.x-E.y)*32-SG.cam.x)*.1;SG.cam.y+=((E.x+E.y)*16-SG.cam.y)*.1}
     if(eleDead||left===0||performance.now()-t0>16000){st=2;const n=rounds[r];lb.textContent=eleDead?'LÍNH GIÁO THẮNG ('+left+'/'+n+' còn sống)':(left===0?'VOI THẮNG':'HÒA: voi vẫn đứng, còn '+left+' lính');lb.style.color=eleDead?'#ff9a8a':'#8aff9a';setTimeout(()=>{G.units.filter(u=>u.team===0&&u.type==='ele'||u.team===1&&u.type==='spear').forEach(u=>{u.hp=0;u.dead=true;u.x=1;u.y=1});start()},2600)}}},150)`));
 // t2 thầy lang: A/B xếp chồng
 await rec('t2',20,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;look(cx,cy,1.0);
   const mk=(bx,by,heal)=>{const mine=[],en=[];for(let k=0;k<6;k++){SG.spawn('spear',0,bx-2+(k%3)*.5,by+1.6+((k/3)|0)*.6);SG.spawn('spear',1,bx+1.6+(k%3)*.5,by-1.8+((k/3)|0)*.6)}if(heal){SG.spawn('healer',0,bx-3,by+2.2);SG.spawn('healer',0,bx-3.4,by+2.8)}};
   mk(cx-3,cy-4,false);const idsA=G.units.filter(u=>u.team===0).map(u=>u.id);mk(cx+3,cy+4,true);const idsB=G.units.filter(u=>u.team===0&&!idsA.includes(u.id)).map(u=>u.id);
   window.__lab('KHÔNG CÓ THẦY LANG','top:300px;font-size:34px');window.__lab('CÓ 2 THẦY LANG','top:820px;font-size:34px');const res=window.__lab('','top:560px;font-size:36px;color:#8aff9a');
   const enA=G.units.filter(u=>u.team===1).slice(0,6).map(u=>u.id),enB=G.units.filter(u=>u.team===1).slice(6).map(u=>u.id);
   setTimeout(()=>{const mA=idsA.filter(id=>G.ents.get(id).type==='spear'),mB=idsB.filter(id=>G.ents.get(id).type==='spear');mA.forEach((id,k)=>{G.ents.get(id).order={type:'attack',id:enA[k],user:1};G.ents.get(enA[k]).order={type:'attack',id,user:1}});mB.forEach((id,k)=>{G.ents.get(id).order={type:'attack',id:enB[k],user:1};G.ents.get(enB[k]).order={type:'attack',id,user:1}})},2200);
   setTimeout(()=>{const a=window.__alive(idsA.filter(id=>G.ents.get(id).type==='spear')),b=window.__alive(idsB.filter(id=>G.ents.get(id).type==='spear'));res.textContent='CÒN SỐNG: '+a+'/6  vs  '+b+'/6'},15500)`));
 // t3 cung thủ trên đồi vs dưới đất
 await rec('t3',20,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;look(cx,cy,1.0);
   const mk=(bx,by,hill)=>{if(hill)for(let y=by+0;y<=by+3;y++)for(let x=bx-4;x<=bx-1;x++)G.hill[y*N+x]=1;for(let k=0;k<5;k++){SG.spawn('archer',0,bx-3+(k%2)*.6,by+1.2+((k/2)|0)*.6);SG.spawn('spear',1,bx+2.5+(k%3)*.5,by-1.4+((k/3)|0)*.6)}};
   mk(cx-3,cy-4,false);const idsA=G.units.filter(u=>u.team===0).map(u=>u.id),enA=G.units.filter(u=>u.team===1).map(u=>u.id);mk(cx+3,cy+4,true);const idsB=G.units.filter(u=>u.team===0&&!idsA.includes(u.id)).map(u=>u.id),enB=G.units.filter(u=>u.team===1&&!enA.includes(u.id)).map(u=>u.id);
   window.__lab('CUNG THỦ ĐỨNG ĐẤT BẰNG','top:300px;font-size:32px');window.__lab('CUNG THỦ TRÊN ĐỒI','top:820px;font-size:32px');const res=window.__lab('','top:560px;font-size:36px;color:#8aff9a');
   setTimeout(()=>{enA.forEach((id,k)=>G.ents.get(id).order={type:'attack',id:idsA[k%idsA.length],user:1});enB.forEach((id,k)=>G.ents.get(id).order={type:'attack',id:idsB[k%idsB.length],user:1})},2200);
   setTimeout(()=>{res.textContent='CÒN SỐNG: '+window.__alive(idsA)+'/5  vs  '+window.__alive(idsB)+'/5'},15500)`));
 // t4 chòi canh 1 vs 3
 await rec('t4',20,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;look(cx,cy,1.0);
   const mk=(bx,by,nt)=>{for(let k=0;k<nt;k++)SG.build('tower',0,bx-2,by-1.5+k*1.5);for(let k=0;k<3;k++)SG.spawn('spear',0,bx-.6,by-1+k*.7);for(let k=0;k<10;k++)SG.spawn('wolf',1,bx+3+(k%5)*.6,by-2+((k/5)|0)*.9)};
   mk(cx-3,cy-4,1);const idsA=G.units.filter(u=>u.team===0).map(u=>u.id),enA=G.units.filter(u=>u.team===1).map(u=>u.id);mk(cx+3,cy+4,3);const idsB=G.units.filter(u=>u.team===0&&!idsA.includes(u.id)).map(u=>u.id),enB=G.units.filter(u=>u.team===1&&!enA.includes(u.id)).map(u=>u.id);
   window.__lab('1 CHÒI CANH','top:300px;font-size:34px');window.__lab('3 CHÒI CANH','top:820px;font-size:34px');const res=window.__lab('','top:560px;font-size:36px;color:#8aff9a');
   setTimeout(()=>{enA.forEach((id,k)=>G.ents.get(id).order={type:'attack',id:idsA[k%idsA.length],user:1});enB.forEach((id,k)=>G.ents.get(id).order={type:'attack',id:idsB[k%idsB.length],user:1})},2200);
   setTimeout(()=>{res.textContent='LÍNH CÒN SỐNG: '+window.__alive(idsA)+'/3  vs  '+window.__alive(idsB)+'/3'},15500)`));
 // t5 quân đời 1 vs quân đời 4
 await rec('t5',18,ev(`SG.start(1,5,0,1);${base}${LAB}look(cx,cy,1.5);G.teams[0].age=0;G.teams[1].age=3;
   for(let k=0;k<6;k++){SG.spawn('spear',0,cx-3+(k%3)*.6,cy-1+((k/3)|0)*1);SG.spawn('spear',1,cx+3+(k%3)*.6,cy-1+((k/3)|0)*1)}
   const A=G.units.filter(u=>u.team===0&&u.type==='spear').map(u=>u.id),B=G.units.filter(u=>u.team===1&&u.type==='spear').map(u=>u.id);
   window.__lab('QUÂN ĐỜI 1  vs  QUÂN ĐỜI 4','top:310px;font-size:34px');const res=window.__lab('','top:380px;font-size:36px;color:#8aff9a');
   setTimeout(()=>{A.forEach((id,k)=>{G.ents.get(id).order={type:'attack',id:B[k],user:1};G.ents.get(B[k]).order={type:'attack',id,user:1}})},2200);
   setTimeout(()=>{res.textContent='CÒN SỐNG: '+window.__alive(A)+'/6  vs  '+window.__alive(B)+'/6'},13500)`));
 // t6 hoàng hôn ven sông (không lời)
 await rec('t6',20,ev(`SG.start(1,1,0,1);const G=SG.G;G.ai.nextWave=1e9;G.reveal=true;G.rain=0;G.nextRain=1e9;G.time=168;${village}`),vk([[0,6,-1,1.3],[19,3,-1,1.9]]));
 // t7 một ngày của dân làng (đồng hồ)
 await rec('t7',17,ev(`SG.start(1,0,0,1);${base.replace('clear(cx,cy,11);','').replace('away(cx,cy,16);','')}${LAB}const hl=G.blds.find(b=>b.type==='hall'&&b.team===0);window.__h=[hl.tx+1,hl.ty+1];G.ai.nextWave=1e9;G.time=300;__setAuto(true);SG.ff(40);window.__clk=window.__lab('','top:300px;font-size:44px');SG.cam.z=1.4*(innerWidth/360)`),
   async p=>{const h=await p.evaluate(()=>__h);for(let i=0;i<75;i++){await p.evaluate(([i,hx,hy])=>{SG.ff(4);const G=SG.G;const pp=((G.time%300)+300)%300;const hrs=(6+pp/300*24)%24;const hh=Math.floor(hrs),mm=Math.floor((hrs-hh)*60);__clk.textContent='Ngày '+(Math.floor(G.time/300)+0)+'  ·  '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');SG.cam.x=((hx+4)-(hy-1))*32;SG.cam.y=((hx+4)+(hy-1))*16},[i,h[0],h[1]]);await p.waitForTimeout(190)}});
 // t8 ba mẹo xây làng
 await rec('t8',17,ev(`SG.start(1,0,0,1);const G=SG.G;G.ai.nextWave=1e9;G.reveal=true;G.rain=0;G.nextRain=1e9;G.time=60;${village}const hx2=hx,hy2=hy;
   [[5200,'house',3,-3],[5900,'house',7,-3],[8200,'farm',3,2],[8900,'farm',7,2],[11200,'barracks',7,-0]].forEach(([t,b,dx,dy])=>setTimeout(()=>SG.build(b,0,hx2+dx,hy2+dy),t));
   setTimeout(()=>{['spear','spear','archer','archer'].forEach((ty,k)=>SG.spawn(ty,0,hx2+3+(k%2)*.9,hy2+6+((k/2)|0)*1.1))},12200)`),vk([[0,5,0,1.2],[17,6,1,1.4]]));
 // t9 mưa rơi trên làng (không lời)
 await rec('t9',20,ev(`SG.start(1,2,0,1);const G=SG.G;G.ai.nextWave=1e9;G.reveal=true;G.nextRain=1e9;G.time=60;G.rain=1e9;${village}`),vk([[0,5,0,1.3],[19,2.5,-1,1.9]]));
 // t10 hai tướng đấu một voi
 await rec('t10',22,ev(`SG.start(1,5,0,1);${base}${LAB}G.teams[0].age=3;G.teams[1].age=3;SG.speed=2;look(cx,cy,1.6);SG.spawn('hero',0,cx-2.6,cy-.5);SG.spawn('heroine',0,cx-2.6,cy+.6);SG.spawn('ele',1,cx+2.6,cy);
   const A=G.units.filter(u=>u.team===0&&(u.type==='hero'||u.type==='heroine')).map(u=>u.id),E=G.units.find(u=>u.type==='ele'&&u.team===1);window.__lab('HAI TƯỚNG vs MỘT VOI CHIẾN','top:310px;font-size:34px');const res=window.__lab('','top:380px;font-size:38px;color:#8aff9a');
   setTimeout(()=>{A.forEach(id=>G.ents.get(id).order={type:'attack',id:E.id,user:1});E.order={type:'attack',id:A[0],user:1}},2200);
   const iv=setInterval(()=>{const al=window.__alive(A);const ed=E.dead||E.hp<=0;SG.cam.x+=((E.x-E.y)*32-SG.cam.x)*.08;SG.cam.y+=((E.x+E.y)*16-SG.cam.y)*.08;if(ed||al===0){res.textContent=ed?'CÁC TƯỚNG THẮNG ('+al+'/2 còn sống)':'VOI THẮNG';res.style.color=ed?'#8aff9a':'#ff9a8a';clearInterval(iv)}},150)`));
 await b.close()})();
