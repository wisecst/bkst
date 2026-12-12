/* Native Entry AI palette adapter. Services are not proxied or emulated. */
(function () {
  'use strict';
  function install(Entry, save) {
    const dialog=document.createElement('dialog');
    dialog.className='workshop-feature-dialog';
    dialog.setAttribute('aria-labelledby','workshop-ai-title');
    const label=document.createElement('h2'), content=document.createElement('div'), status=document.createElement('p'), close=document.createElement('button');
    label.id='workshop-ai-title'; status.setAttribute('role','status'); close.type='button';close.textContent='닫기';close.onclick=()=>dialog.close();
    dialog.append(label,content,status,close);document.body.append(dialog);
    const note=(value)=>{const p=document.createElement('p');p.textContent=value;content.append(p);};
    const open=(title)=>{label.textContent=title;content.replaceChildren();status.textContent='';if(!dialog.open)dialog.showModal();};
    Entry.addEventListener('openAIUtilizeBlockManager',()=>{
      if(!Entry.engine.isState('stop'))return;
      open('인공지능 블록 불러오기');
      note('읽어주기·번역은 엔트리 블록을 작품에 추가할 수 있어요. 실행은 엔트리 서비스 연결에 따라 달라지며, 입력 문장이 외부 서비스에 전송될 수 있어요. 개인정보는 입력하지 마세요.');
      const list=document.createElement('ul');
      content.append(list);
      for(const item of Object.values(Entry.AI_UTILIZE_BLOCK_LIST||{})){
        if(typeof item?.name!=='string')continue;
        const title=typeof item.title==='string'?item.title:(item.title?.ko||item.name);
        const li=document.createElement('li');
        li.style.marginBlock='.45rem';
        list.append(li);
        if(!['tts','translate'].includes(item.name)){
          li.textContent=title+' · 이 실습실에서 실행 미지원';
          continue;
        }
        const button=document.createElement('button');
        button.type='button';
        const update=()=>{const added=(Entry.aiUtilizeBlocks||[]).includes(item.name);button.disabled=added;button.textContent=title+(added?' (추가됨)':' 추가');return added;};
        update();
        li.append(button);
        button.onclick=()=>{
          try{
            if(!Entry.engine.isState('stop'))throw Error('먼저 실행을 정지해 주세요.');
            Entry.playground.addAIUtilizeBlocks([{name:item.name}],true,true);
            if(!update())throw Error('블록을 추가하지 못했어요.');
            Entry.creationChangedEvent?.notify();save?.();
            status.textContent=title+' 블록을 추가했어요.';
          }catch(e){status.textContent=e.message||'블록을 추가하지 못했어요.';}
        };
      }
      if(!list.children.length)status.textContent='인공지능 블록 목록을 불러오지 못했어요.';
    });
    Entry.addEventListener('openAIUtilizeTrainManager',()=>{
      open('인공지능 모델 학습');note('아직 실습실에서 지원하지 않아요. 공식 엔트리에 로그인해 모델을 학습하거나 저장해 주세요.');
    });
    Entry.addEventListener('openMLInputPopup',()=>{
      open('인공지능 모델 입력');note('이 실습실은 모델 연결을 지원하지 않아요. 공식 엔트리에서 해당 작품을 열어 확인해 주세요.');
    });
  }
  window.WorkshopAI=Object.freeze({install});
})();
