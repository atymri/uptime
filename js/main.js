/* bootstrap: frame loop + init */
function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;clock+=dt;
 const hold=rot.matches;for(let i=0;i<speed&&!paused&&!hold;i++)sim(dt);
 if(!paused&&!hold){S.spawn+=dt*speed*Math.min(4,1+S.m.rps/80);while(S.spawn>1){S.spawn--;if(S.P.length<22)spawn()}}
 draw(dt);act();if((frame.n=(frame.n||0)+1)%12==0)hud();requestAnimationFrame(frame)}

reset(0);sim(.001);ready();

openHome();
mascot($('rotate').querySelector('.mascot'),0);for(const e of $('rotate').querySelectorAll('[data-k]'))pic(e,e.dataset.k);
new MutationObserver(ms=>ms.forEach(m=>m.type=='characterData'?fix(m.target):m.addedNodes.forEach(fix))).observe(document.body,{subtree:true,childList:true,characterData:true});
setLang(lang);
requestAnimationFrame(frame);
