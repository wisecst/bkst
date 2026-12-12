/* A local Orange Board adapter. Entry's original blocks and engine execute the program. */
(() => {
'use strict';
const photos=window.WorkshopPinPhotos||{};
const boardArt=photos.board||new URL('../assets/images/OrangeBoard.png',document.currentScript.src).href;
const limit=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
const inputKinds={가변저항:'analog','빛 센서':'analog',버튼:'digital','초음파 센서':'sonar',조이스틱:'joystick'};
const kindFor=name=>/^버튼 [12]$/.test(name)?'digital':inputKinds[name];
const outputKinds={LED:['on','off','pwm'],'DC 모터':['pwm','on','off'],서보모터:['servo'],수동버저:['tone']};
// Separate textbook LED boards, using the pins shown in the corresponding wiring diagrams.
const ledColors={'빨강 LED':'#e22637','파랑 LED':'#1774ff','초록 LED':'#22ae43','노랑 LED':'#ffcb08'};
const ledCircuits={
  'sos-led':{'빨강 LED':2},'brightness-led':{'빨강 LED':3},
  'tv-led':{'빨강 LED':9,'파랑 LED':10,'초록 LED':11},
  'memory-led':{'빨강 LED':12,'초록 LED':11,'파랑 LED':10,'노랑 LED':9},
  'living-led':{'빨강 LED':9,'노랑 LED':10},
  'lunch-led':{'노랑 LED':13,'초록 LED':12},
};
function ledCircuit(key){return Object.hasOwn(ledCircuits,key)?ledCircuits[key]:{};}
// Orange Board signal paths shown in the textbook diagrams and used by the original .ent blocks.
// The editor's arbitrary student projects stay in automatic mode until manually wired.
const referenceWiring={
 'button-one':{'버튼 OUT':'D7'},
 'button-two':{'버튼 1 OUT':'D7','버튼 2 OUT':'D6'},
 'sonar-basic':{'초음파 센서 Trig':'D3','초음파 센서 Echo':'D2'},
 'light-basic':{'빛 센서 OUT':'A0'},
 'pot-basic':{'가변저항 OUT':'A0'},
 'joystick-basic':{'조이스틱 X':'A0','조이스틱 Y':'A1','조이스틱 OUT':'D7'},
 'led-basic':{'LED IN':'D3'},
 'buzzer-basic':{'수동버저 IN':'D3'},
 'motor-basic':{'DC 모터 IN':'D3'},
 'servo-basic':{'서보모터 IN':'D3'},
 'servo-spin':{'서보모터 IN':'D3'},
 'neo-basic':{'네오픽셀 IN':'D8'},
 'living-led':{'초음파 센서 Trig':'D3','초음파 센서 Echo':'D2','수동버저 IN':'D13'},
 'scarecrow':{'초음파 센서 Trig':'D7','초음파 센서 Echo':'D6','가변저항 OUT':'A0','서보모터 IN':'D3','수동버저 IN':'D11'},
 'lunch-led':{'초음파 센서 Trig':'D7','초음파 센서 Echo':'D6','LCD SDA':'A4','LCD SCL':'A5'},
 'fire-project':{'빛 센서 OUT':'A0','버튼 1 OUT':'D8','버튼 2 OUT':'D12','DC 모터 IN':'D3','LED IN':'D5'},
};
function referenceCircuit(key){return Object.hasOwn(referenceWiring,key)?referenceWiring[key]:{};}
const segmentPins=['A','B','C','D','E','F','G'];
const ledModule=name=>name==='LED'||Object.hasOwn(ledColors,name);
const outputFor=name=>ledModule(name)?outputKinds.LED:outputKinds[name];
const aliases={'가변 저항':'가변저항','빛센서':'빛 센서','초음파센서':'초음파 센서','서보 모터':'서보모터','수동 버저':'수동버저','DC모터':'DC 모터'};
const pitches=['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시'];
const staffSteps=[0,0,1,1,2,3,3,4,4,5,5,6];
// Tiny local module drawings; their labels sit beside them, so SVGs are decorative.
// Dynamic output indicators are separate and never baked into these module drawings.
const moduleArt={
  '가변저항':'<rect x="4" y="6" width="22" height="16" rx="3" fill="#167579"/><circle cx="15" cy="14" r="6.5" fill="#e6f2f3" stroke="#173f55"/><path d="M15 14l3-3M8 22v4m7-4v4m7-4v4" fill="none" stroke="#173f55" stroke-linecap="round"/>',
  '빛 센서':'<path d="M11 19v7m8-7v7" stroke="#173f55" stroke-linecap="round"/><circle cx="15" cy="13" r="8" fill="#ffe4a1" stroke="#8d5628"/><path d="M10 16l3-5 2 4 2-4 2 4" fill="none" stroke="#9b5426" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 1v2M6 3l2 2m16-2l-2 2M4 11H2m26 0h-2" stroke="#b47834" stroke-linecap="round"/>',
  '버튼':'<rect x="6" y="7" width="18" height="16" rx="3" fill="#166d7a" stroke="#17425a"/><path d="M6 11H3m3 8H3m24-8h-3m3 8h-3" stroke="#17425a" stroke-linecap="round"/><circle cx="15" cy="15" r="5" fill="#f0c56a" stroke="#684a2a"/>',
  '초음파 센서':'<rect x="2" y="5" width="26" height="17" rx="3" fill="#23749b" stroke="#17425a"/><circle cx="9" cy="13" r="4.6" fill="#e9f3f8" stroke="#183e53"/><circle cx="21" cy="13" r="4.6" fill="#e9f3f8" stroke="#183e53"/><circle cx="9" cy="13" r="2.4" fill="#a4b7c0"/><circle cx="21" cy="13" r="2.4" fill="#a4b7c0"/><path d="M10 22v4m3-4v4m4-4v4m3-4v4" stroke="#173f55"/>',
  'LED':'<path d="M11 18v9m8-9v7" stroke="#173f55" stroke-width="1.5" stroke-linecap="round"/><path d="M8 18v-6a7 7 0 0114 0v6z" fill="#e78d89" stroke="#873d49"/><path d="M7 18h16M11 11c0-2 1-3 3-4" stroke="#873d49" stroke-linecap="round" fill="none"/>',
  'DC 모터':'<path d="M25 14h4M4 10H1m3 9H1" stroke="#17425a" stroke-linecap="round"/><rect x="4" y="7" width="21" height="14" rx="4" fill="#ccdbe4" stroke="#325367"/><path d="M4 10h5v8H4" fill="#eab153" stroke="#325367"/><path d="M13 10h7m-7 4h7m-7 4h7" stroke="#557789"/>',
  '서보모터':'<path d="M5 21v5m4-5v5m4-5v5" stroke="#a7702e" stroke-linecap="round"/><rect x="4" y="8" width="21" height="13" rx="2" fill="#4688be" stroke="#285777"/><path d="M7 8h15V5H7z" fill="#edf5f9" stroke="#285777"/><circle cx="15" cy="6.5" r="1.45" fill="#285777"/><path d="M22 10h3m-3 3h3" stroke="#243b4f"/>',
  '수동버저':'<path d="M10 21v5m10-5v5" stroke="#173f55" stroke-linecap="round"/><ellipse cx="15" cy="20" rx="10" ry="3" fill="#243d50"/><path d="M5 12v8c2 4 18 4 20 0v-8" fill="#364f65" stroke="#233b4c"/><ellipse cx="15" cy="12" rx="10" ry="6" fill="#536d82" stroke="#233b4c"/><circle cx="15" cy="12" r="2.5" fill="#20364a"/>',
};

const startSelector='.entryRunButtonWorkspace_w,.entryRunButtonWorkspace_w2,.entryRunButtonWorkspace,[data-entry-sim-start]';
const css=`
.entry-sim-results[data-sim-popup]{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:1500;display:block;box-sizing:border-box;width:min(520px,calc(100% - 24px));min-width:0;padding:.65rem .75rem;background:#f6fbff;border:1px solid #83a7c1;border-radius:.75rem;color:#153d60;box-shadow:0 8px 28px #12395642;font:14px/1.42 system-ui,sans-serif}
.entry-sim-results[data-sim-popup] [data-sim-close],.entry-sim-results[data-sim-popup] [data-sim-stop]{margin-inline-start:auto;align-self:center;padding:.2rem .5rem;background:#fff;color:#173b5b;border:1px solid #a8c5d9;border-radius:.35rem;font:inherit;cursor:pointer}
@media(max-width:600px){.entry-sim-results[data-sim-popup]{right:8px;width:calc(100% - 16px);bottom:max(8px,env(safe-area-inset-bottom));}}
.entry-sim-results[data-sim-popup][hidden]{display:none!important}
.entry-sim-results[data-sim-popup] [data-sim-heading]{display:flex;gap:.35rem .75rem;flex-wrap:wrap;align-items:baseline;margin-bottom:.28rem}
.entry-sim-results[data-sim-popup] [data-sim-status]{color:#3f5d74;font-size:.8em}
.entry-sim-results[data-sim-popup] [data-sim-cards]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:.32rem;max-height:min(325px,46dvh);overflow:auto}
.entry-sim-results[data-sim-popup] .entry-sim-device{display:flex;gap:.25rem .48rem;flex-wrap:wrap;align-items:center;min-width:0;background:#fff;border:1px solid #c9ddeb;border-radius:.35rem;padding:.21rem .46rem;font-variant-numeric:tabular-nums}
.entry-sim-results[data-sim-popup] .entry-sim-device strong{white-space:nowrap;display:inline-flex;align-items:center;gap:.25rem}
.entry-sim-results[data-sim-popup] .entry-sim-module-icon{width:1.58rem;height:1.46rem;display:inline-block;flex:none}
.entry-sim-results[data-sim-popup] .entry-sim-device [data-output-pin]{overflow-wrap:anywhere;white-space:normal}
.entry-sim-results[data-sim-popup] .entry-sim-value,.entry-sim-results[data-sim-popup] .entry-sim-note-value{font-weight:700}
.entry-sim-results[data-sim-popup] .entry-sim-wait{color:#3f5d74}
.entry-sim-results[data-sim-popup] .entry-sim-meter{display:inline-block;width:2.3rem;height:.52rem;background:linear-gradient(to right,#197a6d 0 var(--sim-fill),#e2ebf4 var(--sim-fill) 100%);border:1px solid #9dbed1;border-radius:.3rem}
.entry-sim-results[data-sim-popup] .entry-sim-diode{display:inline-block;width:.6rem;height:.6rem;border:1px solid #557d99;border-radius:50%;background:#b6c5d3}
.entry-sim-results[data-sim-popup] .entry-sim-diode[data-on]{background:#28a85b;border-color:#227747}
.entry-sim-results[data-sim-popup] .entry-sim-dial{display:inline-grid;place-items:center;width:1.05rem;height:1.05rem;border:1px solid #557d99;border-radius:50%;background:#eff7fd}
.entry-sim-results[data-sim-popup] .entry-sim-dial::after{content:'';width:2px;height:.42rem;background:#226498;transform:rotate(var(--sim-angle));transform-origin:center 90%;margin-top:-.36rem}
.entry-sim-results[data-sim-popup] .entry-sim-staff{display:inline-flex;position:relative;width:2.9rem;height:1.3rem;background:repeating-linear-gradient(to bottom,transparent 0,transparent 3px,#aac3d4 3px,#aac3d4 4px);border-radius:.17rem;flex:none}
.entry-sim-results[data-sim-popup] .entry-sim-staff[data-active]{background-color:#dbf4e4}
.entry-sim-results[data-sim-popup] .entry-sim-staff b{position:absolute;left:.9rem;top:var(--note-pos);line-height:1;font-size:1.2rem;color:#06552f;transform:translateY(-48%)}
`;
const lessonArt=window.WorkshopExecutionArt||{};
const resultVisualCSS=`
@keyframes workshop-servo-spin{to{transform:rotate(360deg)}}
.entry-run-preview[data-spin] .servo-actual-horn{transform-origin:230px 536px;transform-box:view-box;animation:workshop-servo-spin var(--spin-period,2s) linear infinite;animation-direction:var(--spin-dir,normal)}
@media(prefers-reduced-motion:reduce){.entry-run-preview[data-spin] .servo-actual-horn{animation:none}}
.entry-sim-results[data-sim-popup] .entry-run-preview{flex:1 0 100%;min-width:0;display:grid;place-items:center;margin:.1rem 0;border:1px solid #d5e6f1;border-radius:.5rem;background:#eef7fd;min-height:74px}
.entry-run-figure{position:relative;display:block;width:min(100%,122px);margin:0}
.entry-run-figure img{display:block;width:100%;height:auto;max-height:104px;object-fit:contain}
.entry-run-preview[data-module="LED"] .entry-run-figure{width:min(100%,112px);aspect-ratio:1387/1134}
.entry-run-preview[data-module="LED"] .entry-run-figure img{height:auto;max-height:none}
.entry-run-preview[data-led-color] .entry-run-figure{width:min(100%,112px);aspect-ratio:1387/1134}
.entry-run-preview[data-led-color] .entry-run-figure img{height:auto;max-height:none}
.entry-run-led-light{position:absolute;left:24.8%;top:49.1%;width:20%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;background:var(--run-led-color,#ffdf21);box-shadow:0 0 14px 5px var(--run-led-color,#ffe735);opacity:var(--run-led-level,0)}
.entry-run-preview[data-module="서보모터"] svg{display:block;width:min(96%,175px);height:77px;overflow:visible}
.entry-run-preview .servo-horn-outline{fill:none;stroke:#172e46;stroke-width:17;stroke-linejoin:round}
.entry-run-preview .servo-horn-axis{fill:#e5edf2;stroke:#536e81;stroke-width:6}
.entry-run-preview[data-module="수동버저"] [data-run-note]{position:absolute;top:4%;right:-7%;display:grid;place-items:center;width:1.65em;height:1.65em;border-radius:50%;background:#ffe16a;color:#634308;font-weight:900;box-shadow:0 0 9px #ffd841}
.entry-run-variable-list:not([hidden]){display:grid;gap:.25rem;margin:.3rem 0 .45rem}
.entry-run-variable-list label{display:grid;grid-template-columns:minmax(52px,auto) minmax(100px,1fr) 3.2em;align-items:center;gap:.55rem;background:#e9f4ff;border-radius:.45rem;padding:.3rem .55rem;font-weight:750}
.entry-run-variable-list input{width:100%;margin:0;accent-color:#165c9c;touch-action:pan-y}.entry-run-variable-list output{text-align:right;font-variant-numeric:tabular-nums}
.entry-run-score{flex:1 0 100%;width:100%;min-width:0;padding:.3rem .2rem .1rem;background:#fffdf5;border:1px solid #e5dcb6;border-radius:.45rem}
.entry-run-score svg{display:block;width:100%;height:58px;overflow:visible}.entry-run-score text{font:700 8px system-ui;fill:#1d385b}.entry-run-score .staff-line{stroke:#a39566;stroke-width:1;}.entry-run-score .staff-stem{stroke:#244569;stroke-width:1.7;}.entry-run-score .staff-head{fill:#244569}.entry-run-score .staff-current{fill:#ffdd53;stroke:#dab022;stroke-width:1.2}
.entry-extra-display{flex:1 0 100%;display:grid;place-items:center;min-height:70px;background:#f0f7fd;border:1px solid #d5e6f1;border-radius:.5rem}
.entry-extra-display svg{display:block;width:100%;height:77px}.entry-lcd-lines{display:block;font:bold 1em/1.35 ui-monospace,monospace;margin:0;padding:.27em .45em;letter-spacing:.04em;color:#d3fab5;background:#124c38;border:4px solid #20574d;border-radius:4px;white-space:pre}
.entry-run-state{position:absolute;right:-4%;bottom:4%;padding:.13rem .45rem;border-radius:999px;background:#e9eff2;color:#40516b;font-size:.69rem;font-weight:800;white-space:nowrap}
.entry-run-preview[data-run-active="true"] .entry-run-state{background:#d6f5e8;color:#11624b}
.entry-run-preview[data-run-active="true"][data-module="DC 모터"] .entry-run-figure{filter:drop-shadow(0 1px 8px #2ab78388)}
@media(max-width:410px){.entry-sim-results[data-sim-popup] [data-sim-cards]{grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr))}.entry-run-figure img{max-height:82px}}
`;
function mount(host,modules,circuitKey){
  const circuitPins=ledCircuit(circuitKey);
  const circuitLeds=Object.fromEntries(Object.entries(circuitPins).map(([name,pin])=>[name,{pin,color:ledColors[name]}]));
  if(!host||host.dataset.orangeSimulatorMounted)return;
  host.dataset.orangeSimulatorMounted='true';
  if(!document.getElementById('entry-orange-results-style')){
    const style=document.createElement('style');
    style.id='entry-orange-results-style';style.textContent=css+resultVisualCSS;document.head.append(style);
  }
  const hw=Entry.hw, orange=Entry.Orange, types=orange.sensorTypes;
  const preset=referenceCircuit(circuitKey), paired=Object.hasOwn(preset,'버튼 2 OUT');
  const assigned=[...new Set((modules||[]).map(x=>aliases[String(x).trim()]||String(x).trim()).flatMap(n=>paired&&n==='버튼'?['버튼 1','버튼 2']:[n]))];
  const analogModules=assigned.filter(n=>kindFor(n)==='analog'),digitalModules=assigned.filter(n=>kindFor(n)==='digital');
  const hasPreset=Object.keys(preset).length>0||Object.keys(circuitLeds).length>0||assigned.includes('7세그먼트');
  const hasBuzzer=assigned.includes('수동버저'),hasJoystick=assigned.includes('조이스틱');
  const analog=new Uint16Array(6),digital=new Uint8Array(14);
  const neo=new Map(),segment=new Map(),seenVisual=new WeakSet(),lcd=[];
  const showsNeo=assigned.includes('네오픽셀'),showsSegment=assigned.includes('7세그먼트'),showsLCD=assigned.includes('LCD');
  let distance=30,running=false,audio,resumePending,audioUnavailable=false,signature='',readAnalogPin=null;
  const notes=new Map(),lastSound=new Map(),toneClocks=new Map(),score=[];let lastToneId=0;
  const select=(prefix,first,last)=>Array.from({length:last-first+1},(_,i)=>'<option value="'+(i+first)+'">'+prefix+(i+first)+'</option>').join('');
  host.innerHTML='<strong>가상 오렌지보드</strong>'+
    '<button type="button" data-sim-wire>오렌지보드 핀 연결</button>'+
    '<label class="entry-sim-control" data-sim-kind="analog"><span>아날로그</span><select data-analog-pin aria-label="아날로그 핀">'+select('A',0,5)+'</select><input data-analog type="range" min="0" max="1023" value="0" aria-label="아날로그 입력값"><output data-analog-value>0</output></label>'+
    '<label class="entry-sim-control" data-sim-kind="digital"><span>버튼</span><select data-digital-pin aria-label="디지털 입력 핀">'+select('D',0,13)+'</select><button data-digital type="button" aria-pressed="false">누르기</button><output data-digital-value>0</output></label>'+
    '<div class="entry-sim-control" data-sim-wired-buttons hidden aria-label="교과서 버튼"></div>'+
    '<label class="entry-sim-control" data-sim-kind="sonar"><span>거리</span><input data-distance type="range" min="2" max="400" value="30" aria-label="초음파 거리"><output data-distance-value>30 cm</output></label>'+
    '<div class="entry-sim-control" data-sim-kind="joystick"><label>X <input data-joy-x type="range" min="0" max="1023" value="512" aria-label="조이스틱 X"></label><label>Y <input data-joy-y type="range" min="0" max="1023" value="512" aria-label="조이스틱 Y"></label><button type="button" data-joy-button aria-pressed="false">조이스틱 누르기</button></div>'+
    '<button type="button" data-sim-reopen aria-controls="entry-sim-results" aria-expanded="false" hidden>실행 결과 보기</button>'+
    '<section id="entry-sim-results" class="entry-sim-results" data-sim-popup role="region" aria-labelledby="entry-sim-results-title" hidden>'+
    '<div data-sim-heading><strong id="entry-sim-results-title">실행 결과</strong><span data-sim-status role="status"></span><button type="button" data-sim-stop>정지하기</button><button type="button" data-sim-close aria-label="실행 결과 닫기">닫기</button></div><div class="entry-run-variable-list" data-sim-variables hidden></div><div data-sim-output data-sim-cards></div></section>';
  host.querySelectorAll('[data-sim-kind]').forEach(control=>{
    control.hidden=!assigned.some(name=>kindFor(name)===control.dataset.simKind);
  });
  const part=key=>host.querySelector('[data-'+key+']');
  const ap=part('analog-pin'),dp=part('digital-pin'),ar=part('analog'),dr=part('digital'),sr=part('distance');
  const joyX=part('joy-x'),joyY=part('joy-y'),joyButton=part('joy-button');let joyPressed=false;
  const results=part('sim-popup'),status=part('sim-status'),cards=part('sim-cards');
  const reopen=part('sim-reopen'),close=part('sim-close');
  const stopFromPanel=part('sim-stop');
  document.body.append(results);
  stopFromPanel.addEventListener('click',()=>{
    const buttons=Array.from(document.querySelectorAll('.entryStopButtonWorkspace_w,.entryStopButtonWorkspace_w2,.entryStopButtonWorkspace'));
    const nativeStop=buttons.find(button=>button.getClientRects().length>0&&!button.disabled);
    if(nativeStop)nativeStop.click();
  });
  const setResultVisible=open=>{results.hidden=!open;reopen.hidden=!running||open;reopen.setAttribute('aria-expanded',String(open));};
  reopen.addEventListener('click',()=>{if(running){setResultVisible(true);close.focus({preventScroll:true});}});
  close.addEventListener('click',()=>{setResultVisible(false);if(running)reopen.focus({preventScroll:true});});
  results.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();close.click();}});
  let manual=hasPreset, terminal=null;
  const wired=new Map(), terminals=assigned.flatMap(name=>{
    const kind=kindFor(name);
    if(name==='LCD')return ['SDA','SCL'].map(key=>({name,key,bank:'A'}));
    if(name==='네오픽셀')return [{name,key:'IN',bank:'D'}];
    if(name==='7세그먼트')return segmentPins.map(key=>({name,key,bank:'D'}));
    return kind==='joystick'?[{name,key:'X',bank:'A'},{name,key:'Y',bank:'A'},{name,key:'OUT',bank:'D'}]:kind==='sonar'?[{name,key:'Trig',bank:'D'},{name,key:'Echo',bank:'D'}]:
      kind==='analog'?[{name,key:'OUT',bank:'A'}]:kind==='digital'?[{name,key:'OUT',bank:'D'}]:
      outputFor(name)?[{name,key:'IN',bank:'D'}]:[];
  });
  const wireKey=t=>t.name+' '+t.key;
  const seedWiring=()=>{
    for(const [t,pin] of Object.entries(preset))if(terminals.some(x=>wireKey(x)===t))wired.set(t,pin);
    for(const [name,led] of Object.entries(circuitLeds))if(assigned.includes(name))wired.set(name+' IN','D'+led.pin);
    if(showsSegment)segmentPins.forEach((key,i)=>wired.set('7세그먼트 '+key,'D'+(i+3)));
  };
  seedWiring();
  const connected=(name,key)=>wired.get(name+' '+key);
  const linkedOutputs=(pin,key)=>!manual||assigned.some(name=>outputFor(name)?.includes(key)&&connected(name,'IN')==='D'+pin);
  const wiring=document.createElement('dialog');wiring.setAttribute('aria-labelledby','entry-wire-title');wiring.className='entry-wire-dialog';
  wiring.innerHTML='<header><h2 id="entry-wire-title">오렌지보드 핀 연결</h2><form method="dialog"><button>닫기</button></form></header><p>모듈의 신호 단자를 누른 뒤 보드 핀을 클릭하세요. 전원과 GND는 연결된 상태로 가정해요.</p><div class="entry-wire-scene"><div data-wire-terminals aria-label="모듈 및 단자"></div><div class="entry-wire-board"><img alt="오렌지보드: 위 디지털 0~13번, 아래 오른쪽 아날로그 A0~A5와 왼쪽 전원 핀" draggable="false"></div><svg aria-hidden="true"></svg></div><p data-wire-message role="status">보드 위쪽은 디지털, 아래 오른쪽은 아날로그 입력 핀이에요.</p><div class="entry-wire-bottom"><label>핀 목록 <select data-wire-choice aria-label="목록에서 보드 핀 선택"><option value="">핀 선택</option></select></label><span data-wire-summary></span><button type="button" data-wire-disconnect>선 빼기</button><button type="button" data-wire-auto>자동 모드로 돌아가기</button></div>';
  const wireStyle=document.createElement('style');wireStyle.textContent='.entry-wire-dialog{width:min(93vw,920px);max-height:90dvh;overflow:auto;border:1px solid #a3bed7;border-radius:14px;color:#183a60;background:white;padding:14px}.entry-wire-dialog::backdrop{background:#102744aa}.entry-wire-dialog header,.entry-wire-bottom{display:flex;gap:.55rem;align-items:center;justify-content:space-between;flex-wrap:wrap}.entry-wire-dialog h2,.entry-wire-dialog p{margin:.25rem 0 .5rem}.entry-wire-dialog button{font:inherit;border:1px solid #a5bcdc;border-radius:7px;background:#f2f7fc;color:#173d65;cursor:pointer;padding:.3rem .6rem}.entry-wire-dialog button[aria-pressed=true]{background:#154d87;color:white}.entry-wire-dialog [data-wire-terminals]{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.5rem}.entry-wire-module{display:grid;grid-template-columns:80px 1fr;gap:.25rem;align-items:center;padding:.45rem;background:#eef5fc;border:1px solid #bdd4e9;border-radius:9px}.entry-wire-module img{width:80px;height:60px;object-fit:contain}.entry-wire-module strong{display:block;font-size:.86rem}.entry-wire-module small{display:block;font-size:.7rem;color:#315a80}.entry-wire-module button{font-size:.73rem;margin:.25rem .2rem 0 0;padding:.25rem .38rem}.entry-wire-module.no-photo{grid-template-columns:1fr}.entry-wire-module button[data-connection]::after{content:" · " attr(data-connection);color:inherit}.entry-wire-board{position:relative;width:min(100%,620px);margin:.55rem auto;aspect-ratio:1460/1076}.entry-wire-scene{position:relative;isolation:isolate}.entry-wire-board img,.entry-wire-scene>svg{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}.entry-wire-scene>svg{z-index:2;overflow:visible}.entry-wire-scene button{position:relative;z-index:3}.entry-wire-board button{position:absolute;transform:translate(-50%,-50%);font-size:clamp(9px,1.35vw,13px);min-width:0;width:4.4%;height:6%;padding:0;background:#f1f8ffff;border-color:#25496e}.entry-wire-board button[data-pin-used]{background:#ffe372;color:#10284d;font-weight:800}.entry-wire-bottom [data-wire-summary]{flex:1 1 50%;font-size:.86rem}';
  document.head.append(wireStyle);document.body.append(wiring);
  const wirePart=k=>wiring.querySelector('[data-wire-'+k+']'), board=wiring.querySelector('.entry-wire-board');board.querySelector('img').src=boardArt;
  const anchors=new Map();
  const wiringMsg=value=>{wirePart('message').textContent=value;};
  const pinPos={};
  [1310,1260,1211,1160,1109,1060,1009,958,881,832,783,734,686,638].forEach((x,i)=>pinPos['D'+i]=[x/14.6,6.7]);
  [1045,1096,1147,1198,1248,1300].forEach((x,i)=>pinPos['A'+i]=[x/14.6,92.1]);
  function wirePaint(){
    const scene=wiring.querySelector('.entry-wire-scene'),svg=scene.querySelector('svg');svg.replaceChildren();
    const area=scene.getBoundingClientRect(),center=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2-area.left,r.top+r.height/2-area.top];};
    if(area.width&&area.height)svg.setAttribute('viewBox','0 0 '+area.width+' '+area.height);
    const colors=['#075caa','#8d2d8d','#007457','#a64017'];
    for(const [i,t] of terminals.entries()){
      const pin=wired.get(wireKey(t));if(!pin)continue;
      if(!area.width||!area.height)continue;
      const [x,y]=center(anchors.get(pin)),[toX,toY]=center(terminalButtons.get(wireKey(t)));
      const bend=toY+Math.min(Math.max((y-toY)*.65,12),68)+i*5;
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d','M'+toX+' '+toY+' V '+bend+' H '+x+' V '+y);
      path.setAttribute('fill','none');path.setAttribute('stroke',circuitLeds[t.name]?.color||colors[i%colors.length]);path.setAttribute('stroke-width','3');path.setAttribute('vector-effect','non-scaling-stroke');svg.append(path);
    }
    for(const [k,el] of terminalButtons){const pin=wired.get(k);if(pin)el.dataset.connection=pin;else delete el.dataset.connection;}
    for(const [pin,el] of anchors)el.toggleAttribute('data-pin-used',[...wired.values()].includes(pin));
    wirePart('summary').textContent=manual?([...wired].map(([t,p])=>t+' → '+p).join(' · ')||'수동 연결 · 연결된 신호선 없음'):'자동 시연 모드 · 코드가 사용하는 핀을 표시합니다.';
    wirePart('disconnect').disabled=!(terminal&&wired.has(wireKey(terminal)));
    wirePart('auto').disabled=!manual;
  }
  function syncWired(){
    if(showsSegment)segmentPins.forEach((key,i)=>{
      const target=manual?connected('7세그먼트',key):'D'+(i+3);
      const cmd=target&&hw.sendQueue.SET?.[target.slice(1)];
      segment.set(i+3,cmd?.type===types.DIGITAL&&!cmd.data);
    });
    if(manual){
      const aps=analogModules.map(n=>connected(n,'OUT')).filter(Boolean);
      const dps=digitalModules.map(n=>connected(n,'OUT')).filter(Boolean);
      const aSet=new Set([...aps,connected('조이스틱','X'),connected('조이스틱','Y')]);
      const dSet=new Set([...dps,connected('조이스틱','OUT')]);
      for(let i=0;i<analog.length;i++)if(!aSet.has('A'+i))analog[i]=0;
      for(let i=0;i<digital.length;i++)if(!dSet.has('D'+i))digital[i]=0;
      const aa=aps[0],dd=dps[0];
      if(aa){ap.value=aa.slice(1);ap.onchange();}
      if(dd){dp.value=dd.slice(1);dp.onchange();}
      ap.disabled=dp.disabled=true;ar.disabled=!!analogModules.length&&!aa;dr.disabled=!!digitalModules.length&&!dd;
      const sn=assigned.find(name=>kindFor(name)==='sonar');
      sr.disabled=!!sn&&!(connected(sn,'Trig')&&connected(sn,'Echo'));
    }else{ap.disabled=dp.disabled=ar.disabled=dr.disabled=sr.disabled=false;}
    refreshJoystick();renderWiredButtons();signature='';wirePaint();paint();
  }
  const pinLegend={'7세그먼트':'COM (5V) · A ~ G','조이스틱':'X · Y · OUT · VCC · GND','가변저항':'OUT · VCC · GND','빛 센서':'OUT · VCC · GND','버튼':'OUT · VCC · GND','초음파 센서':'VCC · Trig · Echo · GND','LED':'IN · VCC · GND','DC 모터':'IN · VCC · GND','서보모터':'S(신호) · V(전원) · G(GND)','수동버저':'IN · VCC · GND'};
  const moduleCards=new Map(), terminalButtons=new Map();
  for(const t of terminals){
    if(!moduleCards.has(t.name)){
      const card=document.createElement('div');card.className='entry-wire-module';
      const imgPath=photos[ledModule(t.name)?'LED':kindFor(t.name)==='digital'?'버튼':t.name];
      if(imgPath){const img=document.createElement('img');img.alt=t.name+' 모듈 사진';img.src=imgPath;card.append(img);}
      else card.classList.add('no-photo');
      const body=document.createElement('div'),label=document.createElement('strong'),legend=document.createElement('small');
      label.textContent=t.name;legend.textContent=(ledModule(t.name)?pinLegend.LED:pinLegend[t.name])||'신호 단자';body.append(label,legend);card.append(body);wirePart('terminals').append(card);moduleCards.set(t.name,body);
    }
    const el=document.createElement('button');el.type='button';el.textContent=t.name==='서보모터'?'S(신호)':t.key;el.setAttribute('aria-label',wireKey(t));el.setAttribute('aria-pressed','false');moduleCards.get(t.name).append(el);terminalButtons.set(wireKey(t),el);
    el.onclick=()=>{terminal=t;wirePart('terminals').querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',String(k===el)));wiringMsg(wireKey(t)+'을 연결할 '+(t.bank==='A'?'아날로그 A0~A5':'디지털 D0~D13')+' 핀을 누르세요.');wirePaint();};
  }
  for(const [pin,[x,y]] of Object.entries(pinPos)){
    const el=document.createElement('button');el.type='button';el.textContent=pin;el.setAttribute('aria-label',pin+' 핀');el.style.left=x+'%';el.style.top=y+'%';anchors.set(pin,el);board.append(el);wirePart('choice').add(new Option(pin,pin));
    el.onclick=()=>{
      if(!terminal){wiringMsg(pin+'은 '+(pin[0]==='A'?'아날로그 입력':'디지털')+' 핀이에요. 신호선을 연결하려면 먼저 모듈 단자를 누르세요.');return;}
      if(terminal.bank!==pin[0]){wiringMsg(wireKey(terminal)+'에는 '+(terminal.bank==='A'?'아날로그':'디지털')+' 핀을 선택하세요.');return;}
      const k=wireKey(terminal);
      if([...wired].some(([other,value])=>other!==k&&value===pin)){wiringMsg(pin+'에는 이미 신호선이 연결되어 있어요.');return;}
      manual=true;wired.set(k,pin);wiringMsg(k+' → '+pin+' 연결');syncWired();
    };
  }
  wirePart('choice').onchange=()=>{const choice=wirePart('choice');anchors.get(choice.value)?.click();choice.value='';};
  wirePart('disconnect').onclick=()=>{if(terminal){manual=true;wired.delete(wireKey(terminal));wiringMsg(wireKey(terminal)+' 신호선을 뺐어요.');syncWired();}};
  wirePart('auto').onclick=()=>{manual=false;wired.clear();seedWiring();wiringMsg('자동 시연 모드로 돌아왔어요.');syncWired();};
  part('sim-wire').onclick=()=>{wiring.showModal();wirePaint();requestAnimationFrame(wirePaint);};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(wiring.open)wirePaint();}):null;
  observer?.observe(wiring.querySelector('.entry-wire-scene'));board.querySelector('img').addEventListener('load',()=>{if(wiring.open)wirePaint();});
  dp.value='2';
  // Track real numeric port reads without changing any official block definition.
  const analogPorts=new Proxy(analog,{get(target,key){
    if(running&&typeof key==='string'&&/^[0-5]$/.test(key))readAnalogPin=Number(key);
    const value=Reflect.get(target,key,target);
    return typeof value==='function'?value.bind(target):value;
  }});
  const sonarMatches=()=>{const name=assigned.find(n=>kindFor(n)==='sonar');const p=hw.sendQueue.GET?.[types.ULTRASONIC]?.port;return Array.isArray(p)&&connected(name,'Trig')==='D'+p[0]&&connected(name,'Echo')==='D'+p[1];};
  const ports=()=>{hw.portData.ANALOG=analogPorts;hw.portData.DIGITAL=digital;Object.defineProperty(hw.portData,'ULTRASONIC',{configurable:true,get:()=>!manual||sonarMatches()?distance:0});};
  const prime=()=>{hw.hwModule=orange;hw.portData??={};hw.sendQueue??={};ports()};
  ap.onchange=()=>{ar.value=analog[+ap.value];part('analog-value').value=ar.value;paint()};
  ar.oninput=()=>{analog[+ap.value]=limit(ar.value,0,1023);part('analog-value').value=ar.value;paint()};
  const renderButton=()=>{const v=digital[+dp.value];dr.setAttribute('aria-pressed',String(!!v));dr.textContent=v?'떼기':'누르기';part('digital-value').value=v;paint()};
  function renderWiredButtons(){
    const zone=part('sim-wired-buttons');
    const split=manual&&digitalModules.length>1;
    host.querySelector('[data-sim-kind="digital"]').hidden=split||!digitalModules.length;
    zone.hidden=!split;
    zone.replaceChildren();
    if(!split)return;
    for(const name of digitalModules){
      const wire=connected(name,'OUT'),pin=wire?Number(wire.slice(1)):-1;
      const button=document.createElement('button');button.type='button';button.disabled=pin<0;
      const label=name+(wire?' · '+wire:' · 미연결');
      const update=()=>{button.textContent=label+(digital[pin]?' 떼기':' 누르기');button.setAttribute('aria-pressed',String(!!digital[pin]));};
      button.onclick=()=>{if(pin<0)return;digital[pin]=+!digital[pin];update();paint();};update();zone.append(button);
    }
  }
  dp.onchange=renderButton;
  dr.onclick=()=>{digital[+dp.value]=+!digital[+dp.value];renderButton()};
  sr.oninput=()=>{distance=limit(sr.value,2,400);part('distance-value').value=distance+' cm';paint()};
  function joyPins(){
    return manual?['X','Y','OUT'].map(k=>{const p=connected('조이스틱',k);return p?Number(p.slice(1)):-1;}):[0,1,7];
  }
  function refreshJoystick(){
    if(!hasJoystick)return;
    const [x,y,b]=joyPins();joyX.disabled=x<0;joyY.disabled=y<0;joyButton.disabled=b<0;
    if(x>=0)analog[x]=limit(joyX.value,0,1023);
    if(y>=0)analog[y]=limit(joyY.value,0,1023);
    if(b>=0)digital[b]=Number(joyPressed);
    joyButton.textContent=joyPressed?'조이스틱 떼기':'조이스틱 누르기';joyButton.setAttribute('aria-pressed',String(joyPressed));
  }
  for(const a of [joyX,joyY]){
    a.oninput=()=>{refreshJoystick();paint();};
    a.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp','Home','End','PageDown','PageUp'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();a.value=String(e.key==='Home'?0:e.key==='End'?1023:limit(Number(a.value)+(['ArrowRight','ArrowUp','PageUp'].includes(e.key)?1:-1)*(e.key.startsWith('Page')?32:8),0,1023));refreshJoystick();paint();
    });
  }
  joyButton.onclick=()=>{joyPressed=!joyPressed;refreshJoystick();paint();};refreshJoystick();
  const stopTone=pin=>{
    const voice=notes.get(pin);if(!voice)return;
    notes.delete(pin);
    try{voice.osc.stop()}catch{}
    voice.osc.disconnect();voice.gain.disconnect();
  };
  const resetAudio=()=>{for(const pin of notes.keys())stopTone(pin)};
  const unlock=event=>{
    if(!hasBuzzer||!event.isTrusted||!event.target?.closest?.(startSelector))return;
    if(event.type==='keydown'&&![' ','Enter'].includes(event.key))return;
    if(event.type==='pointerdown'&&event.pointerType==='touch')return;
    if(audio?.state==='running'||resumePending)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){audioUnavailable=true;return}
    try{
      audio??=new Audio();
      if(audio.state==='running'){audioUnavailable=false;return}
      resumePending=Promise.resolve(audio.resume()).then(()=>{
        audioUnavailable=audio.state!=='running';
        paint();
      }).catch(()=>{audioUnavailable=true;paint()}).finally(()=>{resumePending=undefined});
    }catch{audioUnavailable=true}
  };
  // Capture executes synchronously within native Entry Start's trusted gesture.
  // Also accept keyboard starts; scripted runs can show notes, but never unlock sound.
  const gestureTypes=['pointerdown','pointerup','click','keydown'];
  if(hasBuzzer)for(const e of gestureTypes)document.addEventListener(e,unlock,true);
  const playTone=(pin,frequency,milliseconds,stamp)=>{
    if(!hasBuzzer||audio?.state!=='running'||milliseconds<=0||lastSound.get(pin)===stamp)return;
    stopTone(pin);
    try{
      const osc=audio.createOscillator(),gain=audio.createGain();
      osc.type='square';osc.frequency.value=frequency;gain.gain.value=.035;
      osc.connect(gain).connect(audio.destination);
      const voice={osc,gain};notes.set(pin,voice);lastSound.set(pin,stamp);
      osc.onended=()=>{if(notes.get(pin)===voice){notes.delete(pin);osc.disconnect();gain.disconnect()}};
      osc.start();osc.stop(audio.currentTime+milliseconds/1000);
    }catch{stopTone(pin);audioUnavailable=true}
  };
  function noteFor(frequency){
    for(let p=0;p<pitches.length;p++){
      const found=orange.toneMap?.[p+1]?.indexOf(frequency)??-1;
      if(found>=0)return{label:(found+1)+'옥타브 '+pitches[p],pitch:pitches[p],octave:found+1,step:staffSteps[p]};
    }
    return {label:'음 이름 미정',step:3};
  }
  function inputs(){
    const get=hw.sendQueue.GET||{},sonar=get[types.ULTRASONIC]?.port,digitalPin=get[types.DIGITAL]?.port;
    return assigned.map(name=>{
      if(inputKinds[name]==='joystick'){
        const [x,y,b]=joyPins();
        return {name,key:'input',text:'X '+(x<0?'—':analog[x])+' · Y '+(y<0?'—':analog[y])+' · '+(b<0?'버튼 미연결':digital[b]?'눌림':'떼어짐'),context:'X '+(x<0?'미연결':'A'+x)+' · Y '+(y<0?'미연결':'A'+y)+' · OUT '+(b<0?'미연결':'D'+b)};
      }
      if(inputKinds[name]==='analog'){
        const pin=readAnalogPin??+ap.value;
        return {name,key:'input',text:'A'+pin+' · '+analog[pin],context:manual&&connected(name,'OUT')!=='A'+pin?'코드와 연결 핀을 확인하세요':readAnalogPin===null?'가상 입력':'코드가 읽는 핀'};
      }
      if(kindFor(name)==='digital'){
        const wire=connected(name,'OUT');
        if(manual&&!wire)return {name,key:'input',text:'입력 대기',context:'버튼 신호선을 연결하세요'};
        const pin=manual?Number(wire.slice(1)):Number.isInteger(digitalPin)&&digitalPin>=0&&digitalPin<digital.length?digitalPin:+dp.value;
        return {name,key:'input',text:'D'+pin+' · '+(digital[pin]?'눌림 (1)':'떼어짐 (0)'),context:manual?'연결된 버튼 입력':digitalPin==null?'가상 입력':'코드가 읽는 핀'};
      }
      if(inputKinds[name]==='sonar')return {name,key:'input',text:manual&&!sonarMatches()?'입력 대기':distance+' cm',context:manual&&!sonarMatches()?'Trig·Echo 연결 핀을 확인하세요':Array.isArray(sonar)?'Trig D'+sonar[0]+' · Echo D'+sonar[1]:'가상 입력'};
      return {name,key:outputFor(name)?'output':'unknown'};
    });
  }
  function liveScore(active){
    const box=document.createElement('div');box.className='entry-run-score';box.setAttribute('aria-label','버저가 재생한 음을 모아 보는 악보');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 240 64');svg.setAttribute('role','img');
    svg.setAttribute('aria-label',score.length?score.slice(-8).map(x=>x.label).join(', '):'재생 대기');
    function draw(type,attrs,text){const e=document.createElementNS(svg.namespaceURI,type);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text)e.textContent=text;svg.append(e);}
    for(let y=14;y<=46;y+=8)draw('line',{class:'staff-line',x1:8,x2:232,y1:y,y2:y});
    score.slice(-8).forEach((n,i)=>{
      const x=20+i*28,y=50-4*limit(n.step+((n.octave||4)-4)*7,-1,10);
      if(active.some(t=>t.noteId===n.id))draw('circle',{class:'staff-current',cx:x,cy:y,r:10});
      if(y>=48)draw('line',{class:'staff-stem',x1:x-9,x2:x+9,y1:50,y2:50});
      draw('ellipse',{class:'staff-head',cx:x,cy:y,rx:4.6,ry:3.2,transform:'rotate(-18 '+x+' '+y+')'});
      if(y<28)draw('line',{class:'staff-stem',x1:x-4.5,x2:x-4.5,y1:y,y2:y+13});
      else draw('line',{class:'staff-stem',x1:x+4.5,x2:x+4.5,y1:y,y2:y-13});
      if(n.pitch?.includes('♯'))draw('text',{x:x-12,y:y+2},'♯');
      draw('text',{x,y:62,'text-anchor':'middle'},n.pitch||'♪');
    });
    box.append(svg);return box;
  }
  function outputChip(item){
    const chip=document.createElement('span');chip.dataset.outputPin=item.pin;chip.dataset.outputState=item.key;
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');
    if(item.key==='servo'){icon.className='entry-sim-dial';icon.style.setProperty('--sim-angle',(item.data-90)+'deg')}
    if(item.key==='pwm'){icon.className='entry-sim-meter';icon.style.setProperty('--sim-fill',(item.data/255*100)+'%')}
    if(item.key==='on'||item.key==='off'){icon.className='entry-sim-diode';if(item.key==='on')icon.dataset.on=''}
    if(icon.className)chip.append(icon);
    chip.append('D'+item.pin+' '+item.text);return chip;
  }
  function paintSpecial(name){
    const kind=name==='네오픽셀'?'neo':name==='7세그먼트'?'seven':name==='LCD'?'lcd':null;
    if(!kind)return null;
    const box=document.createElement('div');box.className='entry-extra-display';box.dataset.extraDisplay=kind;
    if(kind==='lcd'){
      const pre=document.createElement('pre');pre.className='entry-lcd-lines';pre.textContent=(lcd[0]||' '.repeat(16))+'\n'+(lcd[1]||' '.repeat(16));pre.setAttribute('aria-label','LCD 1행 '+(lcd[0]||'빈 칸')+' 2행 '+(lcd[1]||'빈 칸'));box.append(pre);return box;
    }
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('role','img');box.append(svg);
    function shape(tag,attrs){const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);}
    if(kind==='seven'){
      svg.setAttribute('viewBox','0 0 90 76');
      const lines=[[31,9,59,9],[63,14,63,34],[63,42,63,62],[31,67,59,67],[27,42,27,62],[27,14,27,34],[31,38,59,38]];
      lines.forEach(([x1,y1,x2,y2],i)=>shape('line',{x1,y1,x2,y2,'data-segment':String.fromCharCode(97+i),stroke:segment.get(i+3)?'#ff493b':'#355164','stroke-width':6,'stroke-linecap':'round'}));
      svg.setAttribute('aria-label','7세그먼트 · 켜진 구간 '+(lines.map((_,i)=>segment.get(i+3)?String.fromCharCode(97+i):'').filter(Boolean).join(', ')||'없음'));
    }else{
      svg.setAttribute('viewBox','0 0 160 80');
      const ring=[...neo.values()][0]||{length:12,colors:new Map()};const count=limit(ring.length,1,60),rad=count>24?2.1:3.65;
      shape('circle',{cx:80,cy:40,r:28,fill:'none',stroke:'#a0c1d6','stroke-width':1.5});
      for(let i=0;i<count;i++){const pos=-Math.PI/2+i*2*Math.PI/count,c=ring.colors.get(i);shape('circle',{cx:80+28*Math.cos(pos),cy:40+28*Math.sin(pos),r:rad,'data-pixel':i,fill:c?'rgb('+c.join(',')+')':'#354961',stroke:'#244361','stroke-width':.7});}
      svg.setAttribute('aria-label','네오픽셀 '+count+'개 · 색을 표시하는 가상 링');
    }
    return box;
  }
  function observeSpecial(pin,command){
    if(!command||typeof command!=='object'||seenVisual.has(command))return;
    const {type,data}=command;seenVisual.add(command);
    if(showsSegment&&type===types.DIGITAL){
      // The textbook's COM goes to 5 V: LOW lights a segment, HIGH extinguishes it.
      const index=segmentPins.findIndex((key,i)=>(manual?connected('7세그먼트',key):'D'+(i+3))==='D'+pin);
      if(index>=0)segment.set(index+3,!data);
    }
    if(showsNeo&&(!manual||connected('네오픽셀','IN')==='D'+pin)&&type===types.NEOPIXELINIT)neo.set(+pin,{length:limit(data,1,60),colors:new Map()});
    if(showsNeo&&type===types.NEOPIXELCOLOR&&data){
      const p=Number(data.port),i=Number(data.num);
      if(Number.isInteger(p)&&Number.isInteger(i)&&i>=0&&i<60&&(!manual||connected('네오픽셀','IN')==='D'+p)){
        const ring=neo.get(p)||{length:12,colors:new Map()};ring.colors.set(i,['r','g','b'].map(k=>limit(data[k],0,255)));neo.set(p,ring);
      }
    }
    const lcdConnected=showsLCD&&(!manual||(connected('LCD','SDA')==='A4'&&connected('LCD','SCL')==='A5'));
    if(lcdConnected&&(type===types.LCDINIT||type===types.LCDCLEAR))lcd.splice(0);
    if(lcdConnected&&type===types.LCD&&data){
      const row=Number(data.row),col=Number(data.col);
      if((row===0||row===1)&&Number.isInteger(col)&&col>=0&&col<16){
        const line=(lcd[row]||' '.repeat(16)).split('');
        for(let i=0;i<16-col;i++){
          const code=Number(data['text'+i]);if(!code)break;
          line[col+i]=code>=32&&code<=126?String.fromCharCode(code):'·';
        }
        lcd[row]=line.join('');
      }
    }
  }
  function runPhoto(module,outputs){
    const name=module.name, photo=ledModule(name)&&lessonArt.led?lessonArt.led:photos[name];
    if(!photo&&!(name==='서보모터'&&lessonArt.servo))return null;
    const stage=document.createElement('div');stage.className='entry-run-preview';stage.dataset.module=name;
    const first=outputs[0];
    if(name==='서보모터'&&lessonArt.servo){
      stage.innerHTML=lessonArt.servo;
      const angle=first?.key==='servo'?first.data:90;
      const horn=stage.querySelector('.servo-actual-horn');
      if(circuitKey==='servo-spin'){
        if(angle!==90){
          stage.dataset.spin=angle<90?'clockwise':'counterclockwise';
          stage.style.setProperty('--spin-dir',angle<90?'normal':'reverse');
          stage.style.setProperty('--spin-period',Math.max(.28,5-Math.abs(angle-90)*.052)+'s');
        }
      }else horn?.setAttribute('transform','rotate('+(angle-90)+' 230 536)');
      return stage;
    }
    const figure=document.createElement('div'),src=document.createElement('img');
    figure.className='entry-run-figure';src.src=photo;src.alt=name+' 실제 모듈';src.draggable=false;figure.append(src);stage.append(figure);
    if(ledModule(name)&&lessonArt.led){
      if(circuitLeds[name]){stage.dataset.ledColor=name;figure.style.setProperty('--run-led-color',circuitLeds[name].color);}
      const lamp=document.createElement('span');lamp.className='entry-run-led-light';lamp.setAttribute('aria-hidden','true');
      const level=outputs.reduce((max,i)=>Math.max(max,i.key==='on'?1:i.key==='pwm'?(i.data/255):0),0);
      lamp.style.setProperty('--run-led-level',String(level));stage.dataset.runActive=String(level>0);
      figure.append(lamp);
    }else if(name==='수동버저'&&first?.key==='tone'){
      const note=document.createElement('span');note.dataset.runNote='';note.setAttribute('aria-hidden','true');note.textContent='♪';figure.append(note);
    }else if(name==='DC 모터'){
      const amount=outputs.reduce((max,i)=>Math.max(max,i.key==='on'?255:i.key==='pwm'?i.data:0),0);
      const state=document.createElement('span');state.className='entry-run-state';state.textContent=amount?'회전 중':'정지';figure.append(state);stage.dataset.runActive=String(amount>0);
    }
    return stage;
  }
  function drawCard(module,visible){
    const el=document.createElement('div');el.className='entry-sim-device';el.dataset.simModule=module.name;
    const title=document.createElement('strong');
    if(Object.hasOwn(moduleArt,module.name)){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.classList.add('entry-sim-module-icon');svg.setAttribute('viewBox','0 0 30 28');
      svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
      svg.innerHTML=moduleArt[module.name];title.append(svg);
    }
    const connectedPin=connected(module.name,'IN')||(!manual&&circuitLeds[module.name]?'D'+circuitLeds[module.name].pin:null);
    const outputs=visible.filter(x=>outputFor(module.name)?.includes(x.key)&&(connectedPin?connectedPin==='D'+x.pin:!manual&&!circuitLeds[module.name]));
    title.append(module.name+(connectedPin?' · '+connectedPin:''));el.append(title);
    const special=paintSpecial(module.name),photo=runPhoto(module,outputs);if(photo)el.append(photo);if(special){el.append(special);return el;}
    if(module.key==='input'){
      const value=document.createElement('span');value.className='entry-sim-value';value.textContent=module.text;
      const info=document.createElement('span');info.className='entry-sim-wait';info.textContent=module.context;
      el.append(value,info);return el;
    }
    if(module.name==='수동버저'){
      el.append(liveScore(outputs));
      for(const item of outputs){
        const v=document.createElement('span');v.className='entry-sim-note-value';
        v.dataset.outputPin=item.pin;v.dataset.outputState='tone';
        v.textContent='D'+item.pin+' · '+noteFor(item.frequency).label+' · '+item.frequency+' Hz';el.append(v);
      }
    }else for(const item of outputs)el.append(outputChip(item));
    if(!outputs.length){
      const wait=document.createElement('span');wait.className='entry-sim-wait';wait.textContent=module.key==='unknown'?'표시 가능한 가상 값 없음':module.name==='수동버저'?'연주 대기':circuitLeds[module.name]?(connectedPin?'꺼짐':'신호선 미연결'):'출력 대기';el.append(wait);
    }
    return el;
  }
  const variableList=results.querySelector('[data-sim-variables]'),variableControls=new Map();
  let boundSlides=[];
  function syncNativeSliders(){
    const slides=(Entry.variableContainer?.variables_||[]).filter(v=>v.type==='slide'&&v.visible_!==false&&typeof v.setValue==='function'&&typeof v.getValue==='function');
    const signature=JSON.stringify(slides.map(v=>[v.id_,v.name_,v.minValue_,v.maxValue_]));
    if(variableList.dataset.ids!==signature||slides.some((v,i)=>v!==boundSlides[i])){
      boundSlides=slides;
      variableList.dataset.ids=signature;variableControls.clear();variableList.replaceChildren();
      for(const v of slides.slice(0,4)){
        const min=Number(v.minValue_),max=Number(v.maxValue_);if(!Number.isFinite(min)||!Number.isFinite(max)||min>=max)continue;
        const label=document.createElement('label'),name=document.createElement('span'),slider=document.createElement('input'),value=document.createElement('output');
        name.textContent=v.name_;slider.type='range';slider.min=min;slider.max=max;slider.step=(Number.isInteger(min)&&Number.isInteger(max))?'1':'0.01';slider.setAttribute('aria-label',v.name_+' 슬라이드 변수');
        const commit=()=>{v.setValue(Number(slider.value));value.value=String(v.getValue());};
        slider.addEventListener('input',commit);
        slider.addEventListener('keydown',e=>{
          if(!['Home','End','ArrowLeft','ArrowDown','ArrowRight','ArrowUp','PageDown','PageUp'].includes(e.key))return;
          e.preventDefault();e.stopPropagation();
          if(e.key==='Home'||e.key==='End')slider.value=String(e.key==='Home'?min:max);
          else {const direction=['ArrowRight','ArrowUp','PageUp'].includes(e.key)?1:-1, count=e.key.startsWith('Page')?10:1;slider.value=String(limit(Number(slider.value)+Number(slider.step)*direction*count,min,max));}
          commit();
        });
        label.append(name,slider,value);variableList.append(label);variableControls.set(v.id_,{v,slider,value});
      }
    }
    variableList.hidden=!variableControls.size;
    for(const {v,slider,value} of variableControls.values()){const n=Number(v.getValue());if(Number.isFinite(n)){if(Number(slider.value)!==n)slider.value=String(n);value.value=String(n);}}
  }
  function paint(){
    if(!running||Entry.engine.state!=='run')return;
    syncNativeSliders();
    const visible=[],tones=new Set(),now=Date.now();
    for(const [pin,command] of Object.entries(hw.sendQueue.SET||{})){
      if(!command)continue;
      observeSpecial(pin,command);
      const {type,data,time}=command;
      let key,text,value;
      if(type===types.DIGITAL){key=data?'on':'off';text='디지털 '+(data?'켜짐':'꺼짐')}
      else if(type===types.PWM){key='pwm';value=limit(data,0,255);text='PWM '+value+' / 255'}
      else if(type===types.SERVO_PIN){key='servo';value=limit(data,0,180);text=circuitKey==='servo-spin'?'명령 '+Math.round(value)+(value===90?' · 정지':value<90?' · 시계 방향 회전':' · 반시계 방향 회전'):'서보 '+Math.round(value)+'°'}
      else if(hasBuzzer&&type===types.TONE){
        if(!linkedOutputs(pin,'tone'))continue;
        const frequency=Number(data?.value),duration=Number(data?.duration);
        if(!(frequency>0&&duration>0&&Number.isFinite(frequency)&&Number.isFinite(duration)))continue;
        const stamp=String(time??'')+':'+frequency+':'+duration;
        let clock=toneClocks.get(pin);
        if(!clock||clock.stamp!==stamp||clock.command!==command){
          const stamped=Number(time);
          clock={stamp,command,ends:(Number.isFinite(stamped)&&Math.abs(now-stamped)<86400000?stamped:now)+duration,id:++lastToneId};
          toneClocks.set(pin,clock);
          if(clock.ends>now){score.push({...noteFor(frequency),id:clock.id});if(score.length>32)score.shift();}
        }
        const remaining=clock.ends-now;
        if(remaining<=0)continue;
        tones.add(pin);playTone(pin,frequency,remaining,clock);
        visible.push({pin,key:'tone',frequency,noteId:clock.id});continue;
      }
      if(key&&linkedOutputs(pin,key))visible.push({pin,key,text,data:value});
    }
    for(const pin of notes.keys())if(!tones.has(pin))stopTone(pin);
    for(const pin of toneClocks.keys()){
      const command=hw.sendQueue.SET?.[pin];
      if(!command||command.type!==types.TONE||!Number(command.data?.value)){toneClocks.delete(pin);lastSound.delete(pin)}
    }
    const model=inputs(),soundNotice=hasBuzzer&&audioUnavailable?' · 브라우저 소리 재생을 확인해 주세요.':'';
    const next=JSON.stringify([model,visible,score.at(-1)?.id,soundNotice,[...segment],lcd,[...neo].map(([p,v])=>[p,v.length,[...v.colors]])]);if(signature===next)return;signature=next;
    const notice='실행 중 · '+(manual?(hasPreset?'교과서 회로':'수동 핀 연결'):'가상 입력과 출력')+soundNotice;if(status.textContent!==notice)status.textContent=notice;
    cards.replaceChildren(...model.map(module=>drawCard(module,visible)));
  }
  prime();
  syncWired();
  Entry.addEventListener('run',()=>{
    prime();
    hw.sendQueue.GET={};neo.clear();segment.clear();lcd.splice(0);
    hw.sendQueue.SET=new Proxy({}, {set(target,prop,value){observeSpecial(prop,value);return Reflect.set(target,prop,value);}});
    running=true;signature='';readAnalogPin=null;score.length=0;lastSound.clear();toneClocks.clear();resetAudio();
    setResultVisible(true);status.textContent='실행 중 · 가상 입력과 출력';paint();
  });
  Entry.addEventListener('stop',()=>{
    running=false;resetAudio();lastSound.clear();toneClocks.clear();cards.replaceChildren();
    setResultVisible(false);status.textContent='';
  });
  const timer=setInterval(paint,35);
  window.addEventListener('pagehide',()=>{
    observer?.disconnect();clearInterval(timer);running=false;resetAudio();lastSound.clear();toneClocks.clear();
    for(const e of gestureTypes)document.removeEventListener(e,unlock,true);
    audio?.close().catch(()=>{});
  },{once:true});
}
window.EntryWorkshopSimulator={mount,ledCircuit,referenceCircuit};
})();

