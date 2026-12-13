'use strict';
const $=id=>document.getElementById(id);
const all=window.workshopGroups;
const selected=new URLSearchParams(location.search).get('group');
const group=all.find(g=>String(g.n)===selected);
const el=(tag,value)=>{const n=document.createElement(tag);if(value)n.textContent=value;return n};
if(!group){
 for(const g of all){const a=el('a',g.n+'모둠 · '+g.devices);a.className='button';a.href='?group='+g.n;$('groups').append(a)}
}else{run(group)}
function run(g){
 const storageGroup=g.storageGroup??g.n;
 const key='training-261211-group-record-'+storageGroup, record=$('record'), inputs=[...record.querySelectorAll('textarea')];
 $('picker').hidden=true;$('book').hidden=false;
 document.body.classList.add('workspace-active');
 document.querySelector('.hero').append(document.querySelector('.workshop-tabs'));
 $('title').textContent=g.n+'모둠 실습 공간';document.title=$('title').textContent+' | 12월 11일 연수';
 $('group-type').textContent=g.type+' · '+g.size+'명';
 $('devices').textContent=g.devices;
 const appModule=g.app.replace(/ \([^)]*\)$/,'');
 $('assigned').textContent='응용: '+g.app+' · 연결·조합: '+g.devices+' 함께 사용'+(g.project?' · 목표 프로젝트: '+g.project:'');
 $('next-label').textContent=g.project?'최종 프로젝트에서 다시 쓸 블록':'이 조합으로 풀고 싶은 새 문제';
 const tabs=[$('record-tab')], recordPanel=$('record-panel'),labPanel=$('lab-panel'), lab=$('lab-frame');
 const scopes=[
  null,
  {examples:true,label:'교과서 예제'},
  {mode:'bridge',module:appModule,label:appModule+' 응용 코드'},
  {mode:'application',label:g.devices+' 연결·조합 코드'}
 ];
 for(const [index,scope] of scopes.entries()){
  if(!scope)continue;
  const tab=el('button',scope.label);
  tab.id='code-tab-'+index;tab.type='button';tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls','lab-panel');tab.setAttribute('aria-selected','false');tab.tabIndex=-1;
  document.querySelector('.workshop-tabs').append(tab);tabs.push(tab);
 }
 let activeScope=0, tabRequest=0, latestCodeScope=new URLSearchParams(location.search).get('from')==='application'?3:2;
 async function showPanel(index,focus=false){
  const request=++tabRequest;
  if(index&&activeScope&&index!==activeScope){
   let saved;
   try{saved=await lab.contentWindow?.WorkshopSaveBeforeSwitch?.();}
   catch{saved=false;}
   if(request!==tabRequest)return;
   if(saved===false){
    alert('현재 코드를 자동 저장하지 못해 탭을 바꾸지 않았어요. 기존 코드 탭에서 작품을 .ent 파일로 저장해 주세요.');
    if(focus)tabs.find(tab=>tab.getAttribute('aria-selected')==='true')?.focus({preventScroll:true});
    return;
   }
  }
  for(const [i,tab] of tabs.entries()){
   tab.setAttribute('aria-selected',String(i===index));
   tab.tabIndex=i===index?0:-1;
  }
  recordPanel.hidden=index!==0;
  labPanel.hidden=index===0;
  if(index){
   const tab=tabs[index], scope=scopes[index];
   labPanel.setAttribute('aria-labelledby',tab.id);
   lab.title=scope.label;
   if(activeScope!==index){
    if(!scope.examples)latestCodeScope=index;
    const url=new URL(scope.examples?'./textbook-practice.html':'./entry-native.html',location.href);
    url.search=new URLSearchParams({group:String(g.n),mode:scope.examples?scopes[latestCodeScope].mode:scope.mode,embedded:'1',workspace:'1'});
    if(scope.module)url.searchParams.set('module',scope.module);
    activeScope=index;lab.src=url.href;
   }else requestAnimationFrame(()=>{
    try{lab.contentWindow.dispatchEvent(new lab.contentWindow.Event('resize'));}catch{}
   });
  }
  if(focus)tabs[index].focus({preventScroll:true});
 }
 const initialTab=new URLSearchParams(location.search).get('tab');
 const tabRoutes={examples:1,module:2,combined:3};
 if(Object.hasOwn(tabRoutes,initialTab))showPanel(tabRoutes[initialTab]);
 window.addEventListener('message', event=>{
  if(event.origin!==location.origin||event.source!==lab.contentWindow||!scopes[activeScope]?.examples||event.data?.type!=='workshop-textbook-copy-ready')return;
  showPanel(latestCodeScope,true);
 });
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>showPanel(i));
  tab.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();
   const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
   showPanel(next,true);
  });
 });
 for(const id of ['slides-top','slides']){
  const link=$(id);link.href=g.slides;link.setAttribute('aria-label',g.n+'모둠 발표 슬라이드 열기');link.hidden=false;
 }
 $('slides').textContent=g.n+'모둠 발표 슬라이드 열기';
 try{
  const data=JSON.parse(localStorage.getItem(key)||'{}');
  for(const e of inputs)if(typeof data[e.name]==='string')e.value=data[e.name].slice(0,2500);
 }catch{$('status').textContent='기존 기록을 읽지 못했어요.'}
 function fields(){return Object.fromEntries(inputs.map(e=>[e.name,e.value]))}
 function persist(){try{localStorage.setItem(key,JSON.stringify(fields()));$('status').textContent='이 브라우저에 저장했어요.'}catch{$('status').textContent='자동 저장에 실패했어요. 텍스트 파일로 기록을 받아 주세요.'}}
 record.addEventListener('input',event=>{if(event.target.tagName==='TEXTAREA')persist()});
 record.addEventListener('submit',e=>e.preventDefault());
 const defaults={'appSituation':'새 상황','midSituation':'① 문제 발견','shareExtend':'⑥ 공유·확장','appTransfer':'이 과제에서 기르는 힘','midTransfer':'이 과제에서 기르는 힘','appProblem':'학생에게 제시할 과제 문항','appFlow':'입력 → 판단·변환 → 출력','appChanges':'유지·변경할 블록','midProblem':'② 문제 구조화 · 과제 문항','midFlow':'③ 컴퓨팅 설계 · 입력 → 판단·변환 → 출력','midChanges':'④ 구현 · 블록과 추가 기능','nextProject':$('next-label').textContent,'test':'⑤ 테스트 · 예상과 실행 결과','improvement':'⑤ 개선 · 수정 내용과 이유'};
 const promptKeys=prefix=>[1,2,3,4].flatMap(step=>[['Mode','문제 해결 단계 · 교수·학습 방식'],['Code','코드·블록'],['Question','교사 발문'],['Aid','예상 학생 답변'],['Explain','설명 방법']].map(([field,label])=>{
  const key=prefix+'Teach'+step+field;defaults[key]=step+'단계 '+label;return key;
 }));
 const sections={app:['appSituation','appProblem','appFlow','appChanges','appTransfer',...promptKeys('app')],mid:['midSituation','midProblem','midFlow','midChanges','nextProject','midTransfer',...promptKeys('mid')],review:['test','improvement','shareExtend']};
 async function copyString(text,status){
  if(!text.trim()){status.textContent='아직 입력한 내용이 없어요.';return}
  try{await navigator.clipboard.writeText(text);$('clipboard-fallback').hidden=true;status.textContent='복사했어요.'}
  catch{const t=$('clipboard-fallback');t.hidden=false;t.value=text;t.focus();t.select();status.textContent='선택된 텍스트를 복사해 주세요.'}
 }
 for(const button of record.querySelectorAll('[data-copy-section]')){
  button.addEventListener('click',()=>{
   const v=fields(), keys=sections[button.dataset.copySection];
   const text=keys.filter(k=>v[k]?.trim()).map(k=>defaults[k]+'\n'+v[k].trim()).join('\n\n');
   copyString(text,button.parentElement.querySelector('[role=status]'));
  });
 }
 for(const input of inputs){
  const label=input.parentElement, wrapper=el('div'), header=el('div');
  wrapper.className='record-copy-field'; if(label.classList.contains('full'))wrapper.classList.add('full');
  header.className='record-field-heading';
  label.before(wrapper);wrapper.append(header);
  input.id='field-'+input.name;label.htmlFor=input.id;header.append(label);
  const index=Object.values(sections).find(keys=>keys.includes(input.name))?.indexOf(input.name);
  if(index>=0&&!/^[①②③④⑤⑥]/.test(label.textContent.trim())&&!input.closest('.record-prompt-area')){const questionNumber=el('span',String(index+1));questionNumber.className='record-field-number';questionNumber.setAttribute('aria-hidden','true');header.prepend(questionNumber)}
  const button=el('button','복사');button.type='button';button.className='copy-field';
  button.setAttribute('aria-label',defaults[input.name]+' 복사');
  const feedback=el('small');feedback.className='field-copy-feedback';feedback.setAttribute('role','status');
  header.append(button,feedback);wrapper.append(input);
  button.onclick=()=>copyString(input.value,feedback);
 }
 async function pngFile(file){
  if(file.type==='image/png')return file;
  const bitmap=await createImageBitmap(file);
  try{
   const canvas=el('canvas'),scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
   canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
   return await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(Error('PNG')), 'image/png'));
  }finally{bitmap.close()}
 }
 async function copyImage(file,status=$('media-status')){
  try{
   await navigator.clipboard.write([new ClipboardItem({'image/png':pngFile(file)})]);
   status.textContent='이미지를 복사했어요. 슬라이드에 붙여 넣으세요.';
  }catch{status.textContent='이 브라우저에서는 이미지를 복사할 수 없어요. 파일 받기를 이용해 주세요.'}
 }
 let media=[], objectUrls=[], adding=false;
 const slotViews=new Map();
 function asText(){
  const v=fields();
  const chunk=(head,keys)=>[head,...keys.map(k=>defaults[k]+': '+(v[k].trim()||'(미작성)'))].join('\n');
  return [g.n+'모둠 · '+g.type,g.devices,chunk('1. 응용 과제',sections.app),chunk('2. 연결·조합 과제',sections.mid),chunk('3. 검토·수정',sections.review),...(media.length?['첨부 파일: '+media.map(m=>(m.slot?(m.slot.startsWith('app')?'응용 ':'연결·조합 ')+m.slot.slice(-1)+'단계 코드 캡처 · ':'')+m.name).join(', ')]:[])].join('\n\n')+'\n';
 }
 function save(blob,name){const url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 $('download').onclick=()=>{save(new Blob([asText()],{type:'text/plain;charset=utf-8'}),g.n+'모둠-과제기록.txt');$('status').textContent='텍스트를 저장했어요. 첨부는 각각 내려받을 수 있어요.'};
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText(asText());$('clipboard-fallback').hidden=true;$('status').textContent='발표용 기록을 복사했어요.'}catch{const t=$('clipboard-fallback');t.hidden=false;t.value=asText();t.focus();t.select();$('status').textContent='선택한 텍스트를 복사해 주세요.'}};
 // Build a printable snapshot of only this browser's record, without sending it anywhere.
 const pdfButton=el('button','PDF로 저장');pdfButton.type='button';
 $('download').before(pdfButton);
 let printSnapshot;
 pdfButton.onclick=async()=>{
  if(adding){$('status').textContent='첨부 저장이 끝난 뒤 PDF로 저장해 주세요.';return}
  pdfButton.disabled=true;
  printSnapshot?.();
  const urls=[], report=el('article'), sheet=el('style'), previousTitle=document.title;
  report.id='record-print';sheet.textContent=`
    #record-print{display:none}
    @page{size:A4;margin:14mm 15mm}
    @media print{
      html,body{background:white!important;color:#183253!important;min-height:0!important;height:auto!important;padding:0!important;overflow:visible!important}
      body.record-printing>:not(#record-print){display:none!important}
      #record-print{display:block!important;font-size:10.5pt;line-height:1.47;print-color-adjust:exact;-webkit-print-color-adjust:exact}
      #record-print .hero{display:block;margin:0 0 10pt;padding:10pt 14pt;break-inside:avoid}
      #record-print .hero h1{font-size:20pt;margin:2pt 0}
      #record-print .hero p{margin:0}
      #record-print .card{margin:0 0 10pt;padding:10pt 12pt;border:1px solid #cbd9e9;box-shadow:none}
      #record-print .section-title,#record-print legend,#record-print h3,#record-print .record-field-heading{break-after:avoid}
      #record-print :is(.fields,.record-prompt-fields,.review-layout,.media){display:block}
      #record-print .record-copy-field:not(.print-long){break-inside:avoid}
      #record-print .record-prompt-step:not(:has(.print-long)){break-inside:avoid}
      #record-print .record-prompt-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7pt}
      #record-print .record-code-image{padding:4pt;margin-bottom:4pt;background:#fff}
      #record-print .record-code-image img{width:100%;height:auto;max-height:85mm;object-fit:contain}
      #record-print .record-code-image .print-empty{font-size:.85em;margin:0}
      #record-print :is(.record-copy-field,.record-prompt-step){margin:0 0 6pt;min-width:0}
      #record-print .record-prompt-area{padding:8pt;margin:7pt 0 0}
      #record-print .record-field-heading{padding:0;margin:0 0 2pt}
      #record-print .print-answer{margin:0;padding:4pt 7pt;border:1px solid #cbd9e9;border-radius:5pt;white-space:pre-wrap;overflow-wrap:anywhere;orphans:2;widows:2}
      #record-print .print-empty{color:#64748b}
      #record-print .media{padding:0;list-style:none;margin:0}
      #record-print .media li{height:auto;margin:8pt 0;break-inside:avoid;padding:6pt}
      #record-print .media img{display:block;width:auto;height:auto;max-width:100%;max-height:175mm;object-fit:contain;margin:0 auto}
      #record-print .media p{margin:4pt 0 0;overflow-wrap:anywhere}
    }`;
  const cleanup=()=>{window.removeEventListener('afterprint',cleanup);for(const u of urls)URL.revokeObjectURL(u);sheet.remove();report.remove();document.body.classList.remove('record-printing');document.title=previousTitle;printSnapshot=null};
  printSnapshot=cleanup;
  try{
   const savedMedia=await txn('readonly',s=>s.index('group').getAll(storageGroup)).catch(()=>null);
   const header=el('header');header.className='hero';header.append(el('p','12월 11일 피지컬 컴퓨팅 연수 · 2부 · '+g.type),el('h1',g.n+'모둠 과제 기록장'),el('p',g.devices));
   report.append(header);
   const clone=record.cloneNode(true);
   for(const step of clone.querySelectorAll('[data-extra-prompt]')){
    const key=step.querySelector('[data-capture-slot]')?.dataset.captureSlot;
    if(!savedMedia?.some(m=>m.slot===key)&&![...step.querySelectorAll('textarea')].some(field=>record.elements.namedItem(field.name)?.value.trim()))step.remove();
   }
   clone.querySelectorAll('textarea').forEach(field=>{
    const value=record.elements.namedItem(field.name)?.value.trim();const answer=el('p',value||'미작성');
    if(value&&(value.length>200||value.split('\n').length>5))field.closest('.record-copy-field')?.classList.add('print-long');
    answer.className='print-answer'+(value?'':' print-empty');field.replaceWith(answer);
   });
   clone.querySelectorAll('button,.finish,.record-prompt-example,.field-copy-feedback,.section-copy-feedback,input,label.file,[role=status],#paste,.hint,.media .buttons,[hidden]').forEach(n=>n.remove());
   for(const slot of clone.querySelectorAll('[data-capture-slot]')){
    const file=savedMedia?.find(m=>m.slot===slot.dataset.captureSlot);
    slot.replaceChildren();
    if(file){
     const img=el('img');img.alt='코드 캡처: '+file.name;
     const u=URL.createObjectURL(file.file);urls.push(u);img.src=u;
     try{await img.decode();slot.append(img)}catch{slot.append(el('p','코드 캡처를 불러오지 못했어요.'))}
    }else{const empty=el('p','코드 캡처 없음');empty.className='print-empty';slot.append(empty);}
   }
   const attachments=clone.querySelector('#media');
   if(attachments){
    attachments.replaceChildren();
    const files=savedMedia?.filter(m=>!m.slot).sort((a,b)=>a.time-b.time);
    if(!files?.length)attachments.append(el('li',files?'첨부 없음':'브라우저에서 저장된 첨부를 읽지 못했어요.'));
    else for(const file of files){
     const item=el('li');
     if(file.type.startsWith('image/')){
      const img=el('img');img.alt=file.name;
      const u=URL.createObjectURL(file.file);urls.push(u);img.src=u;
      try{await img.decode();item.append(img)}catch{item.append(el('p','이미지를 불러오지 못했어요.'))}
     }
     item.append(el('p',file.name+(file.type.startsWith('video/')?' (영상은 별도 파일)':'')));
     attachments.append(item);
    }
   }
   clone.querySelectorAll('[id],[for]').forEach(n=>{n.removeAttribute('id');n.removeAttribute('for')});
   report.append(...clone.childNodes);
   document.head.append(sheet);document.body.append(report);
   document.body.classList.add('record-printing');document.title=g.n+'모둠-과제기록장';
   window.addEventListener('afterprint',cleanup,{once:true});
   $('status').textContent='인쇄 창에서 대상을 ‘PDF로 저장’으로 선택해 주세요.';
   window.print();
  }catch{cleanup();$('status').textContent='PDF 인쇄 화면을 열지 못했어요. 다시 시도해 주세요.'}
  finally{pdfButton.disabled=false;}
 };
 let db;
 function openDb(){
  if(!db)db=new Promise((resolve,reject)=>{const req=indexedDB.open('training-record-261211',1);req.onupgradeneeded=()=>{const s=req.result.createObjectStore('attachments',{keyPath:'id'});s.createIndex('group','group')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('첨부 저장소가 사용 중이에요.'));});return db;
 }
 async function txn(mode,fn){
  const d=await openDb();
  return new Promise((resolve,reject)=>{const t=d.transaction('attachments',mode),r=fn(t.objectStore('attachments'));t.oncomplete=()=>resolve(r?.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});
 }
 async function loadMedia(){media=await txn('readonly',s=>s.index('group').getAll(storageGroup));media.sort((a,b)=>a.time-b.time);render()}
 function render(){
  for(const url of objectUrls)URL.revokeObjectURL(url);objectUrls=[];
  $('media').replaceChildren();
  for(const [slot,view] of slotViews){
   const m=media.find(file=>file.slot===slot);
   view.preview.hidden=!m;view.controls.hidden=!m;view.hint.hidden=!!m;
   if(m){const u=URL.createObjectURL(m.file);objectUrls.push(u);view.preview.src=u;view.download.href=u;view.download.download=m.name;view.preview.alt=m.name;view.choose.textContent='캡처 바꾸기';}
   else{view.preview.removeAttribute('src');view.download.removeAttribute('href');view.preview.alt='';view.choose.textContent='캡처 선택';}
  }
  for(const m of media.filter(file=>!file.slot)){
   const li=el('li'), me=el(m.type.startsWith('video/')?'video':'img'),url=URL.createObjectURL(m.file);objectUrls.push(url);
   me.src=url;
   if(me.tagName==='VIDEO'){me.preload='metadata';me.controls=true;me.playsInline=true}else{me.alt=m.name;me.loading='lazy'}
   const a=el('a','파일 받기');a.href=url;a.download=m.name;a.className='button';
   const del=el('button','첨부 삭제');del.type='button';del.addEventListener('click',async()=>{if(!confirm(m.name+' 첨부를 지울까요?'))return;try{await txn('readwrite',s=>s.delete(m.id));await loadMedia();$('media-status').textContent='첨부를 삭제했어요.'}catch{$('media-status').textContent='첨부를 삭제하지 못했어요.'}});
   const buttons=el('div');buttons.className='buttons';
   if(me.tagName==='IMG'){const copy=el('button','이미지 복사');copy.type='button';copy.onclick=()=>copyImage(m.file);buttons.append(copy);}
   buttons.append(a,del);li.append(me,el('p',m.name),buttons);$('media').append(li);
  }
 }
 const mime=/^(image\/(png|jpeg|webp)|video\/(mp4|webm))$/;
 async function addFiles(files){
  if(!files.length)return;
  if(adding){$('media-status').textContent='첨부 저장이 끝나면 다시 시도해 주세요.';return}
  adding=true;$('upload').disabled=true;const notes=[];
  try{
   await loadMedia();
   let left=Math.max(0,6-media.filter(m=>!m.slot).length);
   for(const file of files){
    if(!left){notes.push('첨부는 모둠당 최대 6개예요.');break}
    if(!mime.test(file.type)||!file.size||file.size>20*1024*1024){notes.push('지원하는 형식의 20MB 이하 파일만 첨부할 수 있어요.');continue}
    const name=(file.name||'캡처.'+file.type.split('/')[1]).slice(0,150);
    await txn('readwrite',s=>s.add({id:crypto.randomUUID(),group:storageGroup,name,type:file.type,time:Date.now(),file}));left--;
   }
   $('media-status').textContent=notes.length?[...new Set(notes)].join(' '):'이 브라우저에 첨부를 저장했어요.';
   await loadMedia();
  }catch{$('media-status').textContent='첨부를 저장하지 못했어요. 브라우저의 저장 공간이나 설정을 확인해 주세요.'}
  finally{adding=false;$('upload').disabled=false;}
 }
 $('upload').addEventListener('change',e=>{const files=[...e.target.files];e.target.value='';addFiles(files)});
 $('paste').addEventListener('paste',e=>{const files=[...e.clipboardData.items].filter(i=>i.kind==='file'&&i.type.startsWith('image/')).map(i=>i.getAsFile()).filter(Boolean);if(files.length){e.preventDefault();addFiles(files)}else $('media-status').textContent='클립보드에 이미지가 없어요. 캡처를 다시 복사하거나 파일로 첨부해 주세요.'});
 for(const zone of record.querySelectorAll('[data-capture-slot]')){
  const slot=zone.dataset.captureSlot,id=storageGroup+':code-capture:'+slot;
  const label=el('strong','코드 캡처'),hint=el('p','여기를 클릭한 뒤 캡처 이미지를 붙여 넣거나 파일을 고르세요.');hint.className='record-capture-hint';
  const input=el('input');input.type='file';input.hidden=true;input.accept='image/png,image/jpeg,image/webp';
  const choose=el('button','캡처 선택');choose.type='button';choose.onclick=()=>input.click();
  choose.setAttribute('aria-label',defaults[slot+'Code']+' 캡처 선택');
  const preview=el('img');preview.loading='lazy';preview.hidden=true;
  const insert=el('div');insert.className='record-capture-insert';insert.append(choose);
  const controls=el('span');controls.className='record-capture-controls';controls.hidden=true;
  const download=el('a','파일 받기');
  const copy=el('button','복사');copy.type='button';
  const remove=el('button','삭제');remove.type='button';
  controls.append(copy,download,remove);insert.append(controls);
  const note=el('small');note.setAttribute('role','status');
  zone.tabIndex=0;zone.setAttribute('aria-label',defaults[slot+'Code']+' 이미지 붙여넣기');
  zone.append(label,hint,preview,insert,input,note);slotViews.set(slot,{preview,controls,hint,download,choose});
  async function setCapture(file){
   if(!file)return;
   if(!/^image\/(png|jpeg|webp)$/.test(file.type)||!file.size||file.size>20*1024*1024){note.textContent='20MB 이하의 PNG·JPG·WebP 이미지로 넣어 주세요.';return;}
   if(adding)return;
   adding=true;choose.disabled=true;
   try{
    const name=(file.name||slot+'-캡처.'+file.type.split('/')[1]).slice(0,150);
    await txn('readwrite',store=>store.put({id,slot,group:storageGroup,name,type:file.type,time:Date.now(),file}));await loadMedia();note.textContent='이 단계에 저장했어요.';
   }catch{note.textContent='이 브라우저에 캡처를 저장하지 못했어요.';}finally{adding=false;choose.disabled=false;}
  }
  input.addEventListener('change',()=>{const file=input.files?.[0];input.value='';setCapture(file);});
  zone.addEventListener('click',event=>{if(!event.target.closest('button,a,input'))zone.focus({preventScroll:true});});
  zone.addEventListener('paste',event=>{
   event.preventDefault();
   const item=[...(event.clipboardData?.items||[])].find(i=>i.kind==='file'&&i.type.startsWith('image/'));
   if(item)setCapture(item.getAsFile());else note.textContent='붙여 넣을 이미지가 없어요.';
  });
  copy.onclick=()=>{const m=media.find(file=>file.slot===slot);if(m)copyImage(m.file,note);};
  remove.onclick=async()=>{
   if(!confirm('이 단계의 코드 캡처를 삭제할까요?'))return;
   try{await txn('readwrite',store=>store.delete(id));await loadMedia();note.textContent='이 단계의 캡처를 삭제했어요.';}catch{note.textContent='삭제하지 못했어요.';}
  };
 }
 loadMedia().catch(()=>{$('media-status').textContent='이 브라우저에서 첨부 저장을 사용할 수 없어요. 텍스트 기록은 사용할 수 있어요.'});
}
