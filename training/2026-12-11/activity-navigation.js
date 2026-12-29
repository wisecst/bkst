(()=>{'use strict';
const iceOnly=new URLSearchParams(location.search).get('view')==='icebreaker';
if(iceOnly){
 const back=document.querySelector('.intro-bar a');if(back)back.href='./activities.html?view=icebreaker#icebreaker';
 const footer=document.createElement('footer'),credit=document.createElement('small');
 footer.className='workshop-footer lesson-navigation';footer.setAttribute('aria-label','자료 제작');
 credit.className='workshop-footer-credit';credit.textContent='© 2026 B.K.Son · All rights reserved.';footer.append(credit);
 document.body.append(footer);document.body.classList.add('workshop-footer-active');
 return;
}
const common=window.phycomNavigation;
if(!common)return;
const tabPage=Boolean(document.querySelector('.activity-page'));
const activeId=()=>tabPage?(location.hash==='#practice'?'practice':'icebreaker'):(document.querySelector('.intro-wrap')?'icebreaker':'practice');
const catalogue=common.trainingSections;
const embedded=window.parent!==window;
const home=()=>embedded?window.parent.postMessage('phycom-home',location.origin):location.assign('./');
const navigation=common.create({catalogue,renderChoices:window.renderTrainingHomeChoices,home,previous(){},next(){},fullscreen(){},select(id){
 const item=catalogue.find(x=>x.id===id);
 if(!item||(tabPage&&id===activeId()))return;
 if(id==='icebreaker'||id==='practice'){
  if(tabPage)location.hash=id;
  else location.assign(item.path);
  return;
 }
 if(!embedded)location.assign(item.path);
 else window.parent.postMessage({type:'training-open',id},location.origin);
}});
navigation.element.classList.add('training-activity-footer');
navigation.element.setAttribute('aria-label','연수 하단 이동');
navigation.element.querySelectorAll('[data-action]:not([data-action="home"],[data-action="modules"]),.lesson-position').forEach(el=>el.hidden=true);
const credit=document.createElement('small');
credit.className='workshop-footer-credit';
credit.textContent='© 2026 B.K.Son · All rights reserved.';
navigation.element.append(credit);
document.body.append(navigation.element);
document.body.classList.add('workshop-footer-active');
const oldHome=document.querySelector('.activity-top [data-home]');
if(oldHome)oldHome.hidden=true;
const sync=()=>navigation.update(activeId());
addEventListener('hashchange',sync);sync();
})();
