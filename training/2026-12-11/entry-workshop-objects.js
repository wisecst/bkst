/* Official Entry Offline catalogue. Artwork: Naver Connect Foundation, Entry
 * (https://playentry.org/terms/copyright). The catalogue is loaded on demand. */
(() => {
  'use strict';
  const origin = 'https://raw.githubusercontent.com/entrylabs/entry-offline/154378993eb63739325b94b7834859f8841a4db0/src/renderer/resources/';
  const source = 'https://playentry.org/terms/copyright';
  const limits = { mediaBytes: 13 * 1024 * 1024, catalogueBytes: 8 * 1024 * 1024, perPage: 12 };
  const names = {
    entrybot_friends: '엔트리봇 친구들', animal: '동물', animal_land: '동물', people: '사람', stuff: '물건',
    background: '배경', interface: '인터페이스', environment: '자연환경', food: '음식', architect: '건축물',
    plant: '식물', vehicles: '탈것', fantasy: '판타지',
  };
  const imageTypes = { svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
  const validId = x => typeof x === 'string' && /^[a-z0-9]{28,40}$/i.test(x);
  const pictureType = picture => picture.imageType || 'png';
  const filePath = (filename, leaf) => filename.slice(0, 2) + '/' + filename.slice(2, 4) + '/' + leaf;
  const pictureUrl = (p, thumb = false) => origin + 'uploads/' + filePath(p.filename, (thumb ? 'thumb/' : 'image/') + p.filename + '.' + pictureType(p));
  const soundUrl = s => origin + 'uploads/' + filePath(s.filename, s.filename + s.ext);
  const label = item => String(item.label?.ko || item.name || '').slice(0, 80);
  const validPicture = p => p && validId(p.filename) && Object.hasOwn(imageTypes, pictureType(p)) &&
    Number.isInteger(p.dimension?.width) && p.dimension.width > 0 && Number.isInteger(p.dimension?.height) && p.dimension.height > 0;
  const validSound = s => s && validId(s.filename) && s.ext === '.mp3' && Number.isFinite(s.duration) && s.duration >= 0;
  const category = o => Object.hasOwn(names, o.category?.main) ? o.category.main : 'other';
  // Pinned educational asset: 네이버 커넥트재단 엔트리 오프라인 주사위 원본 6종.
  // https://playentry.org/terms/copyright · same release as origin above.
  // Available even if the external catalogue is slow or inaccessible.
  const diceFaces = [
    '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',
  ];
  const localDice = {
    name:'주사위', search:'주사위 dice', cat:'stuff', sub:'stuff_others', vector:false,
    thumb:'data:image/png;base64,'+diceFaces[0],
  };
  function getLocalDice(){
    return {name:localDice.name,isBackground:false,sounds:[],pictures:diceFaces.map((bytes,i)=>({
      name:'주사위 _'+(i+1), width:i===2?204:205,height:205,
      blob:new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:'image/png'}),
    }))};
  }
  let catalogPromise;

  async function fetchBounded(url, cap, signal) {
    const res = await fetch(url, { credentials: 'omit', cache: 'default', signal });
    if (!res.ok) throw Error('엔트리 자료를 불러오지 못했어요 (' + res.status + ').');
    if (Number(res.headers.get('content-length')) > cap) {
      await res.body?.cancel();
      throw Error('용량이 큰 자료예요. 다른 오브젝트를 선택해 주세요.');
    }
    if (!res.body) throw Error('엔트리 자료가 비어 있어요.');
    const reader = res.body.getReader();
    const chunks = [];
    let used = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      used += value.byteLength;
      if (used > cap) {
        await reader.cancel();
        throw Error('용량이 큰 자료예요. 다른 오브젝트를 선택해 주세요.');
      }
      chunks.push(value);
    }
    if (!used) throw Error('엔트리 자료가 비어 있어요.');
    return new Blob(chunks, { type: res.headers.get('content-type') || '' });
  }
  function timeout(fn) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    return fn(ctrl.signal).catch(err => {
      if (err?.name === 'AbortError') throw Error('엔트리 자료 응답이 늦어요. 잠시 뒤 다시 시도해 주세요.');
      throw err;
    }).finally(() => clearTimeout(timer));
  }
  function readCatalog() {
    if (!catalogPromise) catalogPromise = timeout(async signal => {
      const blob = await fetchBounded(origin + 'db/sprites.json', limits.catalogueBytes, signal);
      const entries = JSON.parse(await blob.text());
      if (!Array.isArray(entries)) throw Error('엔트리 목록 형식이 바뀌었어요.');
      const objects = entries.filter(o => o?.type === '_system_' && label(o) && Array.isArray(o.pictures) &&
        o.pictures.length && o.pictures.every(validPicture) && (o.sounds == null || Array.isArray(o.sounds) && o.sounds.every(validSound)));
      if (!objects.length) throw Error('표시할 엔트리 오브젝트가 없어요.');
      return objects;
    }).catch(err => { catalogPromise = undefined; throw err; });
    return catalogPromise;
  }
  function getObject(entry) {
    return timeout(async signal => {
      const images = [], sounds = [];
      let capacity = limits.mediaBytes;
      for (const p of entry.pictures) {
        const type = imageTypes[pictureType(p)];
        const blob = await fetchBounded(pictureUrl(p), capacity, signal);
        if (blob.type.split(';')[0] !== type) throw Error('엔트리 그림 파일의 형식이 올바르지 않아요.');
        images.push({ name: label(p), blob, width: p.dimension.width, height: p.dimension.height });
        capacity -= blob.size;
      }
      for (const s of entry.sounds || []) {
        const blob = await fetchBounded(soundUrl(s), capacity, signal);
        if (!/^audio\/(mpeg|mp3)$/.test(blob.type.split(';')[0])) throw Error('엔트리 소리 파일의 형식이 올바르지 않아요.');
        sounds.push({ name: label(s), blob, duration: s.duration, ext: s.ext });
        capacity -= blob.size;
      }
      return { name: label(entry), isBackground: category(entry) === 'background', pictures: images, sounds };
    });
  }
  function mount(dialog, { perform, addCatalogObject, addGraphic, addText, pictureFile, samples }) {
    const body=dialog.querySelector('[data-picker-body]'), confirm=dialog.querySelector('[data-confirm]');
    body.innerHTML=`
      <div class="entry-picker-top"><div class="entry-picker-tabs" role="tablist" aria-label="오브젝트 추가 방법">
        <button type="button" role="tab" id="object-tab-select" aria-controls="object-select" data-tab="select">오브젝트 선택</button>
        <button type="button" role="tab" id="object-tab-upload" aria-controls="object-upload" data-tab="upload">파일 올리기</button>
        <button type="button" role="tab" id="object-tab-draw" aria-controls="object-draw" data-tab="draw">새로 그리기</button>
        <button type="button" role="tab" id="object-tab-text" aria-controls="object-text" data-tab="text">글상자</button>
      </div><input class="entry-picker-search" type="search" aria-label="오브젝트 이름 검색" placeholder="오브젝트 이름 검색"></div>
      <div class="entry-picker-browser" id="object-select" role="tabpanel" aria-labelledby="object-tab-select">
        <nav class="entry-picker-cats" aria-label="오브젝트 대분류"></nav>
        <div class="entry-picker-results">
          <div class="entry-picker-controls"><label data-sub-wrap>소분류 <select aria-label="소분류"></select></label>
            <label><input type="checkbox" data-vector> 벡터 모아보기</label>
          </div><p class="entry-picker-message" role="status"></p><div class="entry-picker-grid"></div>
          <div class="entry-picker-pager"><button type="button" data-prev>이전</button><span data-page></span><button type="button" data-next>다음</button></div>
          <p class="entry-picker-source">출처: <a rel="noopener noreferrer" target="_blank" href="${source}">엔트리 오프라인 · 네이버 커넥트재단</a></p>
        </div>
        <aside class="entry-picker-selected" aria-label="선택한 오브젝트"><strong>선택(0)</strong><div data-picked></div></aside>
      </div>
      <div class="entry-picker-form" id="object-upload" role="tabpanel" aria-labelledby="object-tab-upload" hidden>
        <label>모양 파일 <input type="file" data-file multiple accept="image/png,image/jpeg,image/webp"></label>
        <label>추가할 종류 <select data-file-type><option value="sprite">오브젝트</option><option value="background">배경</option></select></label>
        <p>PNG · JPG · WebP, 파일당 3MB 이하</p><div data-file-list aria-label="올린 파일"></div>
      </div>
      <div class="entry-picker-form" id="object-draw" role="tabpanel" aria-labelledby="object-tab-draw" hidden>
        <div class="entry-picker-format"><label>색 <input type="color" data-ink value="#315fc9"></label><label>굵기 <input type="range" data-width min="1" max="24" value="5"></label><button type="button" data-clear>지우기</button></div>
        <canvas width="480" height="270" aria-label="그리기 도화지"></canvas><p>그림을 그린 뒤 추가하기를 눌러 무대에 올려요.</p>
      </div>
      <div class="entry-picker-form" id="object-text" role="tabpanel" aria-labelledby="object-tab-text" hidden>
        <div class="entry-picker-format"><label>글꼴 <select data-font><option value="sans-serif">고딕</option><option value="serif">명조</option><option value="monospace">고정폭</option></select></label>
          <button type="button" data-effect="bold" aria-label="굵게" aria-pressed="false"><b>가</b></button><button type="button" data-effect="underLine" aria-label="밑줄" aria-pressed="false"><u>가</u></button><button type="button" data-effect="italic" aria-label="기울임" aria-pressed="false"><i>가</i></button><button type="button" data-effect="strike" aria-label="취소선" aria-pressed="false"><s>가</s></button>
          <label>글씨색 <input type="color" data-foreground value="#000000"></label><label>배경색 <input type="color" data-background value="#ffffff"></label>
          <label>쓰기 방식 <select data-line><option value="single">한 줄 쓰기</option><option value="multi">여러 줄 쓰기</option></select></label>
        </div><textarea rows="1" data-text aria-label="글상자 내용" placeholder="글상자의 내용을 입력해 주세요."></textarea>
      </div>`;
    const q=s=>body.querySelector(s), tabs=[...body.querySelectorAll('[data-tab]')], controls=q('.entry-picker-controls');
    const input=q('.entry-picker-search'), nav=q('.entry-picker-cats'), grid=q('.entry-picker-grid');
    const sub=q('.entry-picker-controls select'), vector=q('[data-vector]'), msg=q('.entry-picker-message');
    const picked=q('[data-picked]'), file=q('[data-file]'), fileList=q('[data-file-list]'), words=q('[data-text]');
    const canvas=q('canvas'), ctx=canvas.getContext('2d');
    const categories=[['','전체'],['entrybot_friends','엔트리봇'],['people','사람'],['animal','동물'],['plant','식물'],['vehicles','탈것'],['architect','건물'],['food','음식'],['environment','환경'],['fantasy','판타지'],['stuff','물건'],['interface','인터페이스'],['background','배경'],['samples','실습 예시']];
    const subLabels={land:'땅',water:'물',flying:'하늘',others:'기타',outdoor:'실외',indoor:'실내',nature:'자연',space:'우주',drink:'음료',vegetables:'채소',meat:'고기',building:'건물',monument:'기념물',living:'생활',hobby:'취미',tree:'나무',flower:'꽃',grass:'풀',website:'웹',game:'게임'};
    const selected=new Map(), files=new Set();
    let entries=[], page=0, cat='entrybot_friends', active='select', pending, result='', stroke=null, drawn=false;
    const local=[{...localDice,add:()=>addCatalogObject(getLocalDice())},...samples.map(x=>({...x,cat:x.isBackground?'background':'samples',vector:true,sample:true}))];
    const updateConfirm=()=>{confirm.disabled=active==='select'?!selected.size:active==='upload'?!files.size:active==='draw'?!drawn:false;};
    function renderPicked(){
      picked.previousElementSibling.textContent='선택('+selected.size+')';
      picked.replaceChildren();
      for(const item of selected.values()){
        const b=document.createElement('button');b.type='button';b.textContent=item.name+' ×';
        b.setAttribute('aria-label',item.name+' 선택 해제');b.onclick=()=>{selected.delete(item);render();};picked.append(b);
      }
      updateConfirm();
    }
    function render(){
      const search=input.value.trim().toLocaleLowerCase('ko');
      for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.cat===cat));
      const base=search?[...entries,...local]:cat==='samples'?local.filter(item=>item.sample):[...entries,...local].filter(item=>!cat||item.cat===cat);
      const lastSub=sub.value;
      const uniqueSubs=[...new Set(base.map(x=>x.sub).filter(key=>key&&subLabels[key.split('_').at(-1)]))];
      sub.replaceChildren(new Option('전체',''),...uniqueSubs.map(key=>new Option(subLabels[key.split('_').at(-1)],key)));
      if(uniqueSubs.includes(lastSub))sub.value=lastSub;
      q('[data-sub-wrap]').hidden=!uniqueSubs.length;
      const filtered=base.filter(item=>(!sub.value||item.sub===sub.value)&&(!vector.checked||item.vector)&&(!search||item.search?.includes(search)||item.name.toLocaleLowerCase('ko').includes(search)));
      const n=Math.max(1,Math.ceil(filtered.length/20));page=Math.min(n-1,Math.max(0,page));
      msg.textContent=result||(!filtered.length?'검색 결과가 없어요.':filtered.length+'개');
      grid.replaceChildren();
      for(const item of filtered.slice(page*20,page*20+20)){
        const b=document.createElement('button'), img=new Image(), name=document.createElement('span');
        b.className='entry-picker-card';b.type='button';b.title=item.name;b.setAttribute('aria-pressed',String(selected.has(item)));
        img.alt='';img.loading='lazy';img.decoding='async';img.src=item.thumb;
        img.onerror=()=>{if(item.fallback&&img.src!==item.fallback)img.src=item.fallback;else img.remove();};
        name.textContent=item.name;b.append(img,name);
        b.onclick=()=>{
          if(selected.has(item))selected.delete(item);else selected.set(item,item);
          b.setAttribute('aria-pressed',String(selected.has(item)));renderPicked();
        };
        grid.append(b);
      }
      q('[data-page]').textContent=(page+1)+' / '+n;
      q('.entry-picker-pager').hidden=n<2;
      q('[data-prev]').disabled=page===0;q('[data-next]').disabled=page===n-1;
      renderPicked();
    }
    for(const [key,name] of categories){
      const b=document.createElement('button');b.type='button';b.dataset.cat=key;b.textContent=name;
      b.onclick=()=>{cat=key;input.value='';sub.value='';page=0;render();grid.parentElement.scrollTop=0;};nav.append(b);
    }
    const refresh=()=>{page=0;render();grid.parentElement.scrollTop=0;};
    input.oninput=()=>{sub.value='';refresh();};sub.onchange=vector.onchange=refresh;
    q('[data-prev]').onclick=()=>{page--;render();grid.parentElement.scrollTop=0;};
    q('[data-next]').onclick=()=>{page++;render();grid.parentElement.scrollTop=0;};
    function tab(key,focus=false){
      active=key;for(const b of tabs){
        const on=b.dataset.tab===key;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;
        q('#object-'+b.dataset.tab).hidden=!on;if(on&&focus)b.focus();
      }
      input.hidden=key!=='select';dialog.querySelector('[role=status]').textContent='';updateConfirm();
    }
    tabs.forEach((b,i)=>{
      b.onclick=()=>tab(b.dataset.tab);
      b.onkeydown=e=>{
        const j={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
        if(j!==undefined){e.preventDefault();tab(tabs[j].dataset.tab,true);}
      };
    });
    file.onchange=()=>{
      for(const f of file.files)files.add(f);
      file.value='';renderFiles();
    };
    function renderFiles(){
      fileList.replaceChildren();
      for(const f of files){
        const b=document.createElement('button');b.type='button';b.textContent=f.name+' ×';
        b.setAttribute('aria-label',f.name+' 제거');b.onclick=()=>{files.delete(f);renderFiles();};fileList.append(b);
      }
      updateConfirm();
    }
    q('[data-clear]').onclick=()=>{ctx.clearRect(0,0,480,270);drawn=false;stroke=null;updateConfirm();};
    function paint(e){
      const r=canvas.getBoundingClientRect(), x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*270/r.height;
      ctx.strokeStyle=q('[data-ink]').value;ctx.lineWidth=+q('[data-width]').value;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(stroke?.x??x-.1,stroke?.y??y);ctx.lineTo(x,y);ctx.stroke();stroke={x,y};drawn=true;updateConfirm();
    }
    canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);paint(e);};
    canvas.onpointermove=e=>{if(stroke&&canvas.hasPointerCapture(e.pointerId))paint(e);};
    canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{stroke=null;};
    const isMulti=()=>q('[data-line]').value==='multi';
    q('[data-line]').onchange=()=>{words.rows=isMulti()?4:1;words.value=isMulti()?words.value:words.value.replace(/[\r\n]+/g,' ');};
    words.onkeydown=e=>{if(!isMulti()&&e.key==='Enter'&&!e.isComposing)e.preventDefault();};
    words.oninput=()=>{if(!isMulti()&&/[\r\n]/.test(words.value))words.value=words.value.replace(/[\r\n]+/g,' ');};
    body.querySelectorAll('[data-effect]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));});
    confirm.onclick=()=>perform(async()=>{
      if(active==='select'){
        for(const item of [...selected.values()]){await item.add();selected.delete(item);renderPicked();}
      }else if(active==='upload'){
        for(const f of [...files]){await pictureFile(f,false,q('[data-file-type]').value==='background');files.delete(f);renderFiles();}
      }else if(active==='draw'){
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
        if(!blob)throw Error('그림을 저장하지 못했어요.');
        await addGraphic('새 그림',false,blob,480,270);q('[data-clear]').click();
      }else{
        const opts={font:q('[data-font]').value,colour:q('[data-foreground]').value,background:q('[data-background]').value,lineBreak:isMulti()};
        body.querySelectorAll('[data-effect]').forEach(b=>opts[b.dataset.effect]=b.getAttribute('aria-pressed')==='true');
        addText(words.value.trim()||'글상자',opts);words.value='';
      }
    });
    const load=async()=>{
      if(entries.length||pending)return;
      result='엔트리 오브젝트를 불러오는 중…';render();pending=true;
      try{
        entries=(await readCatalog()).filter(o=>o._id!=='55eaaf2be443a90e6afe5f6e').map(o=>({name:label(o),search:(label(o)+' '+(o.label?.en||'')).toLocaleLowerCase('ko'),
          cat:category(o),sub:o.category?.sub,vector:o.pictures[0].imageType==='svg',
          thumb:pictureUrl(o.pictures[0],true),fallback:pictureUrl(o.pictures[0]),
          add:async()=>addCatalogObject(await getObject(o))}));
        result='';
      }catch(e){result=e.message+' 주사위, 실습 예시, 파일 올리기는 계속 사용할 수 있어요.';}
      finally{pending=false;render();}
    };
    return {open(){selected.clear();files.clear();renderFiles();tab('select',true);render();load();}};
  }
  window.EntryWorkshopObjects = Object.freeze({ mount });
})();
