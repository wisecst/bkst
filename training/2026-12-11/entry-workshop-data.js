/* Local CSV/TSV adapter for Entry's native table editor. No data leaves the device. */
(function (root) {
  'use strict';
  function parse(text, delim) {
    const records = [];
    text = text.replace(/^\ufeff/, '');
    let field = '', row = [], state = 0;
    const end = () => { row.push(field); if (row.some(cell => cell.trim())) records.push(row); field = ''; row = []; state = 0; };
    for (let i=0; i<text.length; i++) {
      const c=text[i];
      if (state===1) {
        if (c==='"') {
          if (text[i+1]==='"') { field+='"'; i++; } else state=2;
        } else field+=c;
      } else if (c===delim) { row.push(field); field=''; state=0; }
      else if (c==='\n'||c==='\r') { if(c==='\r'&&text[i+1]==='\n') i++; end(); }
      else if (c==='"'&&!field&&state===0) state=1;
      else if (state===2) { if (c!==' '&&c!=='\t') throw Error('따옴표 뒤의 파일 형식을 확인해 주세요.'); }
      else field+=c;
      if (records.length>501||row.length>30) throw Error('표는 500행, 30열 이하만 가져올 수 있어요.');
    }
    if (state===1) throw Error('닫히지 않은 따옴표가 있어요.');
    if (field||row.length) end();
    if(!records.length) throw Error('빈 파일이에요.');
    const fields=records.shift().map((name,i)=>name.trim()||'열 '+(i+1));
    if(fields.length>30||records.length>500||records.some(row=>row.length>fields.length)) throw Error('첫 행을 열 제목으로 쓰고 각 행의 열 수를 확인해 주세요.');
    return {fields,data:records.map(row=>fields.map((_,i)=>row[i]??''))};
  }
  function install(Entry, save) {
    const dialog=document.createElement('dialog');
    dialog.setAttribute('aria-labelledby','workshop-data-title');
    dialog.className='workshop-feature-dialog';
    dialog.innerHTML='<h2 id="workshop-data-title">데이터 분석: 테이블 불러오기</h2><p>새 표를 만들거나 내 CSV·TSV 파일을 가져와 엔트리 표 편집기에서 수정할 수 있어요. 첫 줄은 열 제목이에요.</p><div class="workshop-feature-actions"><button type="button" data-new>빈 표 만들기</button><button type="button" data-example>연습용 표 열기</button><label>내 파일 <input type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values"></label><button type="button" data-close>닫기</button></div><p role="status"></p>';
    document.body.append(dialog);
    const input=dialog.querySelector('input'), status=dialog.querySelector('[role=status]');
    const add=(name, fields, data)=>{
      if(!Entry.engine.isState('stop')) throw Error('먼저 실행을 정지해 주세요.');
      const api=Entry.playground?.dataTable;
      if(!api?.addSources) throw Error('엔트리의 표 편집기를 불러오지 못했어요.');
      api.addSources([{name,fields,data}]);
      Entry.creationChangedEvent?.notify(); save?.(); dialog.close();
    };
    const attempt=async action=>{status.textContent='';try{await action();}catch(e){status.textContent=e.message||'테이블을 가져오지 못했어요.';}};
    dialog.querySelector('[data-new]').onclick=()=>attempt(()=>add('새 테이블',['항목','값'],Array.from({length:5},()=>['',''])));
    dialog.querySelector('[data-example]').onclick=()=>attempt(()=>add('센서 측정 예시',['거리(cm)','감지 값'],[['10','1'],['20','1'],['30','0']]));
    dialog.querySelector('[data-close]').onclick=()=>dialog.close();
    input.onchange=()=>{const file=input.files[0];input.value='';if(!file)return;attempt(async()=>{
      if(file.size>1024*1024||!/\.(csv|tsv)$/i.test(file.name)) throw Error('1MB 이하 CSV 또는 TSV 파일을 선택해 주세요.');
      const value=await file.text();
      if(value.includes('\ufffd')) throw Error('파일을 UTF-8 CSV 또는 TSV 형식으로 저장해 주세요.');
      const {fields,data}=parse(value,/\.tsv$/i.test(file.name)?'\t':',');
      add(file.name.replace(/\.[^.]+$/,'').slice(0,45)||'내 테이블',fields,data);
    });};
    Entry.addEventListener('openTableManager',()=>{if(!Entry.engine.isState('stop')||dialog.open)return;status.textContent='';dialog.showModal();});
  }
  if(typeof module==='object') module.exports={parse};
  else root.WorkshopData={install};
})(typeof window==='undefined'?globalThis:window);
