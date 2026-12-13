(()=>{
'use strict';
const byId=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const n=Number(params.get('group'));
if(params.get('embedded')==='1'){
  document.body.classList.add('entry-lab-embedded');
  const back=document.querySelector('#workshop-bar>a');if(back)back.hidden=true;
}
const examplePreview=params.get('examplePreview')==='1';
const textbookPractice=document.body.dataset.textbookPractice==='true';
const fullCatalog=params.get('catalog')==='all'||document.body.dataset.teacherCatalog==='true';
const extraModules=['조이스틱','7세그먼트','네오픽셀','인공지능 예제','인공지능 프로젝트'];
const physicalProjectModules=[
 ['초음파 센서','LED','수동버저'],
 ['가변저항','초음파 센서','서보모터','수동버저'],
 ['초음파 센서','LED','LCD'],
 ['빛 센서','버튼','DC 모터','LED']
];
const group=Number.isInteger(n)&&n>=1&&n<=8?n:1;
const modeKey=params.get('mode')==='application'?'application':'bridge';
const mode=modeKey==='application'?'연결·조합 과제':'응용 과제';
const assignment=window.workshopGroups.find(g=>g.n===group);
const selectedModule=assignment.app.split(' (')[0],assigned=assignment.devices.split(' + ');
const previewModule=params.get('exampleModule');
const projectDemo=Number(params.get('projectDemo'));
const allKnownModules=[...new Set([...workshopGroups.flatMap(g=>g.devices.split(' + ')),...extraModules])];
const testModules=previewModule==='프로젝트'?physicalProjectModules[projectDemo]||[]:allKnownModules.includes(previewModule)?[previewModule]:[];
const activeModules=examplePreview&&fullCatalog?testModules:examplePreview&&previewModule==='프로젝트'?assigned:examplePreview&&assigned.includes(previewModule)?[previewModule]:modeKey==='application'?assigned:[selectedModule];
const circuitKey=examplePreview?params.get('exampleCircuit'):null;
const circuitLeds=Object.keys(window.EntryWorkshopSimulator?.ledCircuit(circuitKey)||{});
const previewModules=circuitLeds.length?[...activeModules.filter(name=>name!=='LED'),...circuitLeds]:activeModules;
const groupModule=previewModules.join(' + ');
const draftPrefix='bkst-20261211-entry-native:'+(assignment?.storageGroup??group)+':';
const exampleCopyKey=draftPrefix+'example-copy:'+modeKey;
const draftKey=draftPrefix+'v2:'+modeKey+(modeKey==='bridge'?':'+selectedModule:'');
// Prior releases saved the single module under application and the combination under bridge.
const legacyKey=modeKey==='application'?draftPrefix+'bridge':
  draftPrefix+'application';
let binding,mediaKey,pendingImport,skipAutosave=false;
const notes=Object.fromEntries([...document.querySelectorAll('[data-record]')].map(el=>[el.dataset.record,el]));
function readDraft(){if(examplePreview)return {};try{return JSON.parse(sessionStorage.getItem(draftKey)||(legacyKey&&sessionStorage.getItem(legacyKey)))||{};}catch{return {};}}
function remember(){
  if(examplePreview)return true;
  if(skipAutosave)return false;
  try{
    // Entry.exportProject() stops the native engine. Save the editable project
    // only while stopped; a running simulation must never be interrupted by autosave.
    const project=Entry.engine?.isState('stop')?Entry.exportProject():readDraft().project;
    if(project){binding?.detach(project);remapMedia(project,true)}
    sessionStorage.setItem(draftKey,JSON.stringify({project,mediaKey,records:Object.fromEntries(Object.entries(notes).map(([k,v])=>[k,v.value]))}));
    return true;
  }catch{return false;}
}
function projectSummary(){
  const project=Entry.exportProject();
  return JSON.stringify({variables:project.variables||[],objects:project.objects.map(o=>({name:o.name,script:typeof o.script==='string'?JSON.parse(o.script):o.script}))});
}
async function copyText(t){
  const info=byId('record-info');
  try{await navigator.clipboard.writeText(t);info.textContent='복사했어요.';}
  catch{const f=byId('copy-fallback');f.hidden=false;f.value=t;f.select();info.textContent='텍스트를 선택했어요. 복사 단축키를 눌러 주세요.';}
}
function connectRecordActions(){
  Object.values(notes).forEach(n=>n.addEventListener('input',remember));
  byId('snapshot').onclick=()=>{if(notes.before.value&&!window.confirm('첫 조합 기록을 바꿀까요?'))return;notes.before.value=projectSummary();remember();byId('record-info').textContent='첫 조합을 기록했어요.';};
  byId('ai-copy').onclick=()=>copyText('엔트리 프로젝트의 실제 블록 조합을 검토해 줘. 아이디어를 대신 만들지 말고 누락된 조건, 입력 경계값, 학생이 하기 쉬운 실수와 질문을 짚어 줘. 가상 실행 결과는 기록된 것만 사용해 줘.\n장치: '+groupModule+'\n'+projectSummary());
  byId('record-copy').onclick=()=>copyText(group+'모둠 · '+mode+' · '+groupModule+'\n\n'+[...document.querySelectorAll('[data-record]')].map(e=>e.parentElement.firstChild.textContent+'\n'+(e.value||'미기록')).join('\n\n')+'\n\n현재 조합\n'+projectSummary());
}
const mediaPath='./bower_components/entry-js/images/media/';
const mediaWeb='https://playentry.org/lib/entry-js/images/media/';
const mediaLocal=new URL('./entry-media/',location.href).href;
const isDefaultCostume=name=>/^entrybot[12]\.svg$/.test(name);
function remapMedia(project,forExport=false){
  for(const o of project.objects)for(const item of [...(o.sprite?.pictures||[]),...(o.sprite?.sounds||[])])for(const key of ['fileurl','thumbUrl','path']){
    const url=item[key];if(typeof url!=='string')continue;
    const prefix=[mediaPath,mediaWeb,mediaLocal].find(base=>url.startsWith(base));
    if(!prefix)continue;
    const name=url.slice(prefix.length);
    item[key]=(forExport?mediaPath:isDefaultCostume(name)?mediaLocal:mediaWeb)+name;
  }
}
const runtimeOptions={modalContainer:document.body,type:'workspace',libDir:'https://playentry.org/lib',entryDir:'/entry-js',baseUrl:'https://playentry.org',fonts:[],hardwareEnable:false,objectaddable:true,objectdeletable:true,exportObjectEnable:false,sceneEditable:true,soundeditable:true,pictureeditable:true,backpackDisable:true,aiLearningEnable:false};
const spriteArt=(w,h,art)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+art+'</svg>';
const objectSamples=[
  ['방향 화살표',false,110,74,'<path d="M5 25h56V7l44 30-44 30V49H5Z" fill="#26b586" stroke="#126450" stroke-width="5" stroke-linejoin="round"/>'],
  ['경고등',false,90,90,'<path d="M21 64V40a24 24 0 1 1 48 0v24" fill="#fa665b" stroke="#a72a32" stroke-width="5"/><path d="M31 41a14 14 0 0 1 12-14" fill="none" stroke="#ffd1ce" stroke-width="5" stroke-linecap="round"/><rect x="13" y="61" width="64" height="17" rx="5" fill="#293752"/>'],
  ['초록 들판',true,480,270,'<path fill="#c6ebff" d="M0 0h480v270H0z"/><circle cx="391" cy="61" r="29" fill="#ffdc78"/><path fill="#8bd4a3" d="M0 178Q118 95 255 172T480 137v133H0z"/><path fill="#65b687" d="M0 209q119-14 241-34T480 204v66H0z"/>'],
  ['실습실 배경',true,480,270,'<path fill="#eef7fa" d="M0 0h480v270H0z"/><rect x="141" y="34" width="198" height="94" rx="9" fill="#c2e6f2" stroke="#8bbccc" stroke-width="5"/><path d="M240 34v94m-99-47h198" stroke="#8bbccc" stroke-width="5"/><path fill="#d1ddeb" d="M0 197h480v73H0z"/><path d="M0 197h480" stroke="#b8cade" stroke-width="4"/>'],
];
function setupObjectPicker(){
  const dialog=document.createElement('dialog');
  dialog.id='workshop-object-dialog';
  dialog.setAttribute('aria-labelledby','workshop-object-title');
  dialog.innerHTML='<header class="entry-picker-header"><button type="button" data-close aria-label="닫기">×</button><h2 id="workshop-object-title">오브젝트 추가하기</h2><button type="button" data-confirm>추가하기</button></header><div data-picker-body></div><p id="workshop-object-status" role="status"></p>';
  document.body.append(dialog);
  const status=dialog.querySelector('[role=status]');
  async function addGraphic(name,isBackground,blob,width,height,asPicture=false){
    return addCatalogObject({name,isBackground,pictures:[{name,blob,width,height}],sounds:[]},asPicture);
  }
  async function addCatalogObject({name,isBackground,pictures,sounds=[]},asPicture=false){
    if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
    if(!pictures?.length)throw Error('이 오브젝트의 모양 파일이 없어요.');
    const additions=new Map(),old=binding;
    const types={'image/svg+xml':'svg','image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'};
    const media=(kind,blob,ext)=>{
      if(!ext||!blob.size)throw Error('지원하지 않는 모양 또는 소리 형식이에요.');
      const filename=crypto.randomUUID().replaceAll('-',''),path=filename.slice(0,2)+'/'+filename.slice(2,4)+'/'+kind+'/'+filename+'.'+ext;
      additions.set(path,blob);return {id:Entry.generateHash(),filename,fileurl:'/uploads/'+path};
    };
    const costumeModels=pictures.map(({name,blob,width,height})=>{
      const ext=types[blob.type], props=media('image',blob,ext);
      return {...props,name,thumbUrl:props.fileurl,imageType:ext,dimension:{width,height}};
    });
    const soundModels=sounds.map(({name,blob,duration,ext})=>{
      ext=String(ext||'').replace(/^\./,'').toLowerCase();
      if(!['mp3','wav','ogg','m4a'].includes(ext))throw Error('지원하지 않는 소리 형식이에요.');
      return {...media('sound',blob,ext),name,duration,ext:'.'+ext};
    });
    const {width:w,height:h}=costumeModels[0].dimension,pictureId=costumeModels[0].id;
    if(!w||!h)throw Error('그림의 크기를 읽지 못했어요.');
    const size=isBackground?Math.max(480/w,270/h):Math.min(1,120/Math.max(w,h));
    const model={id:Entry.generateHash(),name,script:'[]',objectType:'sprite',rotateMethod:'free',lock:isBackground,
      sprite:{...(isBackground?{category:{main:'background'}}:{}),sounds:soundModels,pictures:costumeModels},
      selectedPictureId:pictureId,entity:{x:0,y:0,regX:w/2,regY:h/2,scaleX:size,scaleY:size,rotation:0,direction:90,width:w,height:h,visible:true}};
    const assets=new Map([...(old?.assets||[]),...additions]);
    if(assets.size>580||[...assets.values()].reduce((total,b)=>total+b.size,0)>13*1024*1024)throw Error('작품에 들어간 모양·소리 파일이 너무 많거나 커요.');
    const addon=await WorkshopEnt.bind({objects:[model]},additions,{strict:true});
    try{
      const key=mediaKey||'v1:'+draftKey+':'+crypto.randomUUID();
      await WorkshopEnt.mediaStore(key,assets);
      if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
      const previous=Entry.container.getCurrentObjects();
      const firstBackdrop=isBackground?previous.findIndex(o=>o.lock&&o.entity?.width*o.entity?.scaleX>=480&&o.entity?.height*o.entity?.scaleY>=270):-1;
      if(asPicture){
        Entry.playground.addPicture(model.sprite.pictures[0],false);
        if(!Entry.exportProject().objects.some(o=>o.sprite.pictures.some(p=>p.id===pictureId)))throw Error('선택한 오브젝트에 모양을 추가하지 못했어요.');
      }else{
        Entry.container.addObject(model,0);
        const current=Entry.container.getCurrentObjects(),index=current.findIndex(o=>o.id===model.id);
        if(index<0)throw Error('오브젝트를 무대에 추가하지 못했어요.');
        if(firstBackdrop>=0&&index>firstBackdrop)Entry.container.moveElement(firstBackdrop,index);
      }
      binding={assets,detach(project){old?.detach(project);addon.detach(project);},release(){old?.release();addon.release();}};
      mediaKey=key;skipAutosave=false;
      byId('workshop-note').textContent=remember()?name+'을(를) 추가했어요.':name+'을(를) 추가했어요. 작업을 보관하려면 .ent로 저장해 주세요.';
    }catch(e){addon.release();throw e;}
  }
  async function perform(make){
    if(pendingImport)return;
    dialog.inert=true;
    status.textContent='무대에 추가하는 중…';
    const operation=(async()=>{
      try{await make();dialog.close();}
      catch(e){status.textContent=e.message||'오브젝트를 추가하지 못했어요.';}
      finally{dialog.inert=false;}
    })();
    pendingImport=operation;
    await operation;
    if(pendingImport===operation)pendingImport=undefined;
  }
  function addText(text,options){
    if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
    const id=Entry.generateHash();
    Entry.container.addObject({id,objectType:'textBox',name:text.slice(0,40),text,options:{...options,font:'20px '+options.font},sprite:{sounds:[],pictures:[]}},0);
    const entity=Entry.container.getCurrentObjects().find(o=>o.id===id)?.entity;
    if(!entity)throw Error('글상자를 추가하지 못했어요.');
    entity.setFontSize(20);entity.setFontType(options.font);
    entity.setFontBold(options.bold);entity.setFontItalic(options.italic);
    entity.setUnderLine(options.underLine);entity.setStrike(options.strike);entity.updateTextbox();
    remember();
  }
  const samples=objectSamples.map(([name,isBackground,w,h,art])=>{
    const svg=spriteArt(w,h,art);
    return {name,isBackground,thumb:'data:image/svg+xml,'+encodeURIComponent(svg),
      add:()=>addGraphic(name,isBackground,new Blob([svg],{type:'image/svg+xml'}),w,h)};
  });
  const picker=window.EntryWorkshopObjects?.mount(dialog,{perform,addCatalogObject,addGraphic,addText,pictureFile,samples});
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('cancel',e=>{if(pendingImport)e.preventDefault();});
  async function pictureFile(f,asPicture=false,isBackground=false){
    
      if(f.size>3*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('3MB 이하의 PNG, JPG, WebP 이미지를 선택해 주세요.');
      const url=URL.createObjectURL(f),img=new Image();
      try{
        img.src=url;await img.decode();
        if(Math.max(img.naturalWidth,img.naturalHeight)>4096)throw Error('가로·세로가 4096픽셀 이하인 그림을 선택해 주세요.');
        const ratio=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw Error('그림을 읽지 못했어요.');
        await addGraphic(f.name.replace(/\.[^.]+$/,'').slice(0,40)||'내 오브젝트',isBackground,blob,canvas.width,canvas.height,asPicture);
      }finally{URL.revokeObjectURL(url);}
  }
  async function soundFile(file) {
    const ext=file.name.split('.').pop().toLowerCase(), types={mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg'};
    if(!types[ext]||file.size>3*1024*1024||!file.size)throw Error('3MB 이하의 MP3, WAV, OGG 파일을 선택해 주세요.');
    const audioContext=new AudioContext();
    let duration;
    try{duration=(await audioContext.decodeAudioData(await file.arrayBuffer())).duration;}finally{await audioContext.close();}
    if(!duration)throw Error('소리 파일을 읽지 못했어요.');
    if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
    const filename=crypto.randomUUID().replaceAll('-',''),path=filename.slice(0,2)+'/'+filename.slice(2,4)+'/sound/'+filename+'.'+ext;
    const blob=new Blob([file],{type:types[ext]}),old=binding;
    const assets=new Map(old?.assets);assets.set(path,blob);
    if(assets.size>580||[...assets.values()].reduce((total,b)=>total+b.size,0)>13*1024*1024)throw Error('작품의 미디어가 너무 크거나 많아요.');
    const model={id:Entry.generateHash(),filename,ext:'.'+ext,fileurl:'/uploads/'+path,name:file.name.replace(/\.[^.]+$/,'').slice(0,40)||'내 소리',duration};
    const addon=await WorkshopEnt.bind({objects:[{sprite:{pictures:[],sounds:[model]}}]},new Map([[path,blob]]),{strict:true});
    try{
      const key=mediaKey||'v1:'+draftKey+':'+crypto.randomUUID();
      await WorkshopEnt.mediaStore(key,assets);
      if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
      Entry.playground.addSound(model,true);
      if(!Entry.exportProject().objects.some(o=>o.sprite.sounds.some(p=>p.id===model.id)))throw Error('선택한 오브젝트에 소리를 추가하지 못했어요.');
      binding={assets,detach(project){old?.detach(project);addon.detach(project);},release(){old?.release();addon.release();}};
      mediaKey=key;remember();
    }catch(e){addon.release();throw e;}
  }
  function setupMediaPicker(eventName,title,accept,handle) {
    const view=document.createElement('dialog');
    view.className='workshop-feature-dialog';
    view.setAttribute('aria-label',title);
    view.innerHTML='<h2></h2><p>내 파일을 선택해 현재 오브젝트에 추가하세요 (3MB 이하).</p><input type="file"><p role="status"></p><button type="button">닫기</button>';
    document.body.append(view);view.querySelector('h2').textContent=title;
    const file=view.querySelector('input'),report=view.querySelector('[role=status]');
    file.accept=accept;
    view.querySelector('button').onclick=()=>{if(!file.disabled)view.close();};
    view.addEventListener('cancel',e=>{if(file.disabled)e.preventDefault();});
    Entry.addEventListener(eventName,()=>{
      if(!pendingImport&&!skipAutosave&&Entry.engine.isState('stop')&&!view.open){report.textContent='';view.showModal();}
    });
    file.onchange=async()=>{
      const selected=file.files[0];file.value='';if(!selected||pendingImport)return;
      file.disabled=true;report.textContent='가져오는 중…';
      const operation=(async()=>{try{await handle(selected);view.close();}catch(e){report.textContent=e.message||'파일을 불러오지 못했어요.';}finally{file.disabled=false;}})();
      pendingImport=operation;await operation;if(pendingImport===operation)pendingImport=undefined;
    };
  }
  setupMediaPicker('openPictureManager','모양 파일 추가하기','image/png,image/jpeg,image/webp',file=>pictureFile(file,true));
  setupMediaPicker('openSoundManager','소리 파일 추가하기','.mp3,.wav,.ogg',soundFile);
  Entry.addEventListener('openSpriteManager',()=>{
    if(!Entry.engine.isState('stop')||dialog.open||pendingImport)return;
    if(skipAutosave){byId('workshop-note').textContent='먼저 기존 .ent 작품을 다시 불러온 뒤 오브젝트를 추가해 주세요.';return;}
    status.textContent='';dialog.showModal();picker?.open();
  });
}
async function start(){
  byId('workshop-group').textContent=group+'모둠 · '+groupModule;
  const go=async task=>{
    if(task===modeKey)return;
    await pendingImport;
    if(!remember()){alert('현재 코드를 자동 저장하지 못했어요. 작품을 .ent 파일로 저장해 주세요.');return;}
    const u=new URL(location.href);u.searchParams.set('group',group);u.searchParams.set('mode',task);
    u.searchParams.delete('module');
    location.assign(u);
  };
  const taskTabs=[...byId('task-tabs').querySelectorAll('[role=tab]')];
  taskTabs.forEach((tab,i)=>{
    const active=tab.dataset.mode===modeKey;
    tab.tabIndex=active?0:-1;tab.setAttribute('aria-selected',String(active));
    tab.onclick=()=>go(tab.dataset.mode);
    tab.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();go(taskTabs[event.key==='Home'?0:event.key==='End'?1:1-i].dataset.mode);
    };
  });
  const ws=byId('workshop-space'),parentTabs=params.get('embedded')==='1'&&params.get('workspace')==='1';
  if(parentTabs||examplePreview)byId('task-tabs').remove();
  else byId('task-tabs').hidden=false;
  if(parentTabs){ws.removeAttribute('role');ws.setAttribute('aria-label',mode+' · '+groupModule);}
  else ws.setAttribute('aria-labelledby',modeKey+'-task');
  const draft=readDraft();for(const [k,el] of Object.entries(notes))el.value=draft.records?.[k]||'';
  const source=await fetch('./entry-seed-project.json'); if(!source.ok)throw Error('기본 오브젝트를 불러오지 못했어요.');
  const seed=await source.json(),seedForReset=JSON.stringify(seed);let project=draft.project?.objects?.length>0?draft.project:seed;
  let recovery='';
  if(draft.mediaKey){
    try{
      const assets=await WorkshopEnt.mediaStore(draft.mediaKey);
      if(!assets?.size)throw Error('미디어 누락');
      binding=await WorkshopEnt.bind(project,assets,{strict:true});mediaKey=draft.mediaKey;
    }catch{
      project=seed;skipAutosave=true;
      recovery='저장된 작품의 그림이나 소리를 읽지 못했어요. 기존 기록은 바꾸지 않았습니다. .ent 파일을 다시 불러와 주세요.';
    }
  }
  remapMedia(project);
  // The native list resize handle is drawn on EaselJS's shared hit-test canvas.
  // Keep the official image origin-clean so lists cannot block sprite clicks.
  EntryStatic.images={...EntryStatic.images,confirm_button:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAMAAABg3Am1AAAAUVBMVEUAAABPgP9Pgv9Pgf9Vhf9Vqv9PgP9PgP/////8/f/r8f+Lq/+CpP/z9v9Whf+Gp//i6v/Y4//N2//C0/+1yf+atv93nP9tlf9lkP9eiv+nv//mPUV1AAAAB3RSTlMA8reyMAbhvZ6QpwAAAMpJREFUSMft1ssOgyAQhWFUdAAR77e+/4O2Q9WNCXB2beK/nm8hhgyCk0VG0bJCim9lTonlpZ+vKLmKRU5AuRCSoKQoMFCIDAOZILAH/AWwxlgELFopA4CtURBwnfpUp4OB51+UDCaeHykA+ExaOpt5vndBYJTS9Yk1f/BOEXCJlQ+oWSkMWn2K3Vsb/dP1IVzPHzBTDFxi5PmJ4sCLo4FC4C46FwJ30WyUCrzQC3IfWmPs717RB/jglQUvRXjtoosdfjrgjxP4+fMGtiw/xFqykYUAAAAASUVORK5CYII=',stage_variable_slider:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAkAAAAUCAYAAABf2RdVAAAAAXNSR0IArs4c6QAAAIBJREFUKBVjDGj878nwn2HWfwYGGQY0wMjA8ISBkSGNCZcCkHqwRqABTNhMQDYQJM+ELICLDVf08vYOBhAGAWQ2iM8CIkDg/7/fEAYaGyQINwmuAgtjVBFx4QQPcUYmVngwIrNBgoz+Df+BEY0fEBfi4NSHxyCQPBMoeeJSCEu+AKhXJQEdRlAIAAAAAElFTkSuQmCC',stage_list_resize_handle:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAOCAYAAAAfSC3RAAAAAXNSR0IArs4c6QAAAJJJREFUKBVjYCABBLb9FwZhkBZGYvUFNv2v+P+foQWk/j8jQx5RGgMa/zcANdXDLWFkeE9QI4YmqG68GnFpAunFqRGfJpwaCWnCqpEYTRgaidWEopEUTXCNoMj994+hHSRALGAM7fsv9PszwytgBDMTqwmkjokUxTC1wDh8wrS6iPEdKO0BY/Q9TAIfDdIEVJsGANIaQ6nhHhDxAAAAAElFTkSuQmCC'};
  Entry.init(byId('workshop-space'),runtimeOptions);
  // The official invisible stage edge is also sampled by pixel-collision blocks.
  // Give the native canvas sprites the same artwork without a cross-origin load.
  const edgeSprites=Entry.stage?.wall?.children;
  if(Array.isArray(edgeSprites)&&edgeSprites.some(sprite=>sprite.image instanceof HTMLImageElement)){
    const image=new Image();image.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeAQAAAAATS5MPAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAAmJLR0QAAd2KE6QAAAAHdElNRQfiCAEKKhUQtZGYAAAADElEQVQI12NgGIwAAACWAAFiFg3SAAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDE4LTA4LTAxVDEwOjQyOjIxKzAwOjAwqYK72wAAACV0RVh0ZGF0ZTptb2RpZnkAMjAxOC0wOC0wMVQxMDo0MjoyMSswMDowMNjfA2cAAAAZdEVYdFNvZnR3YXJlAEFkb2JlIEltYWdlUmVhZHlxyWU8AAAAAElFTkSuQmCC';
    await image.decode();
    for(const sprite of edgeSprites)if(sprite.image instanceof HTMLImageElement)sprite.image=image;
  }
  // Keep the native two-row object fields and both stage buttons at the compact stop.
  // Entry normally collapses the entire stage if the splitter moves below its stock limit.
  const minimumStageWidth=324;
  const nativeResizeElement=Entry.resizeElement;
  Entry.resizeElement=function(state,...rest){
    const requested=Number(state?.canvasWidth);
    const safe=Number.isFinite(requested)&&requested>0&&requested<minimumStageWidth
      ?{...state,canvasWidth:minimumStageWidth}:state;
    return nativeResizeElement.call(this,safe,...rest);
  };
  const compact=()=>Entry.resizeElement({...Entry.interfaceState,canvasWidth:minimumStageWidth});
  Entry.loadProject(project);compact();setupObjectPicker();
  window.WorkshopData.install(Entry,remember);
  window.WorkshopAI.install(Entry,remember);
  Entry.addEventListener('openExpansionBlockManager',()=>{
    const info=document.createElement('dialog');info.className='workshop-feature-dialog';info.setAttribute('aria-label','확장 블록');
    info.innerHTML='<h2>확장 블록</h2><p>날씨, 축제, 재난문자, 국민행동요령 블록은 엔트리 서버 데이터가 필요해요. 이 실습실에서는 아직 실행할 수 없어요.</p><button type="button">닫기</button>';
    info.querySelector('button').onclick=()=>info.close();info.addEventListener('close',()=>info.remove(),{once:true});document.body.append(info);info.showModal();
  });
  let watchdog;
  function checkStop(){
    clearTimeout(watchdog);
    watchdog=setTimeout(()=>{
      if(Entry.engine.isState('stop'))return;
      // Native Stop can hang on a malformed or unsupported imported script.
      // Reload the saved editable project instead of trying to reuse that engine.
      const url=new URL(location.href);url.searchParams.set('recovered','1');
      location.replace(url);
    },3500);
  }
  const largeControls=document.createElement('div');
  largeControls.className='workshop-stage-controls';largeControls.setAttribute('role','group');largeControls.setAttribute('aria-label','확대 화면 실행');
  const largeRun=document.createElement('button'),largeStop=document.createElement('button'),largeExit=document.createElement('button');
  for(const button of [largeRun,largeStop,largeExit])button.type='button';
  largeRun.textContent='▶ 시작하기';largeRun.dataset.entrySimStart='';
  largeStop.textContent='■ 정지하기';largeStop.dataset.stageStop='';largeExit.textContent='축소';largeControls.append(largeRun,largeStop,largeExit);
  function syncLargeControls(){
    const target=Entry.engine.popup?.window_;
    if(!target){largeControls.remove();return;}
    if(largeControls.parentNode!==target)target.append(largeControls);
    const stopped=Entry.engine.isState('stop');largeRun.hidden=!stopped;largeStop.hidden=stopped;
  }
  largeRun.onclick=()=>{if(!pendingImport&&Entry.engine.isState('stop')){remember();Entry.engine.toggleRun();}};
  largeStop.onclick=()=>{checkStop();Entry.engine.toggleStop();};
  const closeLargeScreen=Entry.engine.closeFullScreen.bind(Entry.engine);
  Entry.engine.closeFullScreen=(...args)=>{largeControls.remove();return closeLargeScreen(...args);};
  largeExit.onclick=()=>Entry.engine.closeFullScreen();
  for(const name of ['toggleFullScreen','run','stop'])Entry.addEventListener(name,()=>requestAnimationFrame(syncLargeControls));
  Entry.addEventListener('beforeStop',checkStop);
  Entry.addEventListener('stop',()=>clearTimeout(watchdog));
  document.addEventListener('click',event=>{
    if(event.target.closest?.('.entryRunButtonWorkspace_w,.entryRunButtonWorkspace_w2'))remember();
    if(event.target.closest?.('.entryStopButtonWorkspace_w,.entryStopButtonWorkspace_w2'))checkStop();
  },true);
  window.addEventListener('pagehide',remember);setInterval(()=>{if(document.visibilityState==='visible')remember();},2200);connectRecordActions();
  function showOrange(select){
    const menu=Entry.getMainWS().blockMenu;
    const orangeBlocks=Entry.Orange?.blockMenuBlocks?.filter(type=>Entry.block[type]);
    if(!orangeBlocks?.length)throw Error('공식 오렌지보드 블록을 불러오지 못했어요.');
    // Set the native palette even when today's upstream already defines this tab.
    const category=menu._categoryData.find(item=>item.category==='arduino');
    const insertAt=2; // Keep Start and Flow first; Hardware must fit on shorter screens.
    if(menu._categoryData[insertAt]!==category||!category||category.blocks.length!==orangeBlocks.length||category.blocks.some((type,i)=>type!==orangeBlocks[i])){
      const entries=menu._categoryData.filter(item=>item!==category);
      entries.splice(insertAt,0,{...category,category:'arduino',blocks:orangeBlocks,visible:true});
      menu.setCategoryData(entries);
    }
    for(const label of ['arduinoDisconnected','arduinoLiteSupported','arduinoConnect','arduinoConnected'])menu.banClass(label,true);
    menu.unbanClass('Orange',true);menu.unbanCategory('arduino');
    menu.hwCodeOutdated=true;menu._generateHwCode(true);if(select)setTimeout(()=>menu.selectMenu('arduino',true),30);
    byId('workshop-note').textContent='하드웨어 탭에서 코드를 조합한 뒤 가상 입력과 출력으로 확인하세요.';
  }
  showOrange(false);window.EntryWorkshopSimulator.mount(byId('workshop-simulator'),previewModules,circuitKey);byId('orange').disabled=false;byId('ent').disabled=false;byId('orange').onclick=()=>showOrange(true);
  const openButton=byId('ent-open'),openFile=byId('ent-file');
  openButton.disabled=!window.WorkshopEnt?.read;
  openButton.onclick=()=>openFile.click();
  const openProject=async(file)=>{
    if(!file)return false;
    const status=byId('workshop-note');
    openButton.disabled=true;
    let nextBinding,swapped=false;
    try{
      const foreign=!(file instanceof Blob);const {project:imported,assets}=await WorkshopEnt.read(foreign?new Blob([file]):file);
      nextBinding=await WorkshopEnt.bind(imported,assets,{strict:true});
      const objects=Entry.container.toJSON(),hasScript=object=>{
        try{return (typeof object.script==='string'?JSON.parse(object.script):object.script)?.some(thread=>thread.length>0)}
        catch{return true}
      };
      if(!examplePreview&&(objects.length>1||objects.some(hasScript))&&!confirm('현재 과제의 작품을 이 파일로 바꿀까요?')){
        status.textContent='불러오기를 취소했어요. 현재 작품은 그대로예요.';return;
      }
      if(!Entry.engine.isState('stop'))await Entry.engine.toggleStop();
      const previous=Entry.exportProject(),oldSkip=skipAutosave;
      const nextKey=!examplePreview&&assets.size?'v1:'+draftKey+':'+crypto.randomUUID():undefined;
      if(nextKey)await WorkshopEnt.mediaStore(nextKey,assets);
      remapMedia(imported);
      skipAutosave=true;
      try{
        Entry.clearProject();Entry.loadProject(imported);compact();showOrange(false);
        if(Entry.container.toJSON().length!==imported.objects.length)throw Error('작품의 오브젝트를 모두 열지 못했습니다.');
      }catch(error){Entry.clearProject();Entry.loadProject(previous);compact();showOrange(false);skipAutosave=oldSkip;throw error;}
      binding?.release();binding=nextBinding;mediaKey=nextKey;swapped=true;skipAutosave=false;
      status.textContent=remember()?'그림·소리와 함께 현재 과제에 작품을 불러왔어요.':'작품을 열었지만 자동 저장하지 못했어요. 탭을 바꾸기 전에 .ent로 저장해 주세요.';
      return true;
    }catch(error){status.textContent='작품을 불러오지 못했어요: '+error.message;return false;}
    finally{if(!swapped)nextBinding?.release();openButton.disabled=false;}
  };
  openFile.onchange=()=>{const file=openFile.files?.[0];openFile.value='';pendingImport=openProject(file).finally(()=>{pendingImport=undefined});};
  if(examplePreview){openButton.hidden=true;byId('ent').hidden=true;}
  else {
    const reset=document.createElement('button');reset.id='workshop-reset';reset.type='button';reset.textContent='코드 초기화';
    byId('ent').after(reset);
    reset.onclick=()=>{
      if(pendingImport)return;
      if(!Entry.engine.isState('stop')){byId('workshop-note').textContent='작품을 먼저 정지한 뒤 코드를 초기화해 주세요.';return;}
      if(!confirm('지금 과제의 코드와 오브젝트를 처음 상태로 되돌릴까요? 기록은 그대로 남아요. 필요한 작품은 먼저 .ent로 저장해 주세요.'))return;
      const status=byId('workshop-note');
      const previous=Entry.exportProject(),oldSkip=skipAutosave,fresh=JSON.parse(seedForReset);
      remapMedia(fresh);skipAutosave=true;
      try{Entry.clearProject();Entry.loadProject(fresh);compact();showOrange(false);}
      catch(error){Entry.clearProject();Entry.loadProject(previous);compact();showOrange(false);skipAutosave=oldSkip;status.textContent='초기화하지 못했어요. 이전 작품은 그대로예요.';return;}
      binding?.release();binding=undefined;mediaKey=undefined;skipAutosave=false;
      status.textContent=remember()?'코드를 초기화했어요. 기록은 그대로예요.':'코드를 초기화했지만 브라우저에 저장하지 못했어요.';
    };
  }
  setupExamples(openProject);
  window.WorkshopSaveBeforeSwitch=async()=>{await pendingImport;return remember();};
  byId('ent').onclick=async()=>{
    try{
      const data=Entry.exportProject();
      data.name=group+'모둠 '+mode;
      binding?.detach(data);remapMedia(data,true);
      const ent=await packEnt(data,binding?.assets), u=URL.createObjectURL(ent);const link=document.createElement('a');link.href=u;link.download=group+'모둠-'+mode.replaceAll(' ','')+'.ent';link.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
      byId('workshop-note').textContent='엔트리 작품 파일을 저장했어요. 공식 엔트리에서 내 컴퓨터의 작품 불러오기로 열 수 있어요.';
    }catch(e){byId('workshop-note').textContent='작품 파일을 저장하지 못했어요: '+e.message;}
  };
  byId('workshop-note').textContent=recovery||(params.get('recovered')==='1'?
    '실행을 정지하고 마지막 편집 상태로 돌아왔어요. 문제가 생긴 블록을 확인해 주세요.':
    '가상 오렌지보드에서 입력과 출력을 확인할 수 있어요.');
  byId('workshop-bar').hidden=false;
  if(params.get('recovered')==='1'){
    const clean=new URL(location.href);clean.searchParams.delete('recovered');history.replaceState(history.state,'',clean);
  }
}
function pasteExampleThread(blocks){
  if(!Array.isArray(blocks)||!blocks.length||!Entry.engine?.isState('stop'))return false;
  const board=Entry.getMainWS()?.getBoard();
  if(!board?.code||board.readOnly)return false;
  const first=Entry.do('addThread',structuredClone(blocks))?.value?.getFirstBlock?.();
  if(!first)return false;
  first.copyToClipboard?.();
  return true;
}
const copySuccess='선택한 블록을 현재 오브젝트의 코드에 붙여넣었어요. 예제의 변수·오브젝트·모양·소리는 따로 지정해야 할 수 있어요.';
function showPendingExampleCopy(anchor){
  let pending;
  try{pending=JSON.parse(sessionStorage.getItem(exampleCopyKey)||'null')}catch{}
  if(!pending||!Array.isArray(pending.blocks)||!pending.blocks.length||Date.now()-pending.at>1800000)return;
  const action=document.createElement('button');action.type='button';action.id='workshop-paste-example';action.textContent='예제에서 복사한 블록 붙여넣기';
  anchor.after(action);
  action.onclick=()=>{
    if(!Entry.engine?.isState('stop')){byId('workshop-note').textContent='내 작품을 정지한 뒤 다시 붙여넣어 주세요.';return;}
    try{
      if(!pasteExampleThread(pending.blocks))throw Error('paste');
      sessionStorage.removeItem(exampleCopyKey);action.remove();remember();byId('workshop-note').textContent=copySuccess;
    }catch{byId('workshop-note').textContent='블록을 붙여넣지 못했어요. 오브젝트를 선택한 뒤 다시 시도해 주세요.';}
  };
}
function setupExamples(loadExample){
  if(examplePreview){
    window.WorkshopPreviewExample=loadExample;
    window.WorkshopCopiedExample=()=>{
      const view=Entry.getMainWS()?.selectedBlockView;
      if(view&&view.getBoard()===Entry.getMainWS()?.getBoard())view.block?.copyToClipboard();
      return Array.isArray(Entry.clipboard)&&Entry.clipboard.length?structuredClone(Entry.clipboard):null;
    };
    return;
  }
  if(!window.WorkshopEnt?.read)return;
  if(!textbookPractice){
    const anchor=byId('ent-open'), tabs=byId('task-tabs');
    if(tabs){
      const open=document.createElement('button');open.type='button';open.textContent='교과서 예제';
      open.onclick=()=>{if(!remember()){alert('작품을 .ent 파일로 먼저 저장해 주세요.');return;}const url=new URL('./group-record.html',location.href);url.search=new URLSearchParams({group:String(group),tab:'examples',from:modeKey});location.assign(url.href);};tabs.prepend(open);
    }
    showPendingExampleCopy(anchor);return;
  }
  const dialog=document.createElement('section');
  const emb=params.get('embedded')==='1'&&params.get('workspace')==='1';
  const open=document.createElement('button');open.hidden=true;open.id='workshop-examples';document.body.append(open);
  dialog.id='workshop-example-dialog';dialog.setAttribute('aria-labelledby','workshop-example-title');
  dialog.innerHTML='<div class="workshop-example-head"><h2 id="workshop-example-title">교과서 예제 실행창</h2><div class="workshop-example-bar workshop-example-toolbar"><button type="button" data-install>예제 모음 등록</button><input type="file" accept=".json,application/json" hidden><div data-example-filter><label><span>사용 모듈</span><select aria-label="사용 모듈 선택"></select></label></div><div data-examples-list aria-label="교과서 예제 목록"></div><span data-external-path hidden><button type="button" data-original-download>원본 .ent 받기</button><a href="https://playentry.org/ws/new" target="_top" rel="noopener">공식 엔트리 ↗</a></span><button type="button" data-copy title="선택한 블록을 코드작성창으로 가져오기">블록 가져오기</button></div><button type="button" data-close>닫기</button></div><p role="status"></p><iframe title="교과서 예제 실행 및 코드 보기" hidden></iframe>';
  document.querySelector('main')?.setAttribute('hidden','');document.body.append(dialog);
  if(emb)document.querySelector('body>footer')?.setAttribute('hidden','');
  const style=document.createElement('style');style.textContent='#workshop-example-dialog{display:flex;flex-direction:column;box-sizing:border-box;width:100%;height:100dvh;min-height:370px;color:#183253;background:#fff}#workshop-example-dialog [hidden]{display:none!important}#workshop-example-dialog button{cursor:pointer}.workshop-example-head,.workshop-example-bar{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;padding:.45rem .7rem}.workshop-example-head{background:#e8f3fc;justify-content:space-between}.workshop-example-head h2{font-size:1rem;margin:0}.workshop-example-bar label{display:flex;align-items:center;gap:.35rem;min-width:0}.workshop-example-bar select{width:min(59vw,29rem);max-width:100%;font:inherit}#workshop-example-dialog [role=status]{margin:.1rem .7rem .45rem;font-size:.8rem}#workshop-example-dialog iframe{flex:1;width:100%;min-height:0;border:0;border-top:1px solid #c7dcef}';
  style.textContent += `
    #workshop-example-dialog .workshop-example-head,.workshop-example-bar{padding:.2rem .55rem}
    #workshop-example-dialog{position:relative;min-height:0;overflow:auto;overscroll-behavior-y:auto}
    #workshop-example-dialog .workshop-example-head{position:sticky;top:0;z-index:2;display:flex;flex:0 0 auto;flex-wrap:nowrap;justify-content:initial;gap:.42rem;min-width:0;overflow-x:auto}
    #workshop-example-dialog iframe{display:block;flex:none;min-height:540px;height:calc(100dvh - 32px)}
    #workshop-example-dialog [data-external-path]{display:inline-flex;flex:none;align-items:center;gap:.25rem;font-size:.72rem;white-space:nowrap}
    #workshop-example-dialog:has(iframe:not([hidden]))>[role=status]{position:absolute;z-index:1;bottom:.1rem;right:.15rem;max-width:min(90%,40rem);border-radius:5px;background:#fffffff2;color:#274967;padding:.12rem .3rem;pointer-events:none}
    #workshop-example-dialog [role=status]:empty{display:none}
    #workshop-example-dialog .workshop-example-head h2{flex:0 1 auto;min-width:0;max-width:28vw;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #workshop-example-dialog .workshop-example-head>.workshop-example-toolbar{flex:1 1 auto;padding:0}
    #workshop-example-dialog .workshop-example-head>[data-close]{flex:none}
    #workshop-example-dialog button,#workshop-example-dialog select{font:inherit;font-size:.76rem;padding:.16rem .42rem;line-height:1.16;white-space:nowrap}
    #workshop-example-dialog .workshop-example-bar{flex-wrap:nowrap;gap:.32rem;flex:0 0 auto;min-width:0}
    #workshop-example-dialog .workshop-example-bar [data-install],#workshop-example-dialog .workshop-example-bar [data-copy]{flex:none}
    #workshop-example-dialog [data-example-filter]{order:-2;flex:none;display:flex;align-items:center;font-size:.73rem;white-space:nowrap}
    #workshop-example-dialog [data-example-filter] select{width:auto;max-width:clamp(5.1rem,16vw,10rem)}
    #workshop-example-dialog [data-examples-list]{flex:1 1 auto;order:-1;min-width:2.4rem;display:flex;flex-wrap:nowrap;align-items:center;gap:.42rem;overflow-x:auto;scrollbar-width:thin;padding:.1rem .12rem}
    #workshop-example-dialog [data-examples-list] section{display:flex;flex:0 0 auto;gap:.24rem;align-items:center;white-space:nowrap}
    #workshop-example-dialog [data-examples-list] strong{font-size:.69rem;color:#365978;font-weight:750}
    #workshop-example-dialog [data-examples-list] button[aria-pressed=true]{background:#e1f0ff;border-color:#2774a5}
    #workshop-example-dialog [role=status]{margin:.08rem .55rem .2rem;font-size:.72rem;line-height:1.2}
    @media(max-width:500px){#workshop-example-dialog [data-example-filter] label>span{display:none}#workshop-example-dialog .workshop-example-bar{gap:.18rem;padding-inline:.28rem}}
  `;
  document.head.append(style);
  const q=sel=>dialog.querySelector(sel), close=q('[data-close]'), install=q('[data-install]'), input=q('input'), list=q('[data-examples-list]'), filter=q('select'), copy=q('[data-copy]'), status=q('[role=status]'), frame=q('iframe');
  const textbookAccessEnds = Date.parse('2026-12-12T15:00:00Z'); // 12월 13일 00:00 KST
  const textbookAccessOpen = () => Date.now() < textbookAccessEnds;
  const expiredNotice = '교과서 예제 공개 기간이 끝났어요. 기본 코드는 계속 실행할 수 있어요.';
  let catalog=[], request=0, busy=false;
  let reading, preloaded, selected, frameKey, downloadable;
  const external=q('[data-external-path]');
  q('[data-original-download]').onclick=()=>{
    if(!downloadable||!selected)return;
    const a=document.createElement('a'),u=URL.createObjectURL(downloadable);
    a.href=u;a.download=selected.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1200);
  };
  const descriptions={'버튼':'누름/떼기를 읽는 디지털 입력','초음파 센서':'물체까지의 거리를 읽는 입력','빛 센서':'주변 빛의 양을 읽는 아날로그 입력','가변저항':'다이얼 위치를 0~1023으로 읽는 아날로그 입력','LED':'불빛의 켜짐과 밝기를 제어하는 출력','수동버저':'음의 높이와 길이를 제어하는 출력','DC 모터':'회전 여부와 속도를 제어하는 출력','서보모터':'지정한 각도로 움직이는 출력'};
  Object.assign(descriptions,{'조이스틱':'X·Y와 누름값을 읽는 복합 입력. 가상 실습실에서 X·Y 값과 버튼을 조작할 수 있어요.','7세그먼트':'여러 핀으로 숫자를 표시합니다. 숫자 표시창과 핀 출력을 함께 확인할 수 있어요.','네오픽셀':'색과 밝기를 제어합니다. 출력창에서 켜진 픽셀과 색을 확인할 수 있어요.','인공지능 예제':'엔트리 블록을 확인하세요. 예제에 따라 마이크·카메라나 공식 엔트리 환경이 필요해요.','인공지능 프로젝트':'전체 코드를 열 수 있어요. 일부 인공지능 서비스는 공식 엔트리에서 확인하세요.'});
  const filters=fullCatalog?[...allKnownModules,'모둠 프로젝트']:[...new Set(assigned)];
  if(!fullCatalog&&assignment.project)filters.push('모둠 프로젝트');
  for(const key of filters)filter.add(new Option(key,key));
  let hasAllTextbookExamples=false;
  function setCompleteCatalog(complete){
    hasAllTextbookExamples=complete;
    filter.querySelector('[data-other-modules]')?.remove();
    if(!complete||fullCatalog)return;
    const others=document.createElement('optgroup');
    others.label='다른 교과서 예제';
    others.dataset.otherModules='';
    for(const key of [...allKnownModules,'모둠 프로젝트'].filter(key=>!filters.includes(key)))others.append(new Option(key,key));
    if(others.childElementCount)filter.append(others);
  }
  filter.value=filters.includes(selectedModule)?selectedModule:filters[0];
  // Hand-authored module checks embedded for the public preview. No textbook projects.
  let showingPreviewSamples=false;
  const previewModuleProjects=[["버튼 상태 확인하기.ent","버튼","H4sICPR8GmsC/2Jhc2ljLTAxLmVudADtVk1v2zYYzk8RdE4cSVZsp8dllwEpUAwttiIOBEp6bdGRSIWk/JEgQA9BN6S9LV0vRW9bMWCHbs2wHLY/FLv/YSRlOXYaF0bbFRjGB4ZFveT7/UEJyPLNnNEeRKLW45SsfXo4Eg3f10+Jm88t3/eqdUl3Xa/hrFnO2mdAwQViUv3a/xPHNg1V7rl9x9o7tnEsn3Zz5IzsdcsmKAP1Pnl+/vbscvzzr+OL7xSdRwznQu3s7R23JVNbrts2D4d+GjVGbXmmbQ8VseGo5UgtW3opRjmUpwcJkIAVJAgLISgJohRHByVrjhjKuDq2R4o03Vc0mSYBGRBR0vdP1q051UfN2Nv2muGc6mvNNxQzyAGJAJPOrdrWrWU65309GohmvYn5KgpjjFLaDQTO4B2NcyILcZgcdv1iFZGUIdKFoAsiiHEXC5S+T/JIHPbChOerSEYsLjChWnROmQhIkYXA3hHftptt+/bMrJCvDuf9Xp6uFL6lBjg1b5kJmijTrAtqxRrq8cP69rAfrWLTAGERcIgoid8X+PyoMew6CD7SzfpyN5f7tq9+qlvLBr8vFamO5TnDAhSdUcVyF0RCddd3GEDZ3UD00WY8ONSEkuWOdWznOBIFg4Vp0R+2HHUslvVNOKZEnxzgWCRy5fq+3EsAdxM1MTy/Ia22OziFgqWKvbYZ0gGwIKJZTolyYFP+sdFGj2/iDHWBb2YgW6ikhlS4Nd7vKoUikSF78LFSbhtywdVvf15dvnbVvuaeRU/yqKqZuu4Lv/U5Xfc+ieveCq57t7u+r8qBFiSeVkBcMCRKv91aXW7CUN8LtSyvawk6TC1It+wPdD1E7KCSVtl79frZ5Nnp5NUja/Lqx/HZuTV5/FRaL81TAeaQynqH+F5Zq18tFGlKowP53kEpB2UuEViMdNaGZUvao+mTQfdbuWx65fqhctGr6/5AKagtp7blei3Puf6vdh8u29U9V8bL0XXDpKnl+7YiLC8dFT5KdHBl+KGDCcT50FI+9THHYaoiI1gBJ2WSVBMvXurTbp4l/eVP418uLLdMah8xjKSQKcvs0MX3kycvrt6cXiczZDhZ1FoFs4/SQnPpSFcSq/pR1x/TYvhOSot4jhHzrwGl93E2Ly1Sh75EYp5WjjJJKC9qnTO37k+zttF0dG9Wxo+fPho/+ePacrdftD7EckT44N8xfasquA3XcXQeMuBcVb+e4SrnBdEFMiOIWZZ0mnOAePqdZWMigHVQVI5qOZGKb6bl5KmPLztCpI94RfM1bWZW+dF3ols4R3qYfaGaZaYK4QcCp/gIFsmJ/GAYIAa78opY3JGjABhB6V0aF3Mm3yDvlleL3krxAezoGnemaarWmNMcyLTC54p4/Pvp27O/LDmwxm8urcnf5+MfXpSJuseQDJxsxh1aMD6fCdlysu13F3RFCU7juVeaqatUvZ2sGRgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBj8Z/APaVl6+wAoAAA="],["거리값 확인하기.ent","초음파 센서","H4sICPR8GmsC/2Jhc2ljLTAyLmVudADtVk9v2zYUz0cRdE4cSVZst8dllwEpUAwttiIOBEp6lhlLpEpStrUgQA9BN7S+Ld0u2W5bMWCHDs2wHLYvFLvfYSRlO3YaB0ab9TL+YFjkI/n+v0cKyPLtnNFDiETtkFOycfdwJBq+r78S1787jYY7G1d01/Ua9Q3L2fgEKLhATIrf+H/iyKahij2371v7RzaO5ddulk5pb1o2QRmo+eTH03cvLsa//j4+/1bRecRwLtTK/v5RWx5qy3HbLkP6tO+XeVvuadtDRWw4aliqYUsPRZlDtXvQBRKwggRhIQQlQZTiqFcdzRFDGVfb9kmRpgeKJsMkIAMiKvrB8aa1ILpLWNIUtFwQfSX5mmAGOSARYNK5UdqmtUrmoq0s7GfhYZmsIzDGKKVJIHAG70lcYEmaRc9Ph946LClDJIEgAREUqWBIFi6Ogj5Ki1tFQNEsYcct1hGBWFxgQrWMnDIRkCILgb3Hvm3X2/YaIeoLntxjonm3sr1VstfQqBc3um4CdB2NVirg1LzV5kuizDWd1WsmcrPucOQk8To6DRAWAYeIkvi2oA+wC77fSj/SzFuivNq2A/VTLaPqMo+kINU2eM6wAEVnVB15AKJLdevpMICqxQDRW5vx4KkmVEfuW0d2jiNRMFhqWf1hy1HbYllkhGNK9M4BjkVXjlzfl2tdwElXtS3Pb0it7Q5OoWCpOl7bDukAWBDRLKdEGbAt/1i5dci3cYYS4NsZyDquqCEVbo33EyVQdKXLHn8sl5s6bXD5x1+XF29cta5Pz70nz6ismZruC7/1KU337sR0bw3TvZtNP1DpQAsSTzMgLhgSld1urS4XYagvp1qW1zUH7aYWpDv2B5oeItabcZvpe/nm1eTVyeT1M2vy+ofxi1Nr8nwktZfqKQdzSGW+Q/ywytUvlpI0pVFPzjso5aDUJQKLUkdtWJWkXU6/DJKv5bDpVeMnykSvrusDpaCWnNqO67U85+p/tvpk1aquucpfjs4bJlWt5vcUYXXqKPdRop0r3Q8dTCDOh5ayqY85DlPlGcEKOK6CpIp4+WUxreZ50H/+ZfzbueVWQe0jhpFkMj0y33T+3eTl2eXbk6tghgx3l6XOnKnvQLVFe3rGcZY/6g5mmg3fTWkRLxzE/EtA6SOcLXKL1KbPkVikVa1MEqrXgo6ZW/enUdtqOro2Z8qPR8/GL/+80tztF60P0RwRPvhvVN+ZJdyW6zg6DhlwrrJf93AV84LoBJkTxDxKOsw5QDx97NmYCGAdFFWtWnak4qtpOnnqBWhHiPQRn9F8TZurVb08j3UJ50g3s89UscxFIfxY4BR/A8vkrnwwDBCDPXlFLK/IVgCMoPQBjYsFla+R96qrRS+luAe7OsedaZhmY8xpDmSa4YtJLPPzp9G70cianPw9OTmzZOsav72wJv+cjr8/q0L2kCHpQlmWu7RgfDEmsvhkA9hbkhp1cRovTGmmLlU1O94wMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMFiNfwEv6Wh4ACgAAA=="],["빛의 양 읽기.ent","빛 센서","H4sICPR8GmsC/2Jhc2ljLTAzLmVudADtVk9v2zYU90cRdE4cSVZsp8dllwEpUAwttiIODFp6thhLpEZSdtwgQA9BN7S9LV0PDXbbigE7dGiGZcD2hWLvO4ykJEdO7cJruwLD+INhko/k+/8eJSBJt1JGDyEQ9UNOSe3Dw5Fo+r4eJW6O277fLOc53XW9pl+znNpHQMYFYlJ87f+JY5v2VOy5fcvaP7ZxKEe7NXEm9oZlE5SAWs+en/31+HL648/Ti68VnQcMp0Lt7O8fd+Sljpx37HHUCGGEJh15pmMfKWLTUdOJmrb1VExSKE8D6bKMdHuZEJR0gxgHw/xqihhKuDq2T7I4PlA0GSYBCRCR0w9ONqyK6BFJnXaQ9iuiryXfEMwgBSS6mPSXStuwVsms2tps7LSy2OHrCAwxiumgK3ACb0issOw5D8hOu5msw5IyRAbQHYDoIqK5j1CcvZV9vCMy4abpP2BfsI4xF29w7thOx14emTXilWzDcIRbaB1lSJb0gC1ToO6tUkETZZh1Qq2ZQ6g9JFHUp+voNEZYdDkElIRv8/mk1TpM+/3Ge5rZWG3matsO1E9Va17gd6UgVbE8ZViAojOqrtwGEVFd9X0GkFc3EH20FY6/0oT8yi3r2E5xIDIGC91idNR21LFQ5jfhmBJ9coxDEcmZ6/tyLwI8iFTH8Pym1Nru4xgyFqvr9a0eHQPrBjRJKVEGbMk/Ntk85Fs4QQPgWwnIEsqpPSrcOh8NlEARSZfde18uy5pc9+qX364uX7lqX9+ee0/eUVlTmO4Lv/0xTfc+iOneGqZ7y00/UOlAMxIWGRBmDIncbrfekJtwpN+FepI2NAftpjbE2/Y7mt5DbFhyK/W9evVs9ux09vKhNXv53fTxmTV79FRqL9VTDuYQy3yH8E6eq58tJGlMg6Fc91HMQalLBBYTHbWjvCTtSTEyGHwppy0vn99XJnoNXR8oBrXl1Lddr+051//l7v1Vu7rmcn85Om+YVDVf7yjC6tRR7qNEO1e6H/qYQJgeWcqmEea4FyvPCJbBSR4kVcSLj3pRzfOgf//D9KcLy82DOkIMI8mkuDI/dPHN7Mn51evT62D2GI4WpZbO1E+QOqI9XXIs80c9f0yz4bsxzcLKRcw/BxTfxUmVW6AOfYpElZa3MknIH2odM7fhF1HbbDm6Nkvlp08fTp/8eq25O8ra76I5Inz876i+XSbcpus4Og4JcK6yX/dwFfOM6ASZE8Q8SjrMKUBYfGfZmAhgfRTkrVp2pOyLIp089fFlB4iMEC9pvqbN1co/+k50CadIN7NPVLHMRSF8T+AYP4BFcoRYOEYM9uQTsbgjWwEw+QVxm4ZZReUb5L38adFbMR7Crs5xpwhTOcecpkCKDK8k8fT3F9bs9I/Z6bklm9b09aU1+/Ns+u15Hqw7DEnnyYLcpRnj1WjIspOlv7cgL4hwHFaWNFHPqVqd1AwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwM/hP4G+EZVhsAKAAA"],["다이얼 입력값 읽기.ent","가변저항","H4sICPR8GmsC/2Jhc2ljLTA0LmVudADtVltv2zYUzk8R9Jw4kixf0sdlLwNSoBhabEUcGLR0LDORSJWkfGkQIA/FNrR9W7K9FMNetmLABnRIhuVlfyh2/8N4kR07tQuv7QoM4wfDIg/Jcz+HFJDl2zmjhxCJyiGnZOPDw5Ooh6H+Stz+1sLabGzovh/UGhuOt/ERUHCBmBS/8f/EsUs7KvbcvePsH7s4ll+3MfJG7qbjEpSBmk++P3v99Gr886/jy68VnUcM50Kt7O8ft+Shlhy3XNSMBIuGeUvuablDRax7ajhSw6YeilEOZvegB6TNCtLuFEJQ0o5SHB2ZozliKONq2z4p0vRA0WSYBGRAhKEfnGw6c6KbVVLrezSeE30j+ZZgBjkg0caku1TaprNK5rytBePxwBt11xEYY5TSpC1wBm9InGPZTbIjXq09WoclZYgk0E5AtBHR3PsoLd7KPngsejui4f0D9iXrFHPxBueWKzktj8wa8Qp4PUmTTrqOMqTIOsCWKVAJVqmgiTLMOqHWzKGk2c9GdRiuo9MAYdHmEFESv83n1f5hXCPhznuaWV1t5mrbDtRPVasp8PtSkKpYnjMsQNEZVUfuguhRXfVdBmCqG4je2ogHjzTBHLnjHLs5jkTBYKFb9IdNT22LZX4TjinROwc4Fj058sNQrvUAJz3VMYKwLrV2uziFgqXqeGW7QwfA2hHNckqUAdvyj422Dvk2zlACfDsDWUKG2qHCr/B+ogSKnnTZg/flsqzJta9///P66pWv1vXpmffkGZU1pemhCJsf0/Tgg5gerGF6sNz0A5UOtCBxmQFxwZAwdvuVqlyEob4XKlle1Ry0m5qQ1tx3NL2D2NGU21Tf61fnk/Mnk5enzuTld+OnZ87kq+dSe6mecjCHVOY7xPdMrn62kKQpjY7kvItSDkpdIrAY6agNTUm6o/LLIPlSDhuBGT9UJgZVXR8oBbXkVWp+0Ay8m//p6sNVq7rmjL88nTdMqmrmO4qwOnWU+yjRzpXuhy4mEOdDR9nUxxx3UuUZwQo4MUFSRbx4qZfVPAv6Dz+Nf7l0fBPUPmIYSSblkdmmy28mz15cXzy5CWaH4d6i1Kkz9RWktmhPTzlO80ddf0yz4bspLeK5g5h/Dii9j7N5bpHa9CkS8zTTyiTBXNQ6Zn41LKO21fB0bU6VHz8/HT/740Zzv18030VzRPjg31G9Nk24Ld/zdBwy4Fxlv+7hKuYF0QkyI4hZlHSYc4C4fGe5mAhgXRSZVi07UvFFmU6Beny5ESJ9xKe0UNNmaplH34ku4RzpZvaJKpaZKIQfCJzix7BI7iEWDxCDPXlFLK7IVgBMviDu0riYU/kWec9cLXopxUewq3PcK8M0HWNOcyBlhi90gtPxxenkx9PX5785sm2NL66cyV9n429fmHDdY0i6T5bkLpUvtvl4yMKTxb+3IDHq4TSem9JMXahqdrJhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYfEfwN92t78ZACgAAA=="],["LED 켜고 끄기.ent","LED","H4sICPR8GmsC/2Jhc2ljLTA1LmVudADtVs1v2zYUz58i6Jw4ki1/pMelOwxIgWJosRVxINDSs0ybIhWS8lcQoIdiG9relraXYretGLBDh2ZYLvuHYu9/GEnZjp0mg9dkLbDxB8MiH8n3/R4pIc22M866EMlSVzC6cfvwFGpBYL4Kl7+1wK/MxwXd98vV+objbXwE5EIirsRv/D9x5LKWjr1w7zj7Ry6O1detj7yRu+m4FKWg59NXJ38+PZv89Mvk9FtNFxHHmdQr+/tHTXWoqcZNN2sFZYn646ba03SHmljz9HCkhw0zlKMMit2DDtCQ5zRs5VIyGkYER73iaIY4SoXetk9zQg40TYVJQgpUFvSD401nSXSnDTskazSWRF9IviSYQwZIhpi2r5S26Vwnc9lW6HTHUc3rrSOQcUQTCCVLEgIhgfg9uUuMvQjVAzpayxLE4xxTFiYgw4xxGdI8bQF/j33TrTTdNbzIMioOhzX2T2XHOMESkZmFV4hn9Hr5a0a4y9Kc+MPxOroNEJahgIjRv3W1rA5xxAa1dVhe61mvVL+xbXRHVDPp7dx6Mo2irDqK6oNPkUxxO2f1wzi5/WRqt2/s8aCXJAGr0lvMJtIdj3l/gD5FNh3on+7MRTN/oATp7iwyjiVoOmf6yD2QHWY6fJsDFJ0cqNlajweHhlAcueMcuRmOZM5h5WboDxue3hZjJV5gRs3OAY5lR438IFBrHcBJR98O5aCmtHbbmEDOiT5e2m6xAfAwYmnGqDZgW/3x0VZXbOMUJSC2U4gxKqgtJv2S6CdaoOwolz28KZerLrTw/Nffz8/e+nrdnF54T53RWTMzPZBB42OaXr4V08trmF6+2vQDnQ4sp/EsA+KcI1nY7ZcqahGG5g1QSrOK4WDc1ABSdT/Q9BbivTm3ub7nb19MXzyZvnnsTN+8nDw9cabfPFfaK/W0gwUQle8Q3y9y9YuVJCUs6ql5GxEBWl0qsRyZqA2LknRHsy+H5Gs1rJeL8SNtYrli6gMR0EteqeqXG2Xv4n+++ui6VVNzhb88kzdcqVrMdzTh+tTR7mPUOFe5H9qYQpwNHW1THwvcItozkudwXARJF/HqA25WzYug//Dj5OdTxy+C2kccI8VkdmSx6fS76bPX5++eXASzxXFnVercmX1EcnPKeHrOcZ4/UtUIN2zELmF5vHQQiy8BkQc4XeYW6U13kVymFa1MEYpHmYmZXwlmUduqe6Y258pPnj+ePPvtQnO/nzc+RHNExeDfUb06T7gt3/NMHFIQQme/6eE65jk1CbIgyEWUTJgzgHj2pnYxlcDbKCpatepI+VezdCrrh7YbIdpHYk4LDG2hVvHAPzYlnCHTzD7TxbIQhfBDiQkewyq5o+7pAeKwp66I1RXVCoBTRO6xOF9S+RJ5r7hazBLBPdg1Oe7NwjQfY8EyoLMMX0rivc/vOqpbTd6dOdM/Tibfvy6idJ8j5TVVibss52I5DKreVM3vrQiKOpjES1OW6ntUz443LCwsLCwsLCwsLCwsLCwsLCwsLCwsLCws/gv4CxW3seYAKAAA"],["도 음 한 번 내기.ent","수동버저","H4sICPR8GmsC/2Jhc2ljLTA2LmVudADtVk1v2zYYzk8RdG4SSXYSr8dllwEpUAwttiI2DFp6bTGRSIWk/NEgQA7BVrQFdli6D6AYdtmKATt0a4blsj8Ue/9hL0nLsdMEcLuuO4zPQSJfku/zflJSkBfrheB7EKu1PcnZyrtHgNis180bcfW9EYa1amzlYRht1Fa8YOU9oJSKCKRf+X/i0OcdnXvp3/Z2D32a4NvfGgUj/5bnM5KDnk++Of3r8fn4p1/GZ19ouYwFLZRe2d09bOKhJo6bfk/VpGgktIl7mv5QCzcDPRzpYcMM1agAu3uQAmuLkrU7pVKcteOMxvv2aEEEyaXetsvKLGtpGaZJQQ5MWXnr6JY3R83lKO0+jHtz1JfMV4i5IKwHbQmqjbzwGuWc2mGvSMpOdrCMWiKSkjLe7qHeggvVZmXeAfGa+qZfa/pLuLRXBMMtztI3cEm7086oVNeQbi9FuslIpLqDgzcg5bEi/Rtp60vRdodFeMDS4TK0CobXEQVrGzdT3VxFrZYuaNsD95BDF7UsBFWg5YLr/XdApdw0RlcA2AYAZrZuJYMDI7BHbnuHfkFjVQpYaKj+sBHobQlFbkk5MzsHNFEpjsJ6HddSoL1UN1VU30ST/S7NoBSZPr623uEDEO2Y5wWmGK1fx4cYre7JdZqTHsj1HBJKrLTDVbgm+z1NqFIswvv/VMt190D74tc/Ls5fhnrdnJ5FD8/o7E5dr6t64326Hr0T16MlXI+ud72ly4GXLJlWQFIKoqzf4VoNF7F+jU15UTMaTJgakG34b+l6h4j9Sltl78XLZ5NnJ5MXx97kxdfjx6fe5POnaD2apwMsIcN6h+SurdWPF4o04/E+zrskk6DNZYqqkcna0HajP5q+BfQ+w+FWZMcPtItRzfQHyUAvYVeGUSMKLp/V6oObVk3P2XgFpm4EmmrnH2jBzaWjw8eZCS6GH7qUQVIMPe1Tn0rayXRklCjhyCZJN/Hid2/azbOkf//j+OczL7RJ7RNBCSqZHpltOns0efL84tXJZTI7gqaLrFUw+yQrzSkT6UpjVT8Ke0QYNXI742Uyd5DKT4Bk92g+ry3Wmz4ial5mrzIU6DsP5zpnYa0+zdrqVmB6szJ+/PR4/OT3S8vDftl4G8sJk4N/x/SNquBWwyAwechBSl395gLXOS+ZKZCZQM2yZNJcACTTXxGfMgWiS2J7VeONVH46LadI/5/4MWF9IitZ3chmZtn/oiPTwgUxl9mHullmVITeVzSjD2FRnOKvwYAI2MFPxOIKXgUgGMnu8KScM/mKeMd+WsxSRvdh29R4ME1TNaaSF8CmFT5fxI++HX/53fi3k8kPxx5eW+NX597kz9PxV89tuu4KguHDltzmpZDz+cDGw+bfWWCMU5olc1Oe66+pnh2tODg4ODg4ODg4ODg4ODg4ODg4ODg4ODg4ODg4/Lf4GywO62QAKAAA"],["모터 돌리고 멈추기.ent","DC 모터","H4sICPR8GmsC/2Jhc2ljLTA3LmVudADtVk9v2zYUz0cRdG4Syf/i9Lj0MiAFiqHFVsSBQEvPNm2KVEjKshIE6CHohra3pdul2G3rNuyQoRmWy75Q7H6HkZTl2GlSOEnXy/g7SOTj4/v/niQhTtYTzvoQyrW+YHTl08NTaNRq5q1w+V1vNBrluqD7fmXDW3G8lc+AVEjElfqV/ycOXNbWuRfufWfnwMWRersbuZe79xyXohj0fvLj8fsXZ+Nf/hiffqvpIuQ4kfpkZ+egpS611Lrl7mURiYb7eUvxtNyRJjY8vcz1smmWMk+g4M56QAOe0qCdSsloEBIcDoqrCeIoFppth6aE7GqaSpOEGKgs6LuH95w51Z0e8kUjG82pvtB8STHiUYopC2Akgwh3sUQkSLL4A9Vz4kl/r8kHjeZNxHdBarFBwrgMaBq3gX+gouVWW+4S7vFsP/eier6M/mtV+U3vemVLxjnqDPMBgv4yhmQIy0BAyGj0sdjSjc10uDms3823O3uW+7VMJn1/GTMYR7QLgWTdLoGAwEf92yNpJ6vuj25cO5+gbqp1TjZp3r6p7rItCg+vUM86ndtEfHdXj49i4jxWmvUIEQnHEjSdM83/EGSPmTHU4QDFuAFqWDeibM8Qiiv3nQM3waFMOSyMr+Go6Wm2CCvdAjNqODMcyZ5a+bWaOusB7vb0CKvUGspkt4MJpJzo62vrbZYBD0IWJ4xq69fVg+erfbGOY9QFsR5DhFFBbTPpr4lhVyuUPZWuJ3eVctXUDc7//Pv87MTX5+b2LHrqjs751PWarDU/p+uVT+J6ZQnXK1e7vqvLgaU0mlZAlHIkC7/9tao6VFPe2BQnVSPBhKkJpO7e0vU24oNSWmnv+cnryeujydtnzuTtD+MXx87k+StlvTJPB1gAUfUO0aOiVr9cKFLCwoHadxARoM2lEsvcZG1U9KibT98cut+o5UalWD/VLlaqpj8QAX3krdX9SrPiXTzL06fXnZqeK+LlmbrhytRiv6kJ15eODh+jJrgq/NDBFKJk5GifhljgNtGRkTyFwyJJuokX/zKm3TxL+k8/j387dfwiqUPEMVJCpldmTKffTV6+OX93dJHMNse9Ra1lMIeIpOaWiXQpsawfqXqEGzFii7A0mruIxVeAyGMcz0sLNdMDJOdpxShTBD3z1F7nzK/Wpllb3fBMb5bGj189G7/868Jyf5g2b2M5oiL7b0yvlwW36nueyUMMQujqNwNc5zylpkBmBDnLkklzAhBNf/xcTCXwDgqLUa0mUvr1tJwq+m/QDREdIlHSaoY2M6v4Cz00LZwgM8y+0M0yU4XwE4kJ3odFck99yDLEYVt9IhZP1CgAThF5yKJ0zuRL5O3i02KOCB7Alqlxb5qmco0FS4BOK3yuiB9sOePff31/dOKomTV+d+ZM/jkef/+myNUjjlTsVD9usZSL+WSorlOdv72gLuxhEs1tWaw/pXp3uGJhYWFhYWFhYWFhYWFhYWFhYWFhYWFhYWFhcSX+BZxFwNoAKAAA"],["서보모터 각도 바꾸기.ent","서보모터","H4sICPR8GmsC/2Jhc2ljLTA4LmVudADtV01v2zYYzk8xdE4cSZY/0uOyy4AUKIYWWxEHBi29lmhLpEJSku0gQA/BNrS9Ld0uwW5bt2GHDMmwXPaHYvc/jKRsx06Twai9BsP0ILGolx/v1/OSlIAo3o4Z7YIryl1Oycb6YUrUHEc/JW4/645jTdu53LLsmrVRMjc+AhIuEJPqN/6fODJoW+WeG49K+0cG9uTTqA/MgbFZMgiKQL2Pvz999/Jq9NNvo8uvlZy7DMdC9ezvHzXlpKZsNw3b6tfbNbfTlGOaRl8Ja6ZqDlSzoZtiEEM+OguAtFhCWu1ECEpabojdXj41RgxFXA3bJ0kYHiiZTJOACIjI5QfHm6U51TU/YHQnyOZU32i+pZhBDEi0MOncqW2zdJ/OeV8HcTUVvM6WUUgZIj60OAj5z1L6ntq5dUXmB0Pu4GXWRcxLMKEtXy4cUyZaJInawN5bvmlUmsYSQURZJ2BJI1lG972qzPtVLZlLbqUxQg2xjBkZwiqoLiXeP0W1Nhx6rkPZap6V6yv7hjPKg07PXTdtqn5PBGbgPgRt0u4wYI3DdKXg7qzOG79CaM/3kjXypnoYQd3u9x+cN4GThL3UG6ybN8ROoZcEtYfgjRv7mYAurBRcq7E6ceLDeqPb7adrJM7O0M+qcZQ9BHEO1J86pvOT/alUpI5qHjMsQMkZVVMegwioPu47DCA/1oHooXUvO9SCfMqj0pERY1ckDBauCWm/YaphHpbqOaZEj8ywJwLZshxH9gWA/UBdFWynJq02OjiEhIVqenm7TTNgLZdGMSXKgW35wwZbXb6NI+QD347AwyiXtqmwyjz1lUIRyJA9W3WVu243revf/7y+OrdUv549i56co1gzcd0RTuNjum6vxXV7Cdftu10/UHSgCfEmDPAShkTut1WuyE7o6wthOYoregUdpgaEVeMDXW8j1puuNrX3+vzN+M3J+O2L0vjtd6OXp6XxV6+l9dI8FWAOoeQ7eE9yrn62QNKQuj353kEhB2UuEVgMdNb6eUkag8mTgf+lbNbtvP1cuWhXdH2gEFSXWa5adsM2b36nvc/v69U1l8fL1Lxh0tT8fUcJ7qeOCh8lOrgy/NDBBLy4X1I+pZjjdqgiI1gCx3mSVBEv3uYn1TxL+g8/jn65LFl5UlPEMJKLTKbMBl1+M351dn1xcpPMNsPBotZpMFMUJnqWjvR0xSl/hKwRppfhuyFNvLmJmH8OKHyKo/nVXDXoUyTmZflWJgX5DV3nzKo4k6xt1U1dm1PjR69fjF79cWO5lSaND7EcEZ79O6ZXp4TbskxT5yECzhX79R6ucp4QTZCZQMyypNMcA3iTDywDEwGsg9x8q5Y7UvLFhE62+uoyXERSxKcyR8tmZuVfe8e6hGOkN7NPVLHMVCH8TOAQD2FRHMj7QIYY7MkjYrFHbgXACAofUy+ZM/mWeC8/WnRXiHuwqzluTtI0bWNOYyAThs+T+ORsdHE5+vXndyfnJbltjS6uSuO/TkffnuXpesKQDJ8syV2aMD6fD1l4svj3FjS6AQ69uVcaqQNVvR1vFChQoECBAgUKFChQoECBAgUKFChQoECBAv89/A3ZEcL8ACgAAA=="]];
  function ownPreviewCatalog(){return previewModuleProjects.map(([name,module,data])=>({name,module,basic:true,blob:new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))])}));}
  function listNotice(){
    if(!textbookAccessOpen())return expiredNotice;
    if(showingPreviewSamples)return list.querySelector('button')?'공개 미리보기용 기본 코드입니다. 예제 이름을 눌러 바로 실행하세요. 교과서 원본은 참가자용에 있습니다.':'이 메뉴의 교과서 원본은 참가자용에서 열 수 있습니다.';
    return list.querySelector('button')?'예제 이름을 클릭하면 별도 실행창에 열려요. 내 작품은 바뀌지 않아요.':fullCatalog?'전체 테스트 예제 모음 파일을 이 브라우저에 한 번 등록해 주세요.':'예제 모음을 찾지 못했어요.';
  }
  filter.onchange=()=>{stopPreview();render();status.textContent=listNotice();};

  function packagedCatalog(){
    async function readCatalog(complete){
      const response=await fetch(complete?'./workshop-examples/catalog-all.json':'./workshop-examples/catalog.json',{signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw Error('catalog');
      const p=await response.json();
      if(p.type!=='bkst-entry-preloaded-v1'||!Array.isArray(p.files)||p.files.length!==(complete?51:34))throw Error('format');
      const names=new Set();
      const files=p.files.map(item=>{
        const basic=item?.kind==='basic', module=typeof item?.name==='string'&&(basic?(Object.hasOwn(descriptions,item.module)&&item.module):moduleFor(item.name));
        if(!module||!/\.ent$/i.test(item.name)||names.has(item.name)||!(basic?/^basic-\d{2}\.ent$/:/^example-\d{2}\.ent$/).test(item.file))throw Error('format');
        names.add(item.name);
        return {name:item.name,module,basic,url:'./workshop-examples/'+item.file};
      });
      return {files,complete};
    }
    if(!preloaded)preloaded=readCatalog(true)
      .catch(error=>{if(fullCatalog)throw error;return readCatalog(false);})
      .catch(error=>{preloaded=undefined;throw error;});
    return preloaded;
  }
  const moduleByChapter={'2-2-1':'버튼','2-2-2':'초음파 센서','2-2-3':'빛 센서','2-2-4':'가변저항','2-2-5':'조이스틱','2-3-1':'LED','2-3-2':'7세그먼트','2-3-3':'수동버저','2-3-5':'네오픽셀'};
  const projectByGroup={5:'3-1-1.',6:'3-1-2.',7:'3-2-1.',8:'3-2-2.'};
  function moduleFor(name){
    if(Object.values(projectByGroup).some(prefix=>name.startsWith(prefix)))return '프로젝트';
    if(/^4-1-[1-3]-예제[1-2]\./.test(name))return '인공지능 예제';
    if(/^4-2-[1-3]\./.test(name))return '인공지능 프로젝트';
    const chapter=name.match(/^2-[23]-[1-5]-예제([1-4])\./);
    if(!chapter)return '';
    return name.startsWith('2-3-4-')?(chapter[1]==='1'?'DC 모터':'서보모터'):moduleByChapter[name.slice(0,5)]||'';
  }
  function getDb(){
    if(!reading)reading=new Promise((resolve,reject)=>{
      const req=indexedDB.open('bkst-workshop-textbook-examples',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('packs');
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    }).catch(error=>{reading=undefined;throw error;});
    return reading;
  }
  async function catalogIO(value){
    const db=await getDb(), storageKey=fullCatalog?'all-v2':'v1';
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('packs',value?'readwrite':'readonly'), store=tx.objectStore('packs');
      const op=value?store.put(value,storageKey):store.get(storageKey);
      tx.oncomplete=()=>resolve(op.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }
  function render(){
    list.replaceChildren();
    const add=(label, predicate, prefix)=>{
      const row=document.createElement('section'),title=document.createElement('strong');
      title.textContent=label;row.append(title);
      for(const file of catalog.filter(predicate)){
        const button=document.createElement('button');button.type='button';
        button.textContent=file.name.replace(prefix,'').replace(/\.ent$/i,'');
        button.setAttribute('aria-pressed',String(selected===file));
        button.onclick=()=>{selected=file;list.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));startExample(file);};
        row.append(button);
      }
      if(row.childElementCount>1)list.append(row);
    };
    const type=filter.value;
    filter.title=descriptions[type]||'이 모둠에 배정된 프로젝트의 전체 코드';
    if(type==='모둠 프로젝트'){
      const projectPrefix=/^3-\d-\d\.\s*/;
      if(!fullCatalog&&assignment.project)add('배정 프로젝트',f=>f.module==='프로젝트'&&f.name.startsWith(projectByGroup[group]),projectPrefix);
      if(fullCatalog||hasAllTextbookExamples)add(fullCatalog?'교과서 프로젝트':'다른 프로젝트',f=>f.module==='프로젝트'&&(fullCatalog||!assignment.project||!f.name.startsWith(projectByGroup[group])),projectPrefix);
    }else{
      add('기본 코드',f=>f.module===type&&f.basic,/^$/);
      add('교과서 예제',f=>f.module===type&&!f.basic,/^(?:[24]-[1-3]-[1-5]-예제[1-4]|4-2-[1-3])\.\s*/);
    }
  }
  function stopPreview(){
    request++;busy=false;external.hidden=true;downloadable=undefined;frameKey=undefined;frame.onload=null;frame.removeAttribute('src');frame.hidden=true;copy.disabled=true;selected=undefined;
  }
  function enforceTextbookDeadline(){
    if(textbookAccessOpen())return;
    if(selected&&!selected.basic)stopPreview();
    catalog=catalog.filter(file=>file.basic);
    if(!catalog.length)catalog=ownPreviewCatalog();
    setCompleteCatalog(false);
    if(!filter.value)filter.value=filters[0];
    install.hidden=true;render();status.textContent=expiredNotice;
  }
  setTimeout(enforceTextbookDeadline, Math.max(0,textbookAccessEnds-Date.now()));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforceTextbookDeadline();});
  copy.disabled=true;
  if(textbookPractice){q('h2').textContent=fullCatalog?'전체 모듈·교과서 예제 테스트':group+'모둠 · 교과서 코드 연습장';open.hidden=true;copy.textContent='블록 가져오기';}
  render();close.hidden=emb;close.textContent='모둠 자료';close.onclick=()=>location.assign('./activities.html#practice');
  open.onclick=async()=>{
    render();status.textContent='예제 목록을 확인하고 있어요.';
    showingPreviewSamples=false;
    setCompleteCatalog(false);
    if(!textbookAccessOpen()){enforceTextbookDeadline();list.querySelector('button')?.click();return;}
    try{const packaged=await packagedCatalog();catalog=packaged.files;setCompleteCatalog(packaged.complete);install.hidden=true;}
    catch{
      let local=null; try{local=await catalogIO();}catch{}
      if(local?.length){catalog=local;install.hidden=!fullCatalog;}
      else{catalog=ownPreviewCatalog();showingPreviewSamples=true;install.hidden=!fullCatalog;}
    }
    if(!dialog.isConnected)return;
    if(!textbookAccessOpen()){enforceTextbookDeadline();list.querySelector('button')?.click();return;}
    render();status.textContent=listNotice();
    list.querySelector('button')?.click();
  };
  install.onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files?.[0];input.value='';if(!file||!dialog.isConnected)return;
    if(!textbookAccessOpen()){enforceTextbookDeadline();return;}
    if(file.size>16*1024*1024){status.textContent='16MB 이하의 연수용 예제 모음 파일을 선택해 주세요.';return;}
    install.disabled=true;stopPreview();
    try{
      const p=JSON.parse(await file.text());
      if(p.type!==(fullCatalog?'bkst-entry-owner-test-v2':'bkst-entry-examples-v1')||!Array.isArray(p.files)||!p.files.length||p.files.length>(fullCatalog?60:30))throw Error('format');
      const names=new Set(), files=p.files.map(f=>{
        const basic=fullCatalog&&f?.kind==='basic';
        const module=typeof f?.name==='string'&&(basic?(Object.hasOwn(descriptions,f.module)&&f.module):moduleFor(f.name));
        if(typeof f?.name!=='string'||f.name.length>130||!/\.ent$/i.test(f.name)||!module||names.has(f.name)||typeof f.data!=='string'||!f.data||f.data.length>5*1024*1024)throw Error('format');
        names.add(f.name);
        return {name:f.name,module,basic,blob:new Blob([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))])};
      });
      if(!textbookAccessOpen()){enforceTextbookDeadline();return;}
      catalog=files;showingPreviewSamples=false;
      try{await catalogIO(files);status.textContent='이 브라우저에 등록했어요. 예제를 골라 열어 보세요.';}
      catch{status.textContent='이 창에 예제를 열었어요. 브라우저 저장 설정 때문에 다음에 다시 등록해야 할 수 있어요.';}
      render();
    }catch{status.textContent='연수용 교과서 예제 모음 파일을 읽지 못했어요. 기존 예제는 그대로예요.';}
    finally{install.disabled=false;}
  };
  async function startExample(file){
    if(!file.basic&&!textbookAccessOpen()){enforceTextbookDeadline();return;}
    const id=++request;busy=true;copy.disabled=true;external.hidden=true;downloadable=undefined;
    status.textContent=file.name+'을(를) 열고 있어요.';
    try{
      let blob=file.blob;
      if(!blob){
        const response=await fetch(file.url,{signal:AbortSignal.timeout(18000)});
        if(!response.ok)throw Error('fetch');
        blob=await response.blob();
      }
      if(id!==request)return;
      if(!file.basic&&!textbookAccessOpen()){enforceTextbookDeadline();return;}
      const aiNeedsOfficial=file.module.startsWith('인공지능');
      if(aiNeedsOfficial){downloadable=blob;external.hidden=false;}
      const usesFullPreview=fullCatalog||hasAllTextbookExamples;
      const i=file.module==='프로젝트'?Object.values(projectByGroup).findIndex(prefix=>file.name.startsWith(prefix)):-1;
      const circuit=[
        [/^2-2-1-예제[23]/,'button-two'],[/^2-2-5-/, 'joystick-basic'],
        [/^2-3-1-예제1/,'sos-led'],[/^2-3-1-예제2/,'brightness-led'],
        [/^2-3-1-예제3/,'tv-led'],[/^2-3-1-예제4/,'memory-led'],
        [/^2-3-4-예제3/,'servo-spin'],[/^3-1-1\./,'living-led'],[/^3-1-2\./,'scarecrow'],
        [/^3-2-1\./,'lunch-led'],[/^3-2-2\./,'fire-project'],
      ].find(([id])=>id.test(file.name))?.[1]||({
        '버튼':'button-one','초음파 센서':'sonar-basic','빛 센서':'light-basic','가변저항':'pot-basic',
        '조이스틱':'joystick-basic','LED':'led-basic','수동버저':'buzzer-basic','DC 모터':'motor-basic',
        '서보모터':'servo-basic','네오픽셀':'neo-basic'
      })[file.module];
      const isTv=circuit==='tv-led';
      const key=file.module+(i>=0?':'+i:'')+(circuit?':'+circuit:'');
      if(frameKey!==key||typeof frame.contentWindow?.WorkshopPreviewExample!=='function'){
        const url=new URL(textbookPractice?'./entry-native.html':location.href,location.href);
        url.searchParams.set('group',String(group));url.searchParams.set('mode',modeKey);
        url.searchParams.set('embedded','1');url.searchParams.set('examplePreview','1');url.searchParams.set('exampleModule',file.module);if(usesFullPreview||i>=0){url.searchParams.set('catalog','all');if(i>=0)url.searchParams.set('projectDemo',String(i));}
        if(circuit)url.searchParams.set('exampleCircuit',circuit);else url.searchParams.delete('exampleCircuit');
        url.searchParams.delete('recovered');frame.src=url.href;frameKey=key;
        await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('load')),16000);frame.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});});
      }
      frame.hidden=false;
      for(let checks=0;checks<120&&typeof frame.contentWindow?.WorkshopPreviewExample!=='function';checks++){
        if(id!==request)return;
        await new Promise(resolve=>setTimeout(resolve,100));
      }
      if(id!==request||typeof frame.contentWindow?.WorkshopPreviewExample!=='function')return;
      if(!await frame.contentWindow.WorkshopPreviewExample(blob))throw Error('file');
      if(id!==request)return;
      copy.disabled=false;
      status.textContent=!textbookAccessOpen()?expiredNotice+' 시작하기를 눌러 실행하세요.':isTv?'시작한 뒤 무대를 클릭하고 ←·→ 키로 엔트리봇을 움직여 보세요. 모니터와의 거리에 따라 실제 핀 출력이 달라져요.':aiNeedsOfficial?'코드는 이 창에서 확인할 수 있어요. 카메라·음성·AI 모델이 필요한 동작은 원본 .ent를 받아 공식 엔트리에서 불러와 검증해 주세요.':textbookPractice?'시작하기를 눌러 가상 모듈에서 실행해 보세요.':'시작하기로 실행해 보세요. 필요한 블록을 선택하거나 복사한 뒤 ‘블록 가져오기’를 누르면 작성창에 바로 붙여넣어요.';
    }catch{if(id===request)status.textContent='예제를 열지 못했어요. 예제 이름을 다시 눌러 주세요.';}
    finally{if(id===request){busy=false;if(copy.disabled&&!status.textContent.includes('못했어요'))status.textContent='아직 엔트리가 준비되지 않았어요. 예제 이름을 다시 눌러 주세요.';}}
  }
  copy.onclick=()=>{
    if(selected&&!selected.basic&&!textbookAccessOpen()){enforceTextbookDeadline();return;}
    if(!textbookPractice&&!Entry.engine?.isState('stop')){status.textContent='내 작품을 먼저 정지한 뒤 블록을 가져와 주세요.';return;}
    let blocks;try{blocks=frame.contentWindow?.WorkshopCopiedExample?.();}catch{}
    if(!blocks){status.textContent='가져올 블록을 먼저 우클릭해 ‘복사’를 선택해 주세요.';return;}
    if(textbookPractice){
      try{sessionStorage.setItem(exampleCopyKey,JSON.stringify({blocks,at:Date.now()}));}
      catch{status.textContent='이 브라우저에서는 블록을 옮길 수 없어요. 코드작성창에서 예제를 다시 열어 주세요.';return;}
      if(emb){window.parent.postMessage({type:'workshop-textbook-copy-ready'},location.origin);return;}
      const url=new URL('./entry-native.html',location.href);url.searchParams.set('group',String(group));url.searchParams.set('mode',modeKey);location.assign(url.href);return;
    }

  };
}

