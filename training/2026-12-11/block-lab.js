(()=>{
'use strict';
const PAIRS = [[1,"수동버저","초음파 센서","수동버저","교과서 연결형"],[2,"서보모터","초음파 센서","서보모터","교과서 연결형"],[3,"초음파 센서","초음파 센서","LED","교과서 연결형"],[4,"빛 센서","빛 센서","DC 모터","교과서 연결형"],[5,"LED","빛 센서","LED","새 아이디어형"],[6,"가변저항","가변저항","수동버저","새 아이디어형"],[7,"버튼","버튼","서보모터","새 아이디어형"],[8,"DC 모터","가변저항","DC 모터","새 아이디어형"]];
const IN={
 '초음파 센서':{max:200,unit:'cm',label:'거리'},'빛 센서':{max:1023,unit:'',label:'밝기 입력값'},
 '가변저항':{max:1023,unit:'',label:'다이얼 입력값'},'버튼':{max:1,toggle:true,label:'버튼'},
 '화면 버튼':{max:1,toggle:true,label:'화면 버튼'}
};
const OUT={
 LED:{max:255,unit:'',label:'밝기 값 (0 = 꺼짐)'},'수동버저':{max:3000,unit:'Hz',label:'소리 주파수 (0 = 정지)'},
 '서보모터':{max:180,unit:'°',label:'각도'},'DC 모터':{max:255,unit:'',label:'속도 값 (0 = 정지)'},
 '화면 표시':{max:null,unit:'',label:'표시 값'}
};
const names={assign:['변수 값을 정하기','data'],map:['값 범위를 바꾸기','data'],calc:['두 값 계산하기','data'],if:['만일 조건이라면 / 아니면','logic'],repeat:['정한 횟수만큼 반복하기','flow'],emit:['출력값 정하기','hw'],stop:['출력 멈추기','hw'],wait:['가상 시간 기다리기','flow'],reset:['초시계 초기화','flow']};
const cmp={lt:(a,b)=>a<b,lte:(a,b)=>a<=b,eq:(a,b)=>a===b,gte:(a,b)=>a>=b,gt:(a,b)=>a>b,ne:(a,b)=>a!==b};
const sign={lt:'<',lte:'≤',eq:'=',gte:'≥',gt:'>',ne:'≠'}, math={add:'+',sub:'−',mul:'×',div:'÷',round:'반올림'};
function num(v,what){if(v===null||v===undefined||String(v).trim()===''||!Number.isFinite(Number(v)))throw Error(what+'에 숫자를 넣으세요.');return Number(v);}
function kits(g,mode){const t=PAIRS[g-1];return mode==='application'?(IN[t[1]]?[t[1],'화면 표시']:['화면 버튼',t[1]]):[t[2],t[3]];}
function execute(list,options){
 const v=Object.fromEntries(options.vars.map(k=>[k,0]));let secs=num(options.secs,'가상 초시계'),value=null,steps=0;const trace=[];
 const item=(f,k)=>{const key=f[k];if(key==='input')return num(options.input,'입력값');if(key==='elapsed')return secs;if(key?.startsWith('var:')&&Object.hasOwn(v,key.slice(4)))return v[key.slice(4)];if(key==='literal')return num(f[k+'Num'],'직접 입력');throw Error('블록에 사용할 값을 선택하세요.');};
 const put=(k,n)=>{if(!Object.hasOwn(v,k))throw Error('먼저 변수를 추가한 뒤 블록에서 선택하세요.');if(!Number.isFinite(n))throw Error('계산 결과가 범위를 벗어났어요.');v[k]=n;};
 const out=n=>{if(OUT[options.out].max!==null&&(n<0||n>OUT[options.out].max))throw Error(options.out+'의 가상 출력 범위는 0~'+OUT[options.out].max+'입니다.');value=n;};
 function walk(seq,depth=0){if(depth>12)throw Error('겹친 블록 단계가 너무 많아요.');for(const block of seq){if(++steps>600)throw Error('한 번에 실행할 블록이 너무 많아요. 반복 횟수를 줄이세요.');const f=block.f;
 switch(block.type){
  case 'assign':put(f.dest,item(f,'a'));break;
  case 'map':{const f0=num(f.f0,'입력 시작값'),f1=num(f.f1,'입력 끝값'),t0=num(f.t0,'출력 시작값'),t1=num(f.t1,'출력 끝값');if(f0===f1)throw Error('입력 범위 시작과 끝은 서로 달라야 해요.');const k=(item(f,'a')-f0)/(f1-f0),r=t0+(t1-t0)*(f.clamp==='yes'?Math.max(0,Math.min(1,k)):k);put(f.dest,r);break;}
  case 'calc':{const a=item(f,'a');if(f.op==='round'){put(f.dest,Math.round(a));break;}const b=item(f,'b');if(f.op==='div'&&b===0)throw Error('0으로 나눌 수 없어요.');put(f.dest,({add:()=>a+b,sub:()=>a-b,mul:()=>a*b,div:()=>a/b})[f.op]());break;}
  case 'if':{const yes=cmp[f.op](item(f,'a'),item(f,'b'));trace.push(yes?'조건 참':'조건 거짓');walk(yes?block.y:block.n,depth+1);break;}
  case 'repeat':{const n=num(f.count,'반복 횟수');if(!Number.isInteger(n)||n<0||n>25)throw Error('반복 횟수는 0~25의 정수로 정하세요.');for(let i=0;i<n;i++)walk(block.y,depth+1);break;}
  case 'emit':out(item(f,'a'));break;
  case 'stop':out(0);break;
  case 'wait':{const n=num(f.sec,'기다릴 시간');if(n<0||n>300)throw Error('기다릴 시간은 0~300초로 정하세요.');secs+=n;break;}
  case 'reset':secs=0;break;
  default:throw Error('지원하지 않는 블록입니다.');
 }
 }}walk(list);return {value,vars:v,secs,trace,steps};}
if(typeof module!=='undefined'&&module.exports)module.exports={execute,kits,PAIRS};
if(typeof document==='undefined')return;

const $=x=>document.getElementById(x),states=new Map();
let group=1,mode='bridge',current=null,dropChoice='',uid=0,last=null,dragged=null,soundContext=null;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zeroNotes=()=>({before:'',ai:'',change:'',mistake:'',feedback:'',test:''});
const opt=(choices,val,placeholder='선택')=>'<option value="">'+e(placeholder)+'</option>'+choices.map(([a,b])=>'<option value="'+e(a)+'"'+(a===val?' selected':'')+'>'+e(b)+'</option>').join('');
const varChoices=()=>current.vars.map(v=>[v,v]);
const valChoices=()=>[['input','현재 입력값'],['elapsed','초시계 값'],['literal','직접 입력'],...current.vars.map(v=>['var:'+v,v+' 변수'])];
const field=(node,key,label,choices)=>'<label>'+e(label)+' <select data-node="'+node.id+'" data-field="'+key+'">'+opt(choices,node.f[key])+'</select></label>';
const number=(node,key,label)=>'<label>'+e(label)+' <input type="number" step="any" data-node="'+node.id+'" data-field="'+key+'" value="'+e(node.f[key])+'"></label>';
const operand=(node,k,label)=>field(node,k,label,valChoices())+(node.f[k]==='literal'?number(node,k+'Num','값'):'');
function controls(n){switch(n.type){
 case 'assign':return field(n,'dest','변수',varChoices())+operand(n,'a','에 넣을 값');
 case 'map':return field(n,'dest','저장할 변수',varChoices())+operand(n,'a','변환할 값')+number(n,'f0','입력 시작')+number(n,'f1','입력 끝')+number(n,'t0','출력 시작')+number(n,'t1','출력 끝')+field(n,'clamp','범위 밖 값',[['no','그대로 변환'],['yes','끝값으로 제한']]);
 case 'calc':return field(n,'dest','저장할 변수',varChoices())+operand(n,'a','첫 값')+field(n,'op','계산',Object.entries(math))+(n.f.op==='round'?'':operand(n,'b','두 번째 값'));
 case 'if':return operand(n,'a','왼쪽 값')+field(n,'op','비교',Object.entries(sign))+operand(n,'b','오른쪽 값');
 case 'emit':return operand(n,'a',current.out+'에 줄 값');
 case 'repeat':return number(n,'count','반복 횟수');
 case 'wait':return number(n,'sec','가상 초');
 default:return '';}}
function node(type){return {id:++uid,type,f:{a:'input',b:'literal',op:type==='if'?'lt':'add',clamp:'no'},y:[],n:[]};}
function find(arr,id){for(const [i,v] of arr.entries()){if(v.id===id)return {v,arr,i};const child=find(v.y,id)||find(v.n,id);if(child)return child;}return null;}
function list(path){let a=current.blocks;for(const part of path.split('/').filter(Boolean)){const [id,arm]=part.split(':');const v=a.find(n=>n.id===Number(id));if(!v)return null;a=v[arm];}return a;}
const stackName=key=>!key?'바깥쪽':key.endsWith(':n')?'아니면 안쪽':'참일 때·반복 안쪽';
function slot(path,i){return '<div class="drop-slot" aria-hidden="true" data-put="'+e(path)+'" data-index="'+i+'"></div>';}
function zone(path){const arr=list(path)??[],name=stackName(path);
 return '<div class="zone'+(dropChoice===path?' target':'')+'" data-put="'+e(path)+'"><div class="zone-controls"><span>'+e(name)+'</span><button type="button" data-select="'+e(path)+'" aria-pressed="'+(dropChoice===path)+'">여기에 넣기</button></div>'+
 (arr.length?arr.map((n,i)=>slot(path,i)+block(n,path,i,arr.length)).join('')+slot(path,arr.length):'<p class="slot-empty">여기에 블록 놓기</p>')+'</div>';}
function block(n,path,i,len){const child=path+'/'+n.id+':';return '<div class="block '+names[n.type][1]+'"><div class="block-top"><strong draggable="true" data-drag-id="'+n.id+'" title="끌어서 옮기기">'+e(names[n.type][0])+'</strong><span class="move-tools"><button type="button" data-step="-1" data-block-id="'+n.id+'" aria-label="위로"'+(i===0?' disabled':'')+'>↑</button> <button type="button" data-step="1" data-block-id="'+n.id+'" aria-label="아래로"'+(i===len-1?' disabled':'')+'>↓</button> <button type="button" data-del="'+n.id+'" aria-label="블록 삭제">×</button></span></div><div class="fields">'+controls(n)+'</div>'+
 (n.type==='if'?zone(child+'y')+zone(child+'n'):n.type==='repeat'?zone(child+'y'):'')+'</div>';}
function showStack(){if(!list(dropChoice))dropChoice='';$('program').innerHTML=zone('');$('selected').textContent='선택 위치: '+stackName(dropChoice);}
function variableList(){$('var-list').textContent=current.vars.length?'변수: '+current.vars.join(', '):'아직 변수가 없습니다.';}
function clearOutput(){last=null;$('output').textContent='실행 전';$('sound').disabled=true;$('run-status').textContent='';$('run-status').className='';}
function showKit(){
 const key=group+':'+mode, [input,out]=kits(group,mode);
 if(!states.has(key))states.set(key,{blocks:[],vars:[],input:0,secs:0,notes:zeroNotes(),runs:[],in:input,out});
 current=states.get(key);dropChoice='';$('pair').textContent=input+' → '+out;const k=IN[input];
 $('input-control').innerHTML=k.toggle?'<label><input id="vin" type="checkbox"'+(current.input?' checked':'')+'> 버튼이 눌림</label>':'<label for="vin">'+e(k.label)+'</label><br><input id="vin" type="range" min="0" max="'+k.max+'" value="'+current.input+'" aria-label="'+e(k.label)+'"><output id="val">'+current.input+e(k.unit)+'</output>';
 $('input-control').insertAdjacentHTML('beforeend','<p class="sub"><label for="clock">가상 초시계(초) <input id="clock" type="number" min="0" step="any" value="'+e(current.secs)+'"></label></p>');
 $('output-name').textContent=out+' · '+OUT[out].label;$('sound').hidden=out!=='수동버저';
 document.querySelectorAll('[data-note]').forEach(el=>el.value=current.notes[el.dataset.note]);variableList();showStack();clearOutput();
 const u=new URL(location.href);u.searchParams.set('group',group);u.searchParams.set('mode',mode);history.replaceState(null,'',u);
}
function insert(d,path,index){const to=list(path);if(!to)return false;if(d.kind==='new'){if(!Object.hasOwn(names,d.type))return false;to.splice(Math.min(index,to.length),0,node(d.type));}
 else{const from=find(current.blocks,d.id);if(!from||path.split('/').some(p=>p.split(':')[0]===String(d.id)))return false;if(to===from.arr&&from.i<index)index--;from.arr.splice(from.i,1);to.splice(Math.max(0,Math.min(index,to.length)),0,from.v);}
 showStack();return true;}
const fmt=n=>Math.round(n*100)/100;
function run(){const st=$('run-status');try{if(!current.blocks.length)throw Error('작업판에 블록을 먼저 놓으세요.');const a=execute(current.blocks,{vars:current.vars,input:current.input,secs:current.secs,out:current.out});last=a;const k=OUT[current.out],val=a.value===null?'이 실행에서 출력 블록을 지나지 않았어요.':(a.value===0&&k.max!==null?'정지 또는 꺼짐 · ':'')+fmt(a.value)+k.unit;$('output').textContent=val;$('sound').disabled=!(current.out==='수동버저'&&a.value>=20);st.className='';st.textContent=(a.trace.length?a.trace.join(' → ')+' · ':'')+'초시계 '+fmt(a.secs)+'초'+(current.vars.length?' · '+current.vars.map(v=>v+' = '+fmt(a.vars[v])).join(', '):'');current.runs.push(IN[current.in].label+' '+current.input+IN[current.in].unit+' · 초시계 입력 '+current.secs+'초 → '+val);if(current.runs.length>8)current.runs.splice(0,current.runs.length-8);}
 catch(err){last=null;$('output').textContent='출력을 확인하지 못했어요.';$('sound').disabled=true;st.textContent=err.message;st.className='error';}}
function print(seq,depth=0){const pad='  '.repeat(depth);return seq.flatMap(n=>[pad+names[n.type][0]+' ['+Object.entries(n.f).filter(([k,v])=>v!==''&&!['clamp'].includes(k)).map(([k,v])=>k+'='+v).join(', ')+']',...(n.type==='if'?[pad+'  참:',...print(n.y,depth+2),pad+'  거짓:',...print(n.n,depth+2)]:n.type==='repeat'?print(n.y,depth+1):[])]);}
function summary(){
 const f=v=>v==='input'?current.in+' 입력값':v==='elapsed'?'초시계 값':v?.startsWith('var:')?v.slice(4):'(값 미지정)';
 const val=(a,k)=>a[k]==='literal'?a[k+'Num']||'(숫자 미입력)':f(a[k]);
 function rows(seq,pad=''){return seq.flatMap(n=>{const z=n.f;let d;
 switch(n.type){case 'assign':d=(z.dest||'(변수)')+'을 '+val(z,'a')+'(으)로 정하기';break;
 case 'map':d=val(z,'a')+'을 '+z.f0+'~'+z.f1+'에서 '+z.t0+'~'+z.t1+'로 변환해 '+(z.dest||'(변수)')+'에 저장'+(z.clamp==='yes'?' (끝값으로 제한)':'');break;
 case 'calc':d=(z.dest||'(변수)')+'에 '+(z.op==='round'?val(z,'a')+' 반올림':val(z,'a')+' '+math[z.op]+' '+val(z,'b'))+' 저장';break;
 case 'if':return [pad+'만일 '+val(z,'a')+' '+sign[z.op]+' '+val(z,'b')+'이라면',...rows(n.y,pad+'  '),pad+'아니면',...rows(n.n,pad+'  ')];
 case 'repeat':return [pad+z.count+'번 반복하기',...rows(n.y,pad+'  ')];
 case 'emit':d=current.out+'에 '+val(z,'a')+' 출력';break;
 case 'stop':d=current.out+' 출력 멈추기';break;
 case 'wait':d='가상 시간 '+z.sec+'초 기다리기';break;
 case 'reset':d='초시계 초기화';break;
 }return [pad+d];});}
 return '실행 버튼을 눌렀을 때\n'+rows(current.blocks,'  ').join('\n');}
function aiPrompt(){return '우리 모둠의 엔트리 블록 조합을 검토해 주세요. 새 아이디어를 대신 작성하지 말고, 필요한 실제 엔트리 블록이 확인되지 않으면 확인 필요라고 쓰세요. 모듈의 입력·출력, 경계값, 학생이 틀리기 쉬운 부분과 교사의 확인 질문을 점검해 주세요. 실제 보드로 시험하지 않았다면 실물 실행 미확인으로 구분해 주세요.\n\n'+group+'모둠 · '+(mode==='bridge'?'중간 과제':'응용 과제')+'\n장치: '+current.in+' → '+current.out+'\n'+summary();}
function record(){const t=current.notes;return group+'모둠 · '+(mode==='bridge'?'중간 과제':'응용 과제')+'\n장치: '+current.in+' → '+current.out+'\n\n[처음 조합]\n'+t.before+'\n\n[현재 조합]\n'+summary()+'\n\n[AI 검토]\n'+t.ai+'\n\n[수정한 블록과 이유]\n'+t.change+'\n\n[학생이 하기 쉬운 실수]\n'+t.mistake+'\n\n[피드백 질문]\n'+t.feedback+'\n\n[웹 가상 실행 기록]\n'+current.runs.join('\n')+'\n\n[직접 확인한 조건과 결과]\n'+(t.test||'실물 실행 미확인')+'\n';}
async function copy(t){try{await navigator.clipboard.writeText(t);$('record-status').textContent='복사했어요.';}catch{const a=$('copy-fallback');a.value=t;a.focus();a.select();$('record-status').textContent='텍스트를 선택했어요. 복사 단축키를 눌러 주세요.';}}
function announce(t){$('record-status').textContent=t;}
$('group').innerHTML=PAIRS.map(x=>'<option value="'+x[0]+'">'+x[0]+'모둠</option>').join('');
const q=new URLSearchParams(location.search),incoming=Number(q.get('group'));group=incoming>=1&&incoming<=8&&Number.isInteger(incoming)?incoming:1;mode=q.get('mode')==='application'?'application':'bridge';
$('group').value=group;$('mode').value=mode;
$('palette').innerHTML=Object.entries(names).map(([k,[n,c]])=>'<button type="button" draggable="true" class="'+c+'" data-add="'+k+'">'+e(n)+'</button>').join('');
$('group').addEventListener('change',e=>{group=+e.target.value;showKit();});$('mode').addEventListener('change',e=>{mode=e.target.value;showKit();});
$('variable-add').addEventListener('submit',e=>{e.preventDefault();const v=$('var-name').value.trim();if(!v||v.length>16)return announce('변수 이름을 1~16자로 적으세요.');if(current.vars.includes(v))return announce('이미 있는 변수예요.');if(current.vars.length>=12)return announce('변수는 최대 12개까지 추가할 수 있어요.');current.vars.push(v);$('var-name').value='';variableList();showStack();announce(v+' 변수를 만들었어요.');});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;
 if(b.dataset.add){insert({kind:'new',type:b.dataset.add},dropChoice,Infinity);return;}
 if(b.hasAttribute('data-select')){dropChoice=b.dataset.select;showStack();return;}
 if(b.dataset.del){const where=find(current.blocks,+b.dataset.del);if(where)where.arr.splice(where.i,1);showStack();return;}
 if(b.dataset.step){const where=find(current.blocks,+b.dataset.blockId);if(!where)return;const j=where.i+Number(b.dataset.step);if(j>=0&&j<where.arr.length){[where.arr[where.i],where.arr[j]]=[where.arr[j],where.arr[where.i]];showStack();}return;}
});
function setField(ev){const t=ev.target;
 if(t.id==='vin'){current.input=t.type==='checkbox'?(t.checked?1:0):Number(t.value);if($('val'))$('val').textContent=current.input+IN[current.in].unit;return;}
 if(t.id==='clock'){current.secs=t.value;return;}
 if(t.dataset.note){current.notes[t.dataset.note]=t.value;return;}
 if(t.dataset.field){const x=find(current.blocks,Number(t.dataset.node));if(x)x.v.f[t.dataset.field]=t.value;if(ev.type==='change'&&t.tagName==='SELECT')showStack();}}
