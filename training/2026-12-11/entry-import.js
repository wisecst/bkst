(() => {
  'use strict';
  const archiveLimit=16*1024*1024, unpackedLimit=32*1024*1024, projectLimit=8*1024*1024;
  const decoder=new TextDecoder('utf-8',{fatal:true});
  const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp',svg:'image/svg+xml',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4'};
  const assetTail=/(?:^|\/)([\da-z]{2}\/[\da-z]{2}\/(?:image|thumb|sound)\/[\w-]{1,80}\.[a-z\d]{2,5})$/i;
  const extensions={image:['png','jpg','jpeg','gif','webp','bmp','svg'],thumb:['png','jpg','jpeg','gif','webp','bmp','svg'],sound:['mp3','wav','ogg','m4a']};
  const tarString=bytes=>decoder.decode(bytes.subarray(0, bytes.includes(0)?bytes.indexOf(0):bytes.length));
  const extension=name=>name?.split('.').at(-1)?.toLowerCase();
  const blobType=path=>mime[extension(path)];
  const assetsPath=(text,kind)=>{
    const match=String(text||'').replaceAll('\\','/').split(/[?#]/)[0].match(assetTail);
    if(!match)return;
    const path=match[1], type=path.split('/')[2];
    return (!kind||type===kind)&&extensions[type]?.includes(extension(path))?path:undefined;
  };
  function projectFromTar(bytes){
    let project;
    const assets=new Map();
    for(let at=0;at+512<=bytes.length;){
      const header=bytes.subarray(at,at+512);
      if(header.every(byte=>byte===0))break;
      const path=[tarString(header.subarray(345,500)),tarString(header.subarray(0,100))].filter(Boolean).join('/').replace(/^\.\//,'');
      const sizeField=tarString(header.subarray(124,136)).trim();
      if(!/^[0-7]{1,11}$/.test(sizeField))throw Error('작품 압축 형식을 읽을 수 없습니다.');
      const size=Number.parseInt(sizeField,8),start=at+512;
      if(size>bytes.length-start)throw Error('작품 파일이 끝까지 저장되지 않았습니다.');
      if(header[156]===0||header[156]===48){
        if(path==='temp/project.json'||path==='project.json'){
          if(project||!size||size>projectLimit)throw Error('올바른 작품 데이터가 아닙니다.');
          project=JSON.parse(decoder.decode(bytes.subarray(start,start+size)));
        }else if(path.startsWith('temp/')){
          const tail=assetsPath(path);
          if(tail&&path==='temp/'+tail&&size&&assets.size<600&&!assets.has(tail)){
            assets.set(tail,new Blob([bytes.subarray(start,start+size)],{type:blobType(tail)}));
          }
        }
      }
      at=start+Math.ceil(size/512)*512;
    }
    if(!Array.isArray(project?.objects)||!project.objects.length||project.objects.some(o=>!o||typeof o!=='object'||!o.sprite||
      (o.script!=null&&typeof o.script!=='string'&&!Array.isArray(o.script))))throw Error('올바른 엔트리 작품이 아닙니다.');
    return {project,assets};
  }
  async function read(file){
    if(!(file instanceof Blob)||!file.size||file.size>archiveLimit)throw Error('16MB 이하의 .ent 작품 파일을 선택해 주세요.');
    const signature=new Uint8Array(await file.slice(0,2).arrayBuffer());
    if(signature[0]!==31||signature[1]!==139)return projectFromTar(new Uint8Array(await file.arrayBuffer()));
    if(!globalThis.DecompressionStream)throw Error('이 브라우저에서는 압축된 작품을 불러올 수 없습니다.');
    const reader=file.stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks=[];let length=0;
    try{
      while(true){
        const {done,value}=await reader.read();if(done)break;
        length+=value.length;
        if(length>unpackedLimit){await reader.cancel();throw Error('압축을 푼 작품 파일이 너무 큽니다.');}
        chunks.push(value);
      }
    }finally{reader.releaseLock();}
    const bytes=new Uint8Array(length);let offset=0;
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
    return projectFromTar(bytes);
  }
  const allMedia=project=>project.objects.flatMap(({sprite})=>[
    ...(Array.isArray(sprite?.pictures)?sprite.pictures:[]).map(item=>[item,'image']),
    ...(Array.isArray(sprite?.sounds)?sprite.sounds:[]).map(item=>[item,'sound'])
  ]);
  function assetFor(item,key,kind,assets){
    const exact=assetsPath(item[key],kind);
    if(exact&&assets.has(exact))return exact;
    const filename=item.filename;
    if(typeof filename!=='string'||!/^[\w-]{4,80}$/.test(filename))return;
    const ext=String(kind==='sound'?item.ext||'.mp3':item.imageType||'png').replace(/^\./,'').toLowerCase();
    const path=filename.slice(0,2)+'/'+filename.slice(2,4)+'/'+kind+'/'+filename+'.'+ext;
    if(assets.has(path))return path;
    // Some official archives retain a .jpeg URL but package the same image as PNG.
    if(kind==='image'||kind==='thumb'){
      const stem=(exact||path).replace(/\.[^.]+$/,'');
      return extensions[kind].map(e=>stem+'.'+e).find(candidate=>assets.has(candidate));
    }
    return undefined;
  }
  const builtIn=url=>/^(?:\.\/bower_components\/entry-js\/images\/media\/|https:\/\/playentry\.org\/lib\/entry-js\/images\/media\/)[\w.-]+$/i.test(url||'');
  async function safeBlob(blob){
    if(blob.type!=='image/svg+xml')return blob;
    const node=new DOMParser().parseFromString(await blob.text(),'image/svg+xml');
    if(node.documentElement.localName!=='svg'||node.querySelector('parsererror'))throw Error('작품에 손상된 SVG 그림이 있습니다.');
    node.querySelectorAll('script,foreignObject,iframe,object,embed').forEach(el=>el.remove());
    for(const el of node.querySelectorAll('*'))for(const {name,value} of [...el.attributes]){
      if(/^on/i.test(name)||/(^|:)href$/i.test(name)&&!/^#/.test(value)&&!/^data:image\/(png|jpeg|gif|webp);base64,/i.test(value))el.removeAttribute(name);
    }
    return new Blob([new XMLSerializer().serializeToString(node)],{type:blob.type});
  }
  async function bind(project,assets,{strict=false}={}){
    const toUrl=new Map(),toPath=new Map(),imageURLs=new Set();
    const release=()=>{for(const url of toUrl.values())URL.revokeObjectURL(url.split("#")[0]);};
    async function urlFor(path){
      if(!toUrl.has(path)){
        const blob=await safeBlob(assets.get(path));
        const base=URL.createObjectURL(blob);
        // SoundJS resolves the audio decoder from the URL extension. A fragment
        // supplies it without changing which local blob the browser fetches.
        const url=blob.type.startsWith('audio/')?base+'#sound.'+extension(path):base;
        toUrl.set(path,url);toPath.set(url,path);
        if(blob.type.startsWith('image/'))imageURLs.add(url);
      }
      return toUrl.get(path);
    }
    try{
      for(const [item,kind] of allMedia(project)){
        const path=assetFor(item,'fileurl',kind,assets);
        if(path)item.fileurl=await urlFor(path);
        else if(strict&&!builtIn(item.fileurl))throw Error('작품 안에 필요한 '+(kind==='image'?'그림':'소리')+' 파일이 없습니다.');
        if(kind==='image'){
          const thumb=assetFor(item,'thumbUrl','thumb',assets);
          if(thumb)item.thumbUrl=await urlFor(thumb);
          else if(path||!builtIn(item.thumbUrl))item.thumbUrl=item.fileurl;
        }
      }
      // Ensure local drawings load before replacing the old project. Broken art can
      // otherwise leave Entry waiting on the first render, including its Stop step.
      for(const url of imageURLs){
        const image=new Image();image.src=url;
        try{await image.decode()}catch{throw Error('작품 안의 그림 파일을 읽지 못했습니다.');}
        if(image.naturalWidth>4096||image.naturalHeight>4096)throw Error('4096픽셀을 넘는 작품 그림이 있습니다.');
      }
      return {assets,release,detach(model){
        for(const [item] of allMedia(model))for(const key of ['fileurl','thumbUrl','path']){
          const path=toPath.get(item[key]);if(path)item[key]='/uploads/'+path;
        }
        return model;
      }};
    }catch(error){release();throw error;}
  }
  function database(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('entry-workshop-media-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('assets');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
  }
  async function mediaStore(key,value){
    const db=await database();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('assets',value?'readwrite':'readonly');
      const table=tx.objectStore('assets'),request=value?table.put(value,key):table.get(key);
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error||Error('작품 미디어를 저장하지 못했습니다.'));
    });}finally{db.close();}
  }
  window.WorkshopEnt={read,bind,mediaStore};
})();