async function packEnt(project,assets){
  const encode=new TextEncoder(), body=encode.encode(JSON.stringify(project));
  function header(name, length, type){
    const b=new Uint8Array(512), put=(at,s)=>b.set(encode.encode(s),at), oct=(n,k)=>n.toString(8).padStart(k-1,'0')+'\0';
    put(0,name);put(100,oct(type==='5'?493:420,8));put(108,oct(0,8));put(116,oct(0,8));put(124,oct(length,12));put(136,oct(Math.floor(Date.now()/1000),12));b.fill(32,148,156);put(156,type);put(257,'ustar\0');put(263,'00');put(148,b.reduce((a,c)=>a+c,0).toString(8).padStart(6,'0')+'\0 ');
    return b;
  }
  const chunks=[header('temp/',0,'5')];
  const add=(name,value,size)=>chunks.push(header(name,size,'0'),value,new Uint8Array((512-size%512)%512));
  add('temp/project.json',body,body.length);
  for(const [path,blob] of assets||[])add('temp/'+path,blob,blob.size);
  chunks.push(new Uint8Array(1024));
  const tar=new Blob(chunks);
  return new Response(tar.stream().pipeThrough(new CompressionStream('gzip'))).blob();
}
if(textbookPractice){setupExamples();byId('workshop-examples')?.click();}
else start().catch(e=>{byId('workshop-note').textContent='편집기를 불러오지 못했어요: '+e.message;console.error(e.stack||e);});

})();

