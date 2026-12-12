// Configuration must contain a publishable key, never a secret or service-role key.
import { config } from './ice-board-config.js?v=20261211-live';
const $=s=>document.querySelector(s);
const params=new URLSearchParams(location.search),instructor=params.get('instructor')==='1';
const form=$('#join'), submit=form.querySelector('button[type=submit]'), roleButton=$('#board-role');
const hostInput=form.elements.hostCode;
let invite='',publicOpen=false,guestBusy=false,joined=false; const isRoomCode=value=>/^[0-9a-f]{32}$/i.test(value||'');
function updateJoinButton(){submit.disabled=!api||(!instructor&&!invite&&!publicOpen);}
roleButton.textContent=instructor?'참가자 화면으로':'강사 로그인';
roleButton.onclick=()=>{const next=new URL(location.href);if(instructor)next.searchParams.delete('instructor');else next.searchParams.set('instructor','1');location.replace(next.href);};
if(instructor){
 $('#join-title').textContent='강사 로그인';submit.textContent='로그인';$('#join-help').textContent='강사용 코드는 참가자와 공유하지 마세요.';
 for(const el of form.querySelectorAll('[data-participant]')){el.hidden=true;el.querySelector('input').disabled=true;}
 form.querySelector('[data-instructor]').hidden=false;hostInput.disabled=false;hostInput.required=true;hostInput.focus({preventScroll:true});
}
window.addEventListener('message',event=>{
 if(instructor||event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='bkst-ice-join'||!isRoomCode(event.data.code))return;
 invite=event.data.code;
 updateJoinButton();
 if(form.hidden===false&&$('#status').dataset.inviteNotice){delete $('#status').dataset.inviteNotice;note('');}
});
const node=(name, text, cls)=>{const e=document.createElement(name);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const note=s=>$('#status').textContent=s;
const check=r=>{if(r.error)throw r.error;return r.data;};
const authKey=instructor?'workshop-room-instructor-joined':'workshop-room-joined';
const photos=new Map(),cards=new Map();
let api,uid,refreshTimer,busy=false,queued=false,isHost=false,deleteReady=false,deleting=false,latestPosts=[],picked=new Set(),currentFocus,activePoster;
let pinnedSignature='';
const drawKey=()=> 'workshop-picked:'+config.url+':'+uid;
const saveDraw=()=>{try{localStorage.setItem(drawKey(),JSON.stringify([...picked]));}catch{}};
const randomIndex=n=>{const limit=2**32-((2**32)%n),a=new Uint32Array(1);do{crypto.getRandomValues(a)}while(a[0]>=limit);return a[0]%n};
const updateDraw=()=>{$('#draw').disabled=!isHost||!latestPosts.some(p=>!picked.has(p.owner));};
function organizeGallery(){
 const gallery=$('#gallery');
 let next=gallery.firstElementChild;
 for(const post of latestPosts){
  const card=cards.get(post.owner)?.el;
  if(!card)continue;
  const hide=isHost&&picked.has(post.owner);
  if(card.hidden!==hide)card.hidden=hide;
  if(card===next)next=next.nextElementSibling;
  else gallery.insertBefore(card,next);
 }
}
function renderPinned(){
 organizeGallery();
 const panel=$('#pinned-posters'), strip=$('#pinned-list');
 const byOwner=new Map(latestPosts.map(post=>[post.owner,post]));
 const ordered=isHost?[...picked].map(owner=>byOwner.get(owner)).filter(Boolean):[];
 panel.hidden=!ordered.length;
 const last=ordered.at(-1);
 $('#draw-result').textContent=last?last.name+' · '+last.school+' ('+ordered.length+'명 선정)':'';
 const signature=JSON.stringify(ordered.map(({owner,path,name,school})=>[owner,path,name,school]));
 if(signature===pinnedSignature)return;
 pinnedSignature=signature;
 strip.replaceChildren(...ordered.map((post,i)=>{
  const tile=node('li'),open=node('button',undefined,'pinned-preview'),img=node('img'),label=node('strong',(i+1)+'. '+post.name);
  open.type='button';open.disabled=true;open.setAttribute('aria-label',post.name+' 포스터 크게 보기');
  img.alt='';open.append(img,label,node('small',post.school));tile.append(open);
  imageFor(post.path).then(src=>{if(open.isConnected){img.src=src;open.disabled=false;}}).catch(()=>{img.hidden=true;});
  open.onclick=()=>enlarge(post,img.src,open);
  const remove=node('button','삭제','poster-delete pinned-delete');
  remove.type='button';remove.setAttribute('aria-label',post.name+' 포스터 삭제');
  remove.onclick=()=>{if(deleteReady&&!deleting&&confirm(post.name+' 포스터와 하트·댓글을 삭제할까요?'))deletePosts([post]);};
  tile.append(remove);
  return tile;
 }));
}
function closeRemovedPoster(posts){
 if(!activePoster||posts.some(post=>post.owner===activePoster.owner&&post.path===activePoster.path))return;
 activePoster=null;
 const modal=$('#large');
 if(modal.open){modal.close();modal.querySelector('img').removeAttribute('src');}
 if(window.parent!==window&&params.get('embedded')==='1')parent.postMessage({type:'bkst-ice-poster-dismiss'},location.origin);
}
function enlarge(post,src,opener){
 if(!src)return;
 currentFocus=opener;activePoster={owner:post.owner,path:post.path};
 if(window.parent!==window&&params.get('embedded')==='1'){
  parent.postMessage({type:'bkst-ice-poster-open',url:src,label:post.name+' · '+post.school,alt:post.name+' 포스터'},location.origin);
  return;
 }
 $('#large-title').textContent=post.name+' · '+post.school;
 const modal=$('#large'),im=modal.querySelector('img');
 modal.style.removeProperty('--poster-ratio');
 im.src=src;im.alt=post.name+' 포스터';modal.showModal();fitLargePoster();
}

function fitLargePoster(){
 const modal=$('#large'),im=modal.querySelector('img');
 if(im.naturalWidth&&im.naturalHeight)modal.style.setProperty('--poster-ratio',im.naturalWidth/im.naturalHeight);
}
$('#large img').addEventListener('load',fitLargePoster);
$('#large').addEventListener('close',()=>{activePoster=null;currentFocus?.focus({preventScroll:true});});
window.addEventListener('message',event=>{
 if(event.origin===location.origin&&event.source===parent&&event.data?.type==='bkst-ice-poster-closed'){activePoster=null;currentFocus?.focus({preventScroll:true});}
});
$('#draw').onclick=()=>{
 if(!isHost)return;
 const ready=latestPosts.filter(x=>!picked.has(x.owner));
 if(!ready.length)return;
 const winner=ready[randomIndex(ready.length)];
 picked.add(winner.owner);saveDraw();updateDraw();renderPinned();updateDeletes();
};
$('#redraw').onclick=()=>{if(isHost&&confirm('추첨 기록만 초기화할까요? 포스터는 지워지지 않아요.')){picked.clear();saveDraw();updateDraw();renderPinned();updateDeletes();$('#draw-result').textContent='';}};

function debounce(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refresh().catch(()=>note('갤러리를 잠시 불러오지 못했어요. 자동으로 다시 연결을 시도해요.')),220);}
function updateDeletes(){
 const bulk=$('#delete-all');bulk.hidden=!(deleteReady&&isHost);
 bulk.disabled=deleting||!latestPosts.length;
 for(const button of $('#pinned-list').querySelectorAll('.pinned-delete')){button.hidden=!(deleteReady&&isHost);button.disabled=deleting;}
 for(const [owner,card] of cards){card.remove.hidden=!(deleteReady&&(isHost||owner===uid));card.remove.disabled=deleting;}
}
async function removePost(post){
 check(await api.storage.from('workshop-images').remove([post.path]));
 check(await api.rpc('workshop_unpublish',{post_id:post.owner}));
}
async function deletePosts(posts){
 if(!deleteReady||deleting)return;
 deleting=true;updateDeletes();
 let removed=0,failed=0;
 try{
  for(const post of posts){
   try{await removePost(post);removed++;}catch{failed++;}
  }
  await refresh();
  note(failed?'삭제 '+removed+'장 · '+failed+'장은 처리하지 못했어요. 남은 카드에서 다시 시도해 주세요.':removed+'장의 포스터를 삭제했어요.');
 }catch{note('삭제 후 갤러리를 다시 불러오지 못했어요. 잠시 후 확인해 주세요.');}
 finally{deleting=false;updateDeletes();}
}
$('#delete-all').onclick=()=>{
 if(!deleteReady||!isHost||deleting||!latestPosts.length)return;
 const posts=latestPosts.slice();
 if(prompt('현재 보이는 포스터 '+posts.length+'장과 하트·댓글을 모두 삭제합니다. 되돌릴 수 없어요. 계속하려면 전체 삭제라고 입력하세요.')!=='전체 삭제')return;
 deletePosts(posts);
};
async function imageFor(path){
 if(!photos.has(path)){const b=check(await api.storage.from('workshop-images').download(path));photos.set(path,URL.createObjectURL(b));}
 return photos.get(path);
}
function updateCard(post,comments,hearts){
 let c=cards.get(post.owner);
 if(!c){
  const el=node('article'),h=node('h3',post.name),meta=node('p',post.school,'meta'),open=node('button',undefined,'preview'),img=node('img');
  open.type='button'; open.setAttribute('aria-label',post.name+' 포스터 크게 보기');img.alt=post.name+' 포스터';img.loading='lazy';open.append(img);open.disabled=true;
  imageFor(post.path).then(url=>{img.src=url;open.disabled=false;}).catch(()=>open.textContent='이미지를 불러오지 못했어요.');
  open.onclick=()=>enlarge(post,img.src,open);
  const heart=node('button');heart.type='button';heart.title='좋아요';const list=node('ul',undefined,'comments');list.setAttribute('aria-label','댓글');
  const form=node('form',undefined,'reply'),input=node('input'),send=node('button','등록');input.required=true;input.maxLength=280;input.placeholder='따뜻한 댓글 남기기';input.setAttribute('aria-label','댓글 내용');send.type='submit';form.append(input,send);
  form.onsubmit=async ev=>{ev.preventDefault();if(!input.value.trim())return;send.disabled=true;try{check(await api.rpc('workshop_reply',{post_id:post.owner,comment_text:input.value.trim()}));input.value='';debounce();}catch{note('댓글을 등록하지 못했어요. 잠시 후 다시 시도해 주세요.');}finally{send.disabled=false;}};
  const remove=node('button','삭제','poster-delete');remove.type='button';remove.hidden=true;
  remove.setAttribute('aria-label',post.name+' 포스터 삭제');
  remove.onclick=()=>{if(deleteReady&&(isHost||post.owner===uid)&&!deleting&&confirm(post.name+' 포스터와 하트·댓글을 삭제할까요?'))deletePosts([post]);};
  const tools=node('div',undefined,'poster-tools');tools.append(heart,remove);
  el.append(h,meta,open,tools,list,form);$('#gallery').append(el);c={el,heart,list,remove,comments:null};cards.set(post.owner,c);
 }
 const mine=hearts.some(x=>x.owner===uid&&x.active);
 c.heart.setAttribute('aria-pressed',String(mine));c.heart.textContent=(mine?'♥':'♡')+' '+hearts.filter(x=>x.active).length;
 c.heart.onclick=async()=>{c.heart.disabled=true;try{check(await api.rpc('workshop_react',{post_id:post.owner,liked:!mine}));debounce();}catch{note('하트를 저장하지 못했어요. 다시 눌러 주세요.');}finally{c.heart.disabled=false;}};
 const signature=comments.map(x=>x.id).join();
 if(c.comments!==signature){c.comments=signature;c.list.replaceChildren(...comments.map(x=>{let li=node('li');li.append(node('strong',x.name+' '),document.createTextNode(x.body));return li;}));}
}
async function refresh(){
 if(busy){queued=true;return;}busy=true;
 try{
  const reply=await Promise.all([api.from('workshop_post').select('*').order('created_at',{ascending:true}),api.from('workshop_comment').select('*').order('created_at',{ascending:true}),api.from('workshop_heart').select('*')]);
  const [posts,comments,hearts]=reply.map(check),ids=new Set(posts.map(x=>x.owner));
  for(const [key,card] of cards)if(!ids.has(key)){card.el.remove();cards.delete(key);URL.revokeObjectURL(photos.get(key+'/poster.jpg'));photos.delete(key+'/poster.jpg');}
  for(const post of posts)updateCard(post,comments.filter(x=>x.post===post.owner),hearts.filter(x=>x.post===post.owner));
  latestPosts=posts;closeRemovedPoster(posts);renderPinned();updateDraw();updateDeletes();$('#upload').hidden=instructor||isHost||ids.has(uid);$('#gallery').hidden=false;note(posts.length?posts.length+'개 포스터':'첫 번째 포스터를 기다리고 있어요.');
 } finally {busy=false;if(queued){queued=false;debounce();}}
}
function clearGuestGallery(){
 const gallery=$('#gallery');
 if($('#large').open)$('#large').close();
 $('#large img').removeAttribute('src');
 gallery.replaceChildren();gallery.hidden=true;
 for(const url of photos.values())URL.revokeObjectURL(url);
 photos.clear();
}
async function refreshGuest(){
 if(instructor||joined||guestBusy||!api)return;
 guestBusy=true;
 try{
  const rows=check(await api.rpc('workshop_public_gallery'));
  if(joined)return;
  publicOpen=Array.isArray(rows);
  updateJoinButton();
  if(!publicOpen){
   clearGuestGallery();delete $('#gallery').dataset.guest;
   if(!invite){$('#status').dataset.inviteNotice='true';note('전체 열람은 12월 12일 자정까지예요. 참가 링크가 있으면 기존 입장 권한을 확인할 수 있어요.');}
   return;
  }
  $('#join-help').textContent='소속과 이름을 입력하면 포스터를 올릴 수 있어요. 게시한 포스터와 소속·이름은 12월 12일 자정까지 누구나 볼 수 있어요. 학생 정보나 개인 대화는 올리지 마세요.';
  const gallery=$('#gallery');
  const signature=JSON.stringify(rows);
  if(gallery.dataset.guest!==signature){
   clearGuestGallery();
   gallery.dataset.guest=signature;
   for(const post of rows){
    const card=node('article'),preview=node('button',undefined,'preview'),img=node('img');
    preview.type='button';preview.disabled=true;preview.setAttribute('aria-label',post.name+' 포스터 크게 보기');
    img.alt=post.name+' 포스터';img.loading='lazy';preview.append(img);
    preview.onclick=()=>enlarge(post,img.src,preview);
    imageFor(post.path).then(url=>{if(preview.isConnected){img.src=url;preview.disabled=false;}}).catch(()=>{preview.textContent='이미지를 불러오지 못했어요.';});
    card.append(node('h3',post.name),node('p',post.school,'meta'),preview);gallery.append(card);
   }
  }
  gallery.hidden=false;
  note(rows.length?rows.length+'개 포스터 · 읽기 전용':'첫 번째 포스터를 기다리고 있어요.');
 }catch{
  if(!joined){publicOpen=false;updateJoinButton();clearGuestGallery();delete $('#gallery').dataset.guest;if(!invite)note('갤러리 참여 설정을 확인 중이에요. 참가 링크가 있다면 그 링크로 열어 주세요.');}
 }finally{guestBusy=false;}
}
async function show(){
 joined=true;
 clearGuestGallery();
 $('#join').hidden=true;
 try{isHost=check(await api.rpc('workshop_is_host'))===true;}catch{isHost=false;}
 if(isHost){try{picked=new Set(JSON.parse(localStorage.getItem(drawKey())||'[]'));}catch{}}
 $('#host-tools').hidden=!isHost;
 try{deleteReady=check(await api.rpc('workshop_delete_ready'))===true;}catch{deleteReady=false;}
 updateDeletes();

 let channel=api.channel('workshop-board-updates');
 for(const table of ['workshop_post','workshop_comment','workshop_heart'])channel=channel.on('postgres_changes',{event:'*',schema:'public',table},debounce);
 channel.subscribe(status=>{if(status==='SUBSCRIBED')debounce();});
 await refresh();
 setInterval(()=>{if(document.visibilityState==='visible')debounce();},12000);
}
async function shrink(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>30*1024*1024)throw Error('PNG, JPG, WebP 이미지(30MB 이하)를 골라 주세요.');
 const bitmap=await createImageBitmap(file);try{
  const c=document.createElement('canvas');const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=c.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);
  for(const quality of [.9,.83,.75]){
   const b=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',quality));
   if(b?.size&&b.size<=1950000)return b;
  }
  throw Error('글씨가 읽히는 크기로 줄이기 어려운 이미지예요. 다른 파일로 시도해 주세요.');
 }finally{bitmap.close();}
}
if(!config.url||!config.key.startsWith('sb_publishable_')){
 $('#join button').disabled=true;note('아직 공유 보드가 열리지 않았어요.');
}else{
 try{
  const {createClient}=globalThis.supabase;
  api=createClient(config.url,config.key,{auth:{storageKey:instructor?'workshop-board-instructor-auth':'workshop-board-auth'}});
  const session=check(await api.auth.getSession()).session;uid=session?.user.id;
  if(uid&&localStorage.getItem(authKey)===uid&&(!instructor||check(await api.rpc('workshop_is_host'))===true))await show();
  if(!instructor&&!joined){await refreshGuest();setInterval(refreshGuest,12000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshGuest();});}
  updateJoinButton();
 }catch{note('보드 연결을 확인할 수 없어요. 인터넷 연결을 확인해 주세요.');}
}
if(window.parent!==window&&!instructor)window.parent.postMessage({type:'bkst-ice-ready'},location.origin);
$('#join').onsubmit=async e=>{
 e.preventDefault();if(!api)return;
 const data=new FormData(form),code=instructor?hostInput.value.trim():invite;
 const school=instructor?'연수 운영':String(data.get('school')||'').trim(),name=instructor?'강사':String(data.get('name')||'').trim(),button=submit;
 if((!isRoomCode(code)&&(instructor||!publicOpen))||!school||!name){note(instructor?'강사 코드를 확인해 주세요.':'소속과 이름을 확인해 주세요.');return;}
 button.disabled=true;
 try{
  if(!uid)uid=check(await api.auth.signInAnonymously()).user.id;
  if(!instructor&&publicOpen)check(await api.rpc('workshop_join_open',{school_name:school,display_name:name}));
  else check(await api.rpc('workshop_join',{code,school_name:school,display_name:name}));
  if(instructor&&check(await api.rpc('workshop_is_host'))!==true)throw Error('host');
  localStorage.setItem(authKey,uid);form.reset();await show();
 }catch{note(instructor?'강사 로그인에 실패했어요. 강사용 코드를 확인해 주세요.':'연수방에 참여하지 못했어요. 참여 기간 또는 참가 링크를 확인해 주세요.');}
 finally{updateJoinButton();}
};
$('#upload').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget, file=f.elements.image.files[0],button=f.querySelector('button');if(instructor||isHost||!file||!api||!uid)return;
 button.disabled=true;const path=uid+'/poster.jpg';
 try{
  note('이미지를 줄여서 올리는 중이에요.');
  const blob=await shrink(file);
  // Remove only this user's own incomplete earlier upload; published images cannot be removed here.
  await api.storage.from('workshop-images').remove([path]);
  check(await api.storage.from('workshop-images').upload(path,blob,{contentType:'image/jpeg',upsert:false}));
  check(await api.rpc('workshop_publish'));f.reset();await refresh();
 }catch(err){note(err instanceof Error?err.message:'업로드를 완료하지 못했어요. 잠시 후 다시 시도해 주세요.');}
 finally{button.disabled=false;}
};
