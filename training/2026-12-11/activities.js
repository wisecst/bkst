'use strict';
const boardUrl = ''; // Set to the verified 12/11 board URL after the owner grants access.
const status=document.getElementById('activity-status');
function updateView(focus=false){
  const key=location.hash==='#practice'?'practice':'icebreaker';
  for(const p of document.querySelectorAll('.pane'))p.hidden=p.id!==key;
  for(const a of document.querySelectorAll('.tabs a')){if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  if(focus)document.querySelector('#'+key+' h1').focus();
}
function read(id){const e=document.getElementById(id);return e.value!==undefined?e.value:e.textContent.trim();}
function feedback(button,message){status.textContent=message;let msg=button.parentElement.querySelector('.copy-note');if(!msg){msg=document.createElement('span');msg.className='copy-note';button.parentElement.append(msg);}msg.textContent=message;}
document.addEventListener('click',async e=>{
  const home=e.target.closest('[data-home]');
  if(home&&window.parent!==window&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();window.parent.postMessage('phycom-home',location.origin);return;}
  const copy=e.target.closest('[data-copy]'),save=e.target.closest('[data-save]');
  if(copy){const id=copy.dataset.copy;try{await navigator.clipboard.writeText(read(id));feedback(copy,'복사했어요.');}catch{const node=document.getElementById(id);if(node.select){node.focus();node.select();}else{const sel=getSelection(),range=document.createRange();range.selectNodeContents(node);sel.removeAllRanges();sel.addRange(range);}feedback(copy,'텍스트를 선택했어요. 복사 단축키를 눌러 주세요.');}}
  if(save){const url=URL.createObjectURL(new Blob([read(save.dataset.save)+'\n'],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download=save.dataset.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);feedback(save,'텍스트 파일을 저장했어요.');}
});
if(boardUrl){for(const p of document.querySelectorAll('[data-padlet-status]')){const a=document.createElement('a');a.href=boardUrl;a.target='_blank';a.rel='noopener';a.className='button';a.textContent='12월 11일 패들렛에 올리기';p.replaceChildren(a);}}
window.addEventListener('hashchange',()=>updateView(true));updateView();
