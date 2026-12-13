'use strict';
const iceOnly=new URLSearchParams(location.search).get('view')==='icebreaker';
if(iceOnly){document.querySelector('.activity-top [data-home]')?.remove();document.querySelector('.tabs')?.remove();document.getElementById('practice')?.remove();const card=document.querySelector('.ice-intro-template a');if(card)card.href='./intro-card.html?view=icebreaker';}
const status=document.getElementById('activity-status');
function updateView(focus=false){
  const key=!iceOnly&&location.hash==='#practice'?'practice':'icebreaker';
  for(const p of document.querySelectorAll('.pane'))p.hidden=p.id!==key;
  for(const a of document.querySelectorAll('.tabs a')){if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  if(focus)document.querySelector('#'+key+' h1').focus();
}
function read(id){
  const e=document.getElementById(id);
  if(id==='combined-intro-prompt'){
    const fields=[['캐릭터 특징','ice-character-features'],['그림 스타일','ice-poster-style']];
    return [e.textContent.trim(),...fields.flatMap(([label,key])=>{
      const value=document.getElementById(key)?.value.trim();
      return value?[label+': '+value]:[];
    })].join('\n\n');
  }
  return e.value!==undefined?e.value:e.textContent.trim();
}
function feedback(button,message){status.textContent=message;let msg=button.parentElement.querySelector('.copy-note');if(!msg){msg=document.createElement('span');msg.className='copy-note';button.parentElement.append(msg);}msg.textContent=message;}
document.addEventListener('click',async e=>{
  const home=e.target.closest('[data-home]');
  if(home&&window.parent!==window&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();window.parent.postMessage('phycom-home',location.origin);return;}
  const copy=e.target.closest('[data-copy]'),save=e.target.closest('[data-save]');
  if(copy){const id=copy.dataset.copy;try{await navigator.clipboard.writeText(read(id));feedback(copy,'복사했어요.');}catch{const fallback=id==='combined-intro-prompt'&&document.getElementById('ice-copy-fallback');if(fallback){fallback.value=read(id);fallback.hidden=false;fallback.focus();fallback.select();feedback(copy,'전체 프롬프트를 선택했어요. 복사 단축키를 눌러 주세요.');return;}const node=document.getElementById(id);if(node.select){node.focus();node.select();}else{const sel=getSelection(),range=document.createRange();range.selectNodeContents(node);sel.removeAllRanges();sel.addRange(range);}feedback(copy,'텍스트를 선택했어요. 복사 단축키를 눌러 주세요.');}}
  if(save){const url=URL.createObjectURL(new Blob([read(save.dataset.save)+'\n'],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=save.dataset.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);feedback(save,'텍스트 파일을 저장했어요.');}
});
window.addEventListener('hashchange',()=>updateView(true));updateView();