document.addEventListener('input',setField);document.addEventListener('change',setField);
document.addEventListener('dragstart',ev=>{const v=ev.target.closest('[data-add],[data-drag-id]');if(!v||!ev.dataTransfer)return;dragged=v.dataset.add?{kind:'new',type:v.dataset.add}:{kind:'move',id:Number(v.dataset.dragId)};ev.dataTransfer.setData('text/plain',JSON.stringify(dragged));ev.dataTransfer.effectAllowed=dragged.kind==='new'?'copy':'move';});
document.addEventListener('dragover',ev=>{const to=ev.target.closest('[data-put]');if(!to||!dragged)return;ev.preventDefault();for(const x of document.querySelectorAll('.over'))if(x!==to)x.classList.remove('over');to.classList.add('over');if(ev.dataTransfer)ev.dataTransfer.dropEffect=dragged.kind==='new'?'copy':'move';});
document.addEventListener('dragend',()=>{dragged=null;document.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));});
document.addEventListener('drop',ev=>{const to=ev.target.closest('[data-put]');if(!to||!dragged)return;ev.preventDefault();insert(dragged,to.dataset.put,to.hasAttribute('data-index')?Number(to.dataset.index):Infinity);dragged=null;});
$('run').onclick=run;
$('clear').onclick=()=>{if(current.blocks.length&&!confirm('현재 과제의 작업판만 비울까요? 기록은 남습니다.'))return;current.blocks.splice(0);showStack();clearOutput();};
$('save-before').onclick=()=>{if(!current.blocks.length)return announce('첫 조합을 작업판에 만든 뒤 기록하세요.');if(current.notes.before&&!confirm('기존 첫 조합 기록을 바꿀까요?'))return;current.notes.before=summary();document.querySelector('[data-note="before"]').value=current.notes.before;announce('첫 조합을 기록했어요.');};
$('copy-ai').onclick=()=>current.blocks.length?copy(aiPrompt()):announce('먼저 작업판에 블록을 붙이세요.');
$('copy-record').onclick=()=>copy(record());
$('download').onclick=()=>{const href=URL.createObjectURL(new Blob([record()],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=href;link.download=group+'모둠-블록-실습기록.txt';link.click();setTimeout(()=>URL.revokeObjectURL(href),1000);};
$('sound').onclick=async()=>{if(!last||last.value<20)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return announce('이 브라우저는 음 재생을 지원하지 않아요.');soundContext??=new AC();if(soundContext.state==='suspended')await soundContext.resume();const o=soundContext.createOscillator(),g=soundContext.createGain();o.type='sine';o.frequency.value=last.value;g.gain.value=.07;o.connect(g);g.connect(soundContext.destination);o.start();o.stop(soundContext.currentTime+.22);};
showKit();

})();
