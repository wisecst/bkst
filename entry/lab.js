(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const player=new URLSearchParams(location.search).has('goal');
 if(player)document.body.classList.add('goal-player');
 const official = 'https://playentry.org';
 const key = 'entry-editor-local-project-v1';
 document.body.classList.add('editor-mode');
 $('activity').textContent='작품 만들기';

 $('editorTools').hidden=false;
 const status=message=>{ $('status').textContent=message; };
 const initial=()=>Entry.getStartProject(official+'/lib/entry-js/images/');
 const stop=()=>{if(!Entry.engine.isState('stop'))return Entry.engine.toggleStop();};
 try {
   if (!globalThis.Entry?.init) throw Error('공식 EntryJS 자산을 불러올 수 없습니다.');
   Entry.init($('workspace'),{
     type:player?'minimize':'workspace', libDir:official+'/lib', entryDir:'/entry-js', baseUrl:official,
     modalContainer:document.body, fonts:[], objectaddable:true, objectEditable:true,
     objectdeletable:true, sceneEditable:true, pictureeditable:true, soundeditable:true,
     variableEnable:true, listEnable:true, functionEnable:true, messageEnable:true,
     hardwareEnable:false, projectsaveable:false
   });
   if (player){
     const goal=Entry.getStartProject(official+'/lib/entry-js/images/');
     goal.objects[0].script=EntrySample.goalScript();Entry.loadProject(goal);Entry.engine.toggleRun();return;
   }
   const saved=localStorage.getItem(key);
   const starter=initial();
   if(!saved){
     starter.variables ??= [];
     starter.variables.push({id:'localCount',name:'클릭 횟수',variableType:'variable',value:0,visible:true,x:30,y:24,object:null});
     starter.variables.push({id:'localResponse',name:'입력한 색',variableType:'variable',value:'',visible:true,x:30,y:60,object:null});
     starter.objects[0].script=JSON.stringify([[
       {id:'clickStart',type:'when_object_click',params:[null],x:64,y:64},
       {id:'clickMove',type:'move_x',params:[{id:'clickAmount',type:'number',params:['30']},null]},
       {id:'increment',type:'change_variable',params:['localCount',{id:'one',type:'number',params:['1']},null]},
       {id:'question',type:'ask_and_wait',params:[{id:'prompt',type:'text',params:['어떤 색을 좋아하나요?']},null]},
       {id:'useAnswer',type:'set_variable',params:['localResponse',{id:'answerState',type:'get_canvas_input_value',params:[null]},null]}
     ]]);
   }
   Entry.loadProject(saved?JSON.parse(saved):starter);
   const dialog=$('editorLibrary');
   let libraryType='object';
   const titles={object:'오브젝트 추가하기',picture:'모양 추가하기',sound:'소리 추가하기'};
   function openLibrary(type){
     libraryType=type;
     $('libraryText').hidden=type!=='object';
     $('libraryTitle').textContent=titles[type];
     $('libraryItem').textContent=type==='sound'?'테스트 신호음':'엔트리봇';
     if(!dialog.open)dialog.showModal();
   }
   Entry.addEventListener('openSpriteManager',()=>openLibrary('object'));
   Entry.addEventListener('openPictureManager',()=>openLibrary('picture'));
   Entry.addEventListener('openSoundManager',()=>openLibrary('sound'));
   $('libraryText').onclick=()=>{
     dialog.close();
     try{
       const popup=new EntryTool.Popup({container:document.body,isShow:false,theme:'entry',data:{data:{data:[]}}});
       popup.on('close',()=>popup.remove());
       popup.on('write',item=>{
         const format=item.effects || {};
         Entry.container.addObject({
           id:Entry.generateHash(),name:item.text.slice(0,20),objectType:'textBox',text:item.text,
           sprite:{pictures:[],sounds:[]},options:{...format,font:item.font,colour:format.color,
           background:format.backgroundColor,strike:!!format.through,lineBreak:item.writeType!=='one'}
         },0);
         popup.remove();
       });
       popup.show({type:'write'});
     }catch(err){status('글상자 편집기를 열지 못했습니다 · '+err.message);}
   };
   $('libraryClose').onclick=()=>dialog.close();
   $('libraryItem').onclick=()=>{
     try{
       const model=initial().objects[0];
       if(libraryType==='object'){
         model.id=Entry.generateHash();model.name='엔트리봇 '+(Entry.exportProject().objects.length+1);
         model.script='[]';delete model.scene;
         Entry.container.addObject(model,0);
       } else if(libraryType==='picture'){
         const picture=structuredClone(model.sprite.pictures[0]);
         picture.id=Entry.generateHash();Entry.playground.addPicture(picture);
       } else {
         const rate=8000,count=1600,bytes=new Uint8Array(44+count),dv=new DataView(bytes.buffer);
         const tag=(pos,value)=>{for(let i=0;i<value.length;i++)bytes[pos+i]=value.charCodeAt(i);};
         tag(0,'RIFF');dv.setUint32(4,count+36,true);tag(8,'WAVE');tag(12,'fmt ');dv.setUint32(16,16,true);
         dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,rate,true);dv.setUint32(28,rate,true);
         dv.setUint16(32,1,true);dv.setUint16(34,8,true);tag(36,'data');dv.setUint32(40,count,true);
         for(let i=0;i<count;i++)bytes[44+i]=128+Math.round(42*Math.sin(2*Math.PI*440*i/rate));
         Entry.playground.addSound({id:Entry.generateHash(),name:'테스트 신호음',duration:count/rate,fileurl:'data:audio/wav;base64,'+btoa(String.fromCharCode(...bytes))});
       }
       dialog.close();
     }catch(err){status('추가 실패 · '+err.message);dialog.close();}
   };
   $('editorGoal').onclick=()=>{
     const frame=document.createElement('iframe');
     frame.title='목표 작품 실행기';frame.className='goalFrame';frame.src='./index.html?goal=1';
     $('goalHeading').textContent='목표 작품';$('closeGoal').textContent='학습 시작';
     $('goalMount').replaceChildren(frame);$('goal').showModal();
   };
   $('closeGoal').onclick=()=>$('goal').close();
   $('goal').addEventListener('close',()=>$('goalMount').replaceChildren());
   $('run').onclick=()=>{if(Entry.engine.isState('stop'))Entry.engine.toggleRun();};
   $('stop').onclick=stop;
   $('editorSave').onclick=async()=>{
     try{await stop();localStorage.setItem(key,JSON.stringify(Entry.exportProject()));status('이 브라우저에 저장했습니다. 같은 주소에서 다시 열 수 있습니다.');}
     catch(err){status('저장 실패 · '+err.message);}
   };
   $('run').disabled=$('stop').disabled=$('editorSave').disabled=false;
   status(saved?'이 브라우저에 저장된 작품을 열었습니다.':'시작하기를 누른 뒤 무대의 엔트리봇을 클릭해 보세요.');
 }catch(err){status('편집기를 열지 못했습니다 · '+err.message);}
})();