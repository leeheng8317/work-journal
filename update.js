'use strict';
(()=>{
 const version='2.10'; let reg, checking=false, applying=false, pending=false, message='尚未檢查', hadController=!!navigator.serviceWorker?.controller;
 const supported='serviceWorker' in navigator && location.protocol!=='file:';
 const banner=document.createElement('aside'); banner.id='updateBanner'; banner.hidden=true;
 banner.innerHTML='<span id="updateNotice"></span><button id="updateApply">立即更新</button>';
 document.body.append(banner);
 const panel=()=>document.getElementById('updatePanel');
 function render(){
   const p=panel(); if(p){p.querySelector('.updateStatus').textContent=message;p.querySelector('.updateCheck').disabled=checking||!supported;p.querySelector('.updateNow').hidden=!pending;}
   banner.hidden=!pending; banner.querySelector('#updateNotice').textContent='新版程式已準備完成，請儲存資料後更新。';
   banner.querySelector('button').disabled=applying;
 }
 function ready(){pending=true;message='新版已下載，等待套用';render();}
 function observe(w){if(!w)return;const state=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ready();if(w.state==='redundant'&&!pending){message='新版下載未完成，請稍後重試';render();}};w.addEventListener('statechange',state);state();}
 async function check(manual=false){
   if(!supported){message='請使用 HTTPS 網址開啟 APP';render();return;}
   if(checking||applying)return;
   if(!navigator.onLine){message='目前離線，仍可使用本機功能';render();return;}
   checking=true;message='正在檢查更新…';render();
   try{
     if(!reg){reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});reg.addEventListener('updatefound',()=>observe(reg.installing));observe(reg.installing);}
     if(reg.waiting&&navigator.serviceWorker.controller){ready();return;}
     await reg.update();
     if(reg.waiting&&navigator.serviceWorker.controller)ready();
     else if(reg.installing){message='正在下載或建立離線程式…';observe(reg.installing);}
     else if(!pending)message='目前未偵測到新版';
   }catch(e){message='無法檢查更新，請確認網路後重試';}
   finally{checking=false;render();}
 }
 function apply(){
   if(applying)return;
   if(busy||dirty){alert('請先儲存目前資料，並等待照片處理完成，再執行更新。');return;}
   if(!confirm('套用新版並重新開啟 APP？已儲存的工作資料不會被清除。'))return;
   applying=true;render();
   if(reg?.waiting){reg.waiting.postMessage({type:'SKIP_WAITING'});setTimeout(()=>{if(applying){applying=false;message='更新尚未完成，請再次檢查';render();}},15000);}
   else {location.reload();}
 }
 banner.querySelector('button').onclick=apply;
 window.addUpdatePanel=()=>{
   if(panel())return;
   const p=document.createElement('section');p.id='updatePanel';p.className='panel';
   p.innerHTML='<h3>版本與更新</h3><p>目前版本：V'+version+'</p><p class="updateStatus" role="status"></p><div class="actions"><button class="updateCheck">檢查更新</button><button class="primary updateNow" hidden>立即更新</button></div><small>只更新程式快取，不清除工作紀錄、日報表或照片。</small>';
   document.getElementById('main').append(p);p.querySelector('.updateCheck').onclick=()=>check(true);p.querySelector('.updateNow').onclick=apply;render();
 };
 const journalSettings=settings, reportSettings=dailySettings;
 settings=function(){journalSettings();window.addUpdatePanel();};
 dailySettings=function(){reportSettings();window.addUpdatePanel();};
 if(supported){
   navigator.serviceWorker.addEventListener('controllerchange',()=>{
     if(!hadController){hadController=true;message='離線程式已啟用';render();return;}
     if(applying){location.reload();return;}
     ready();
   });
   window.addEventListener('online',()=>check());document.addEventListener('visibilitychange',()=>{if(!document.hidden)check();});
   setInterval(()=>{if(!document.hidden)check();},300000);check();
 }else{message='請使用 HTTPS 網址開啟 APP';render();}
})();
