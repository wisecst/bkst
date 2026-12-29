(()=>{
  'use strict';
  const triggers=document.querySelectorAll('a[data-resource-preview]');
  if(!triggers.length)return;
  const popup=document.createElement('dialog');
  popup.className='workshop-resource-popup';
  popup.setAttribute('aria-labelledby','workshop-resource-title');
  popup.innerHTML='<header><h2 id="workshop-resource-title"></h2><form method="dialog"><button type="submit" autofocus>닫기</button></form></header><div class="workshop-resource-body"></div>';
  const title=popup.querySelector('h2'),body=popup.querySelector('.workshop-resource-body');
  document.body.append(popup);
  const style=document.createElement('style');
  style.textContent=`
    .workshop-resource-popup{box-sizing:border-box;width:min(1080px,96vw);height:92dvh;max-width:96vw;max-height:92dvh;padding:0;border:1px solid #aac2df;border-radius:14px;color:#173656;background:#f4f8fd}
    .workshop-resource-popup[open]{display:flex;flex-direction:column}
    .workshop-resource-popup::backdrop{background:#10274580}
    .workshop-resource-popup>header{display:flex;align-items:center;justify-content:space-between;gap:.6rem;padding:.45rem .7rem;background:#eaf3ff}
    .workshop-resource-popup h2{margin:0;font:750 clamp(.85rem,2.8vw,1.05rem)/1.3 system-ui,sans-serif}
    .workshop-resource-popup button{font:700 .85rem system-ui,sans-serif;white-space:nowrap;padding:.3rem .6rem;border:1px solid #b3c8e2;border-radius:6px;background:#fff;color:#173656;cursor:pointer}
    .workshop-resource-body{flex:1;min-height:0;overflow:hidden}
    .workshop-resource-body>iframe{display:block;border:0;width:100%;height:100%}
    .workshop-resource-body>img{display:block;width:100%;height:100%;object-fit:contain;padding:.25rem;box-sizing:border-box;border:0;background:#fff}
    @media print{.workshop-resource-popup{display:none!important}}
  `;
  document.head.append(style);
  let returnFocus;
  popup.addEventListener('close',()=>{body.replaceChildren();returnFocus?.focus({preventScroll:true});});
  for(const trigger of triggers)trigger.addEventListener('click',event=>{
    event.preventDefault();
    if(popup.open)return;
    const mode=trigger.dataset.resourcePreview,url=new URL(trigger.href,location.href);
    const local=url.origin===location.origin;
    const drivePreview=url.origin==='https://drive.google.com'&&/^\/file\/d\/[\w-]+\/preview$/.test(url.pathname);
    if(mode==='image'&&!local||mode==='frame'&&!local&&!drivePreview)return;
    returnFocus=trigger;
    title.textContent=trigger.getAttribute('aria-label')||trigger.querySelector('img')?.alt||trigger.textContent.trim();
    const view=document.createElement(mode==='image'?'img':'iframe');
    if(mode==='image')view.alt=title.textContent;else view.title=title.textContent;
    view.src=url.href;
    body.replaceChildren(view);
    popup.showModal();
  });
})();
