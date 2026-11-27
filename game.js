(() => {
  const $ = (s) => document.querySelector(s);
  const scene = $('#scene');
  const gameScene = $('#gameScene');
  const overlay = $('#gameOverlay');
  const ctx = scene.getContext('2d');
  const gtx = gameScene.getContext('2d');
  const state = {active:false, mode:'Duel', division:'Stock', stance:'standing', ammo:12, score:0, round:1, shots:0, hits:0, yaw:0, pitch:0, botX:0.18, botY:0, botMove:0, stains:[], splashes:[], running:false, last:0, mouseDown:false, sound:true, keys:{}, mobile:false, walking:0, bob:0, lastAim:Date.now()};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function fitCanvas(c, context){const r=c.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,2);c.width=Math.max(1,Math.round(r.width*d));c.height=Math.max(1,Math.round(r.height*d));context.setTransform(d,0,0,d,0,0);}
  function resize(){fitCanvas(scene,ctx);fitCanvas(gameScene,gtx);drawPreview();if(state.active)drawGame();}
  window.addEventListener('resize',resize);
  function hexAlpha(hex,a){return hex+a;}
  function polygon(c,pts,fill,stroke,width=1){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
  function drawArena(c,w,h,look,stance,time,full){
    const horizon=h*(stance==='snake'?.46:stance==='kneel'?.43:.40)+look.pitch*h*.16;
    const floorTop=horizon, cx=w/2-look.yaw*w*.34, vanY=floorTop*.93;
    const sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#cbd5d0');sky.addColorStop(.58,'#e3e8e4');sky.addColorStop(1,'#f0f2ed');c.fillStyle=sky;c.fillRect(0,0,w,horizon+2);
    const ceiling=c.createLinearGradient(0,0,0,horizon);ceiling.addColorStop(0,'#f6f7f3');ceiling.addColorStop(1,'#cfd7d1');c.fillStyle=ceiling;c.fillRect(0,0,w,horizon*.48);
    // ceiling panels and long cold-white luminaires
    const vanX=cx; c.strokeStyle='#b9c3bc';c.lineWidth=1;
    for(let i=-5;i<=5;i++){c.beginPath();c.moveTo(vanX+i*5,0);c.lineTo(vanX+i*w*.25,horizon);c.stroke()}
    for(let i=1;i<5;i++){let y=horizon*i/5;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
    for(let i=-2;i<=2;i++){let x=cx+i*w*.22;c.save();c.shadowColor='#fff';c.shadowBlur=14;c.fillStyle='#fff';c.beginPath();c.moveTo(cx+(x-cx)*.58,4);c.lineTo(cx+(x-cx)*.68,4);c.lineTo(x+Math.max(3,w*.009),horizon*.54);c.lineTo(x-Math.max(3,w*.009),horizon*.54);c.closePath();c.fill();c.restore()}
    // distant wall
    const wall=c.createLinearGradient(0,horizon*.3,0,horizon*1.7);wall.addColorStop(0,'#b8c2bb');wall.addColorStop(1,'#e2e8e2');c.fillStyle=wall;c.fillRect(0,horizon,w,h*.24);
    c.fillStyle='#edf0ec';c.fillRect(0,horizon+h*.18,w,h*.025);
    c.strokeStyle='#9daaa1';c.lineWidth=1;
    for(let x=0;x<w;x+=w*.17){c.beginPath();c.moveTo(cx+(x-cx)*.36,horizon);c.lineTo(x,horizon+h*.22);c.stroke()}
    // back-wall panels and soft dividers
    for(let i=-2;i<=2;i++){let x=cx+i*w*.14, width=w*.105;c.fillStyle=i%2?'#e7ece7':'#dce4dd';c.fillRect(x-width/2,horizon+h*.045,width,h*.15);c.fillStyle='#abb8ae';c.fillRect(x-width/2,horizon+h*.045,width,2);c.fillStyle='#ced8cf';c.fillRect(x-width/2,horizon+h*.17,width,2)}
    // floor plane
    const floor=c.createLinearGradient(0,horizon+h*.2,0,h);floor.addColorStop(0,'#e2e8e2');floor.addColorStop(.6,'#f4f6f1');floor.addColorStop(1,'#ccd5cd');polygon(c,[[0,horizon+h*.20],[w,horizon+h*.20],[w,h],[0,h]],floor);
    // grid converges at vanishing point
    c.strokeStyle='#a8b5aa';c.lineWidth=1;
    for(let i=-7;i<=7;i++){c.beginPath();c.moveTo(cx+i*w*.018,vanY);c.lineTo(i*w*.18+cx,h);c.stroke()}
    for(let t=.06;t<1;t*=1.7){let yy=vanY+(h-vanY)*t;c.beginPath();c.moveTo(0,yy);c.lineTo(w,yy);c.stroke()}
    // boundary and arena barriers, foreshortened prisms
    function barrier(xf,depth,height,color){let x=cx+(xf-look.yaw*.4)*w*.28;let scale=1/(.4+depth*.45);let ww=w*.095*scale, hh=h*.18*scale, y=vanY+(h-vanY)*(1-depth*.48);polygon(c,[[x-ww/2,y-hh],[x+ww/2,y-hh],[x+ww/2,y],[x-ww/2,y]],color,'#9da99f');polygon(c,[[x+ww/2,y-hh],[x+ww/2+ww*.18,y-hh*1.05],[x+ww/2+ww*.18,y],[x+ww/2,y]],'#cbd4cc','#9da99f');c.fillStyle='#f6f8f2';c.fillRect(x-ww*.46,y-hh*.88,ww*.92,Math.max(2,hh*.045));c.fillStyle='#bdcfaa';c.fillRect(x-ww*.46,y-hh*.79,ww*.23,Math.max(2,hh*.015))}
    barrier(-1.55,.40,.3,'#b9c8b7');barrier(1.35,.49,.3,'#c5d0c4');barrier(-.82,.70,.2,'#ced8ce');barrier(1,.76,.2,'#b9c9b9');
    // wall-side safety markers
    c.fillStyle='#b9c8b9';c.fillRect(0,horizon+h*.13,w*.14,h*.008);c.fillRect(w*.86,horizon+h*.13,w*.14,h*.008);
    // target mannequin at long range
    if(full && state.active) drawBot(c,w,h,horizon,time);
    else drawPreviewBot(c,w,h,horizon,time);
    // ground stains from impacts
    const stains=full?state.stains:[];for(const s of stains){c.globalAlpha=s.a;c.fillStyle=s.color;c.beginPath();c.ellipse(s.x*w,s.y*h,s.size*w,s.size*h,0,0,Math.PI*2);c.fill();c.globalAlpha=1}
    // foreground gun and white sleeves
    drawHands(c,w,h,stance,time,full);
  }
  function drawBot(c,w,h,horizon,time){
    const rel=state.botX-state.yaw*.83;const scale=clamp(.66+Math.sin(state.botMove)*.035-state.walking*.06,.48,.76);const x=w*(.5+rel*.56);const base=h*(state.stance==='snake'?.84:state.stance==='kneel'?.85:.86)+Math.sin(state.botMove*1.4)*h*.008;const bodyH=h*scale*(state.stance==='snake'?.39:state.stance==='kneel'?.58:.76);const bw=bodyH*.37;const head=bodyH*.19;const top=base-bodyH-head;
    if(x<-bw||x>w+bw)return;
    // soft foot shadow
    c.fillStyle='#68776c38';c.beginPath();c.ellipse(x,base,bw*.9,h*.015,0,0,Math.PI*2);c.fill();
    // legs depending stance
    c.fillStyle='#f9fbf7';
    if(state.stance==='snake'){
      polygon(c,[[x-bw*.58,base-bodyH*.21],[x+bw*.58,base-bodyH*.2],[x+bw*.63,base],[x-bw*.48,base]],'#f7f9f4','#c0c9c1');
      c.fillStyle='#edf1eb';c.fillRect(x-bw*.55,base-h*.012,bw*.35,h*.012);c.fillRect(x+bw*.22,base-h*.012,bw*.35,h*.012);
    } else {
      polygon(c,[[x-bw*.39,base-bodyH*.32],[x-bw*.02,base-bodyH*.34],[x-bw*.04,base],[x-bw*.35,base]],'#f8faf6','#c3ccc4');polygon(c,[[x+bw*.02,base-bodyH*.34],[x+bw*.39,base-bodyH*.32],[x+bw*.35,base],[x+bw*.04,base]],'#f0f4ee','#c3ccc4');
      c.fillStyle='#e7ece5';c.fillRect(x-bw*.4,base-h*.014,bw*.42,h*.015);c.fillRect(x+bw*.02,base-h*.014,bw*.42,h*.015);
    }
    // torso, shoulders
    if(state.stance==='snake'){
      polygon(c,[[x-bw*.5,base-bodyH*.65],[x-bw*.37,base-bodyH*.83],[x+bw*.36,base-bodyH*.82],[x+bw*.54,base-bodyH*.63],[x+bw*.48,base-bodyH*.25],[x-bw*.48,base-bodyH*.23]],'#fff','#bdc8be');
    }else{
      polygon(c,[[x-bw*.34,base-bodyH*.74],[x-bw*.55,base-bodyH*.67],[x-bw*.51,base-bodyH*.47],[x-bw*.38,base-bodyH*.43],[x-bw*.34,base],[x+bw*.34,base],[x+bw*.37,base-bodyH*.44],[x+bw*.51,base-bodyH*.48],[x+bw*.55,base-bodyH*.67],[x+bw*.34,base-bodyH*.74]],'#fff','#bdc8be');
      c.fillStyle='#eff3ee';c.fillRect(x-bw*.45,base-bodyH*.66,bw*.13,bodyH*.18);c.fillRect(x+bw*.32,base-bodyH*.66,bw*.13,bodyH*.18);
    }
    // central seam and fabric detail
    c.strokeStyle='#d5ddd5';c.lineWidth=Math.max(1,w*.001);c.beginPath();c.moveTo(x,base-bodyH*.67);c.lineTo(x,base-bodyH*.14);c.stroke();
    // glowing heart on torso; heart face rotates as bot strafes
    const heartY=state.stance==='snake'?base-bodyH*.55:base-bodyH*.55;const heartW=bw*.31;const heartH=heartW*1.05;
    c.save();c.shadowColor='#36b9ff';c.shadowBlur=10;c.strokeStyle='#36b9ff';c.lineWidth=Math.max(1.2,w*.002);c.beginPath();c.moveTo(x,heartY+heartH*.5);c.bezierCurveTo(x-heartW*.95,heartY+heartH*.02,x-heartW*.56,heartY-heartH*.52,x,heartY-heartH*.2);c.bezierCurveTo(x+heartW*.56,heartY-heartH*.52,x+heartW*.95,heartY+heartH*.02,x,heartY+heartH*.5);c.stroke();c.restore();
    // head and cap, with red-hit zone
    const headY=base-bodyH-head*.53; c.fillStyle='#d9c8bc';c.beginPath();c.ellipse(x,headY,head*.31,head*.43,0,0,Math.PI*2);c.fill();
    c.fillStyle='#fbfff9';c.beginPath();c.ellipse(x,top+head*.2,head*.47,head*.28,0,Math.PI,Math.PI*2);c.lineTo(x+head*.52,top+head*.25);c.quadraticCurveTo(x,top+head*.43,x-head*.52,top+head*.25);c.fill();c.strokeStyle='#bfc9bf';c.lineWidth=1;c.stroke();
    // cap accent, outline ring
    c.strokeStyle='#b9c9ba';c.lineWidth=1;c.beginPath();c.ellipse(x,top+head*.19,head*.44,head*.25,0,Math.PI,Math.PI*2);c.stroke();
    // target callout marker
    if(Math.abs(rel)<.12 && state.active){c.strokeStyle='#d7ff70aa';c.lineWidth=1;c.beginPath();c.arc(x,top+head*.2,head*.67,0,Math.PI*2);c.stroke()}
    // old gel stains persistent through rounds
    for(const s of state.stains){if(Math.abs(s.x-x/w)<bw/w&&Math.abs(s.y-base/h)<bodyH/h*.9){c.fillStyle=s.color+'bd';c.beginPath();c.arc(s.x*w,s.y*h,s.size*w,0,Math.PI*2);c.fill()}}
  }
  function drawPreviewBot(c,w,h,horizon,time){const x=w*.55,y=h*.80,body=h*.39,bw=body*.34,head=body*.18,top=y-body-head;c.fillStyle='#89958c35';c.beginPath();c.ellipse(x,y,bw*.9,h*.012,0,0,Math.PI*2);c.fill();polygon(c,[[x-bw*.32,y-body*.65],[x-bw*.48,y-body*.6],[x-bw*.45,y-body*.4],[x-bw*.35,y-body*.35],[x-bw*.35,y],[x+bw*.35,y],[x+bw*.35,y-body*.4],[x+bw*.48,y-body*.43],[x+bw*.48,y-body*.62],[x+bw*.32,y-body*.65]],'#fff','#bec8bf');c.fillStyle='#f4f7f2';c.fillRect(x-bw*.3,y-body*.35,bw*.23,body*.35);c.fillRect(x+bw*.08,y-body*.35,bw*.23,body*.35);c.save();c.shadowColor='#29baff';c.shadowBlur=8;c.strokeStyle='#31baff';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y-body*.45);c.bezierCurveTo(x-bw*.32,y-body*.58,x-bw*.2,y-body*.78,x,y-body*.65);c.bezierCurveTo(x+bw*.2,y-body*.78,x+bw*.32,y-body*.58,x,y-body*.45);c.stroke();c.restore();c.fillStyle='#decfc4';c.beginPath();c.ellipse(x,top+head*.6,head*.3,head*.42,0,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(x,top+head*.24,head*.47,head*.28,0,Math.PI,Math.PI*2);c.lineTo(x+head*.5,top+head*.34);c.quadraticCurveTo(x,top+head*.48,x-head*.5,top+head*.34);c.fill();c.strokeStyle='#bec8bf';c.stroke();}
  function drawHands(c,w,h,stance,time,full){let y=h*(stance==='snake'?.93:stance==='kneel'?.96:.97);let sway=full?Math.sin(time*.006)*w*.005:0;polygon(c,[[w*.16,h],[w*.20,y-h*.09],[w*.34,y-h*.11],[w*.43,y],[w*.58,y],[w*.68,y-h*.11],[w*.81,y-h*.09],[w*.86,h]],'#fdfefa','#cad2ca');
    // sleeves and cuff seams
    c.strokeStyle='#d2dad2';c.lineWidth=1;c.beginPath();c.moveTo(w*.25,y-h*.06);c.lineTo(w*.35,y-h*.04);c.moveTo(w*.76,y-h*.06);c.lineTo(w*.66,y-h*.04);c.stroke();
    // marker in foreground
    const gx=w*.52+sway, gy=y-h*.105;polygon(c,[[gx-w*.09,gy+h*.055],[gx-w*.065,gy-h*.06],[gx+w*.04,gy-h*.065],[gx+w*.075,gy-h*.02],[gx+w*.055,gy+h*.06]],'#26322e','#101916');polygon(c,[[gx-w*.06,gy-h*.056],[gx+w*.035,gy-h*.056],[gx+w*.03,gy-h*.022],[gx-w*.055,gy-h*.02]],'#68766d');c.fillStyle='#c9d2ca';c.fillRect(gx-w*.045,gy-h*.043,w*.065,h*.009);c.fillStyle='#1a2420';c.fillRect(gx-w*.008,gy+h*.035,w*.034,h*.105);c.fillStyle='#a6b0a7';c.fillRect(gx-w*.008,gy-h*.075,w*.11,h*.012);c.fillStyle='#202b26';c.fillRect(gx+w*.075,gy-h*.07,w*.16,h*.012);c.fillStyle='#0f1714';c.fillRect(gx+w*.225,gy-h*.074,w*.025,h*.02);
    // hand gripping marker
    c.fillStyle='#ead9cb';c.beginPath();c.ellipse(gx+w*.07,gy+h*.04,w*.025,h*.022,-.3,0,Math.PI*2);c.fill();
  }
  function renderCanvas(c,context,full,time){const r=c.getBoundingClientRect();if(!r.width||!r.height)return;context.clearRect(0,0,r.width,r.height);const look=full?{yaw:state.yaw,pitch:state.pitch}:{yaw:0,pitch:0};drawArena(context,r.width,r.height,look,full?state.stance:'standing',time,full);if(full){for(const p of state.splashes){context.globalAlpha=p.life;context.fillStyle=p.color;context.beginPath();context.arc(p.x*r.width,p.y*r.height,p.radius,0,Math.PI*2);context.fill();context.globalAlpha=1}}}
  function drawPreview(){if(scene.width)renderCanvas(scene,ctx,false,performance.now())}
  function drawGame(){if(gameScene.width)renderCanvas(gameScene,gtx,true,performance.now())}
  function loop(now){if(state.active){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;state.botMove+=dt*1.1;state.botX=Math.sin(state.botMove*.72)*.32;state.bob+=dt*(state.walking?9:2);state.splashes=state.splashes.filter(p=>(p.life-=dt*1.5)>0);drawGame()}drawPreview();requestAnimationFrame(loop)}
  requestAnimationFrame(loop);setTimeout(resize,100);
  function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2100)}
  function updateAmmo(){ $('#ammoCount').textContent=state.ammo;const bars=$('#ammoBars');bars.innerHTML='';for(let i=0;i<12;i++){const b=document.createElement('i');if(i>=state.ammo)b.className='empty';bars.appendChild(b)} }
  function setStance(name){state.stance=name;document.querySelectorAll('.stance-btn').forEach(b=>b.classList.toggle('active',b.dataset.stance===name));$('#touchStance').textContent=name==='standing'?'KNEEL':name==='kneel'?'SNAKE':'STAND';$('#stanceStat').textContent=name.toUpperCase();}
  function startGame(){state.active=true;state.ammo=12;state.shots=0;state.hits=0;state.yaw=0;state.pitch=0;state.stains=[];state.splashes=[];state.botMove=0;state.round=1;state.score=0;state.stance='standing';state.walking=0;$('#scoreNumber').textContent='00';$('#roundNumber').textContent='01';$('#gameModeLabel').textContent=state.mode.toUpperCase()==='DUEL'?'1V1 DUEL':state.mode.toUpperCase();$('#sceneHint').style.display='none';overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');$('#roundEnd').classList.remove('show');updateAmmo();setStance('standing');$('#stateMessage').textContent='MAKE YOUR MARK.';$('#gameState').style.opacity='1';state.last=performance.now();fitCanvas(gameScene,gtx);setTimeout(()=>{$('#gameState').style.opacity='.0';},1800);state.mobile=matchMedia('(max-width:650px)').matches;}
  function endRound(win,empty=false){if(!state.active)return;$('#endTitle').textContent=win?'CLEAN ELIMINATION.':empty?'MAGAZINE EMPTY.':'YOU’RE OUT.';$('#endDescription').textContent=win?'The other player is out. Reset your stance and go again.':empty?'A dry marker means you’re out. Manage every sealed shot.':'A clean hit. Shake it off and get back in.';$('#accuracyStat').textContent=(state.shots?Math.round(state.hits/state.shots*100):0)+'%';$('#gelStat').textContent=String(12-state.ammo).padStart(2,'0')+' / 12';$('#stanceStat').textContent=state.stance.toUpperCase();$('#roundEnd').classList.add('show');$('#scoreNumber').textContent=String(state.score).padStart(2,'0');}
  function nextRound(){state.round++;$('#roundNumber').textContent=String(state.round).padStart(2,'0');$('#roundEnd').classList.remove('show');state.ammo=12;state.shots=0;state.hits=0;state.yaw=0;state.pitch=0;state.stains=[];updateAmmo();$('#stateMessage').textContent='NEW ROUND. RESET.';$('#gameState').style.opacity='1';setTimeout(()=>$('#gameState').style.opacity='0',1500)}
  function fire(){if(!state.active||$('#roundEnd').classList.contains('show'))return;if(state.ammo<=0){endRound(false,true);return}state.ammo--;state.shots++;updateAmmo();const w=gameScene.clientWidth,h=gameScene.clientHeight;const targetX=w*(.5+(state.botX-state.yaw*.83)*.56);const scale=.66+Math.sin(state.botMove)*.035;const bodyH=h*scale*(state.stance==='snake'?.39:state.stance==='kneel'?.58:.76);const base=h*(state.stance==='snake'?.84:state.stance==='kneel'?.85:.86);const headH=bodyH*.19;const top=base-bodyH-headH;const ax=w*.5, ay=h*.46;const xDist=Math.abs(ax-targetX), yHead=Math.abs(ay-(top+headH*.3)), heartY=base-bodyH*.55, yBody=Math.abs(ay-heartY);const inCap=xDist<headH*.48+w*.006&&yHead<headH*.42+h*.012;const inHeart=xDist<bodyH*.37*.31+w*.01&&yBody<bodyH*.37*.55+h*.012;
    const color=Math.random()<.78?'#32bbff':Math.random()<.45?'#ff4e70':'#121817';let win=false,hit=false;
    if((inHeart&&color==='#32bbff')||(inCap&&color==='#ff4e70')){win=true;hit=true;state.hits++;state.score++;}else if(inHeart||inCap){hit=true;state.hits++;}
    if(hit){const sx=targetX/w,sy=(inCap?top+headH*.25:heartY)/h;state.stains.push({x:targetX,y:inCap?top+headH*.25:heartY,size:w*.009,color,a:.9});state.splashes.push({x:sx,y:sy,radius:14,life:1,color});$('#hitMarker').classList.add('show');$('#gameToast').innerHTML=win?'ELIMINATION CONFIRMED <span>+100</span>':'GEL IMPACT <span>MARKED</span>';$('#gameToast').classList.add('show');setTimeout(()=>{$('#hitMarker').classList.remove('show');$('#gameToast').classList.remove('show')},650);if(navigator.vibrate)navigator.vibrate(win?45:18);}
    else {state.splashes.push({x:.5,y:.48,radius:4,life:.5,color:'#252e2a'});}
    // Recoil shifts aim and eases back
    state.pitch=clamp(state.pitch-.008,-.15,.15);if(state.sound){try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){const ac=new Audio();const o=ac.createOscillator(),gain=ac.createGain();o.type='triangle';o.frequency.value=95;gain.gain.setValueAtTime(.035,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.07);o.connect(gain);gain.connect(ac.destination);o.start();o.stop(ac.currentTime+.075)}}catch{}}
    if(win){setTimeout(()=>endRound(true),380)}else if(state.ammo===0){setTimeout(()=>endRound(false,true),450)}
  }
  function exitGame(){state.active=false;overlay.classList.remove('active');overlay.setAttribute('aria-hidden','true');$('#sceneHint').style.display='';}
  $('#deployBtn').addEventListener('click',startGame);$('#exitGame').addEventListener('click',exitGame);$('#nextRound').addEventListener('click',nextRound);
  document.querySelectorAll('.mode-card').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.mode-card').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.mode=b.dataset.mode;$('#queueLabel').textContent=state.mode==='Duel'?'1V1 DUEL':state.mode.toUpperCase();}));
  document.querySelectorAll('.division-option').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.division-option').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.division=b.dataset.division;document.querySelector('.aim-readout').innerHTML='<span class="aim-dot"></span> '+(state.division==='Stock'?'IRON SIGHTS':state.division==='Open'?'OPEN SIGHTS':'ASSISTIVE HUD')+' <span>·</span> '+state.division.toUpperCase();toast(state.division+' division selected');}));
  document.querySelectorAll('.stance-btn').forEach(b=>b.addEventListener('click',()=>setStance(b.dataset.stance)));
  $('#touchStance').addEventListener('click',()=>setStance(state.stance==='standing'?'kneel':state.stance==='kneel'?'snake':'standing'));
  $('#touchFire').addEventListener('pointerdown',e=>{e.preventDefault();fire()});$('#touchReload').addEventListener('click',()=>state.ammo===0?toast('SEALED MAGAZINE · NEXT ROUND TO RELOAD'):toast('MAGAZINE IS SEALED'));
  $('#soundToggle').addEventListener('click',()=>{state.sound=!state.sound;$('#soundToggle').style.opacity=state.sound?'1':'.45';toast(state.sound?'SOUND ON':'SOUND OFF')});
  $('#customBtn').addEventListener('click',()=>toast('PRIVATE ARENA RULES · BEST OF 5 · SEALED MAGAZINES'));
  $('#divisionInfo').addEventListener('click',()=>toast('STOCK: MECHANICAL SKILL · OPEN: YOUR MARKER · TECH: ASSISTIVE ONLY'));
  $('#editKit').addEventListener('click',()=>toast('HOUSE LINE / 01 · YOUR MAGAZINE MIX STAYS SEALED'));
  $('#helpBtn').addEventListener('click',()=>toast('BLUE GEL TO HEART · RED GEL TO CAP · EMPTY IS OUT'));
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));b.classList.add('active');if(b.dataset.tab!=='arena')toast(b.dataset.tab.toUpperCase()+' · COMING TO YOUR ARENA');}));
  window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();state.keys[key]=true;if(key===' '){e.preventDefault();setStance(state.stance==='standing'?'kneel':state.stance==='kneel'?'snake':'standing')}if(key==='f'||key==='enter')fire();if(key==='escape'&&state.active)exitGame();if(key==='r'&&state.active)toast('SEALED MAGAZINE · NO TACTICAL RELOAD')});window.addEventListener('keyup',e=>state.keys[e.key.toLowerCase()]=false);
  // Mouse look and shot
  gameScene.addEventListener('pointerdown',e=>{if(!state.active||e.pointerType==='touch')return;state.mouseDown=true;gameScene.setPointerCapture(e.pointerId);if(e.button===0)fire()});gameScene.addEventListener('pointerup',()=>state.mouseDown=false);gameScene.addEventListener('pointermove',e=>{if(state.active&&state.mouseDown){state.yaw=clamp(state.yaw+e.movementX/gameScene.clientWidth*.9,-.85,.85);state.pitch=clamp(state.pitch+e.movementY/gameScene.clientHeight*.65,-.23,.23)}});
  // Gyroscope on iOS, requested only after a deliberate arena entry gesture
  function requestGyro(){if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')DeviceOrientationEvent.requestPermission().then(x=>{if(x==='granted')window.addEventListener('deviceorientation',e=>{if(state.active&&e.gamma!=null)state.yaw=clamp(e.gamma/50,-.6,.6)})}).catch(()=>{});}
  $('#deployBtn').addEventListener('click',requestGyro);
  // Left thumb virtual stick and right-thumb drag aim
  const pad=$('#movePad'), stick=$('#moveStick');let padPointer=null;
  pad.addEventListener('pointerdown',e=>{padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);moveStick(e)});
  pad.addEventListener('pointermove',e=>{if(e.pointerId===padPointer)moveStick(e)});
  function moveStick(e){const r=pad.getBoundingClientRect();const dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),dist=Math.hypot(dx,dy),max=33,s=Math.min(1,max/(dist||1));stick.style.transform=`translate(calc(-50% + ${dx*s}px),calc(-50% + ${dy*s}px))`;state.walking=dist>8?1:0;}
  function resetStick(e){if(e.pointerId===padPointer){padPointer=null;stick.style.transform='translate(-50%,-50%)';state.walking=0}}pad.addEventListener('pointerup',resetStick);pad.addEventListener('pointercancel',resetStick);
  const lookPad=$('#lookPad');let lookPointer=null,lastX=0,lastY=0;lookPad.addEventListener('pointerdown',e=>{lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;lookPad.setPointerCapture(e.pointerId);state.lastAim=Date.now()});lookPad.addEventListener('pointermove',e=>{if(lookPointer!==e.pointerId)return;state.yaw=clamp(state.yaw+(e.clientX-lastX)/window.innerWidth*1.4,-.85,.85);state.pitch=clamp(state.pitch+(e.clientY-lastY)/window.innerHeight*.8,-.25,.25);lastX=e.clientX;lastY=e.clientY});lookPad.addEventListener('pointerup',()=>lookPointer=null);lookPad.addEventListener('pointercancel',()=>lookPointer=null);
  // Keyboard movement nudges the view so the room feels alive
  setInterval(()=>{if(!state.active)return;let dx=0,dy=0;if(state.keys.w||state.keys.arrowup)dy-=1;if(state.keys.s||state.keys.arrowdown)dy+=1;if(state.keys.a||state.keys.arrowleft)dx-=1;if(state.keys.d||state.keys.arrowright)dx+=1;state.walking=dx||dy?1:0;if(dx)state.yaw=clamp(state.yaw+dx*.012,-.85,.85);if(dy)state.pitch=clamp(state.pitch-dy*.005,-.23,.23)},32);
  resize();
})();
