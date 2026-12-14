import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function exercise({api,evaluate,scratch,root,ids}) {
  const setSize = (width,height=900) => api('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await setSize(1440);
  await api('Page.navigate',{url:new URL('prototype.html#TRIP-03',root).href});
  for(let attempt=0;attempt<60;attempt++){
    if(await evaluate(()=>document.querySelector('#article h1')?.textContent))break;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  const shot=async name=>{
    const {data}=await api('Page.captureScreenshot',{format:'png'});
    await writeFile(join(scratch,`${name}.png`),Buffer.from(data,'base64'));
  };
  await shot('map');
  const visit=async id=>{
    assert(await evaluate(key=>{
      const a=document.querySelector(`#catalog a[href="#${key}"]`);
      a?.click();
      return !!a;
    },id),id);
    for(let i=0;i<30;i++){
      if(await evaluate(key=>document.querySelector('#catalog a[aria-current]')?.hash===`#${key}`,id))return;
      await new Promise(resolve=>setTimeout(resolve,20));
    }
    throw Error('Could not select '+id);
  };
  const act = label => evaluate(text=>{
    const el=[...document.querySelectorAll('#screen button:not(:disabled)')].find(e=>e.textContent===text);
    if(!el)throw Error(`Missing ${text}: ${document.getElementById('screen').innerText}`);
    el.click();
  },label);
  const unique=[new Set(),new Set(),new Set()];
  const errors=[];
  let actions=0;
  for(const id of ids) {
    await visit(id);
    const info=await evaluate(()=>{
      const q=sel=>document.querySelector(sel);
      const flow=q('#flow'), state=q('#state'), screen=q('#screen');
      const issues=[];
      if(!q('.explanation').innerText||!q('.edge').innerText)issues.push('missing article');
      if(flow.querySelectorAll('.box').length!==4||state.querySelectorAll('.box').length!==4)issues.push('missing diagram');
      if(!screen.innerText||!screen.querySelector('button:not(:disabled)'))issues.push('no interactive control');
      const texts=[flow.innerText,state.innerText,screen.innerText];
      const reset=q('#reset');
      const buttons=()=>[...screen.querySelectorAll('button:not(:disabled)')];
      const count=buttons().length;
      for(let i=0;i<count;i++){
        reset.click();
        const button=buttons()[i];
        if(!button){issues.push('unstable initial actions');break;}
        button.click();
        if(!q('#state .active')||!screen.innerText)issues.push('state transition');
      }
      reset.click();
      return {texts,issues,count};
    });
    info.texts.forEach((t,n)=>unique[n].add(t));
    if(info.issues.length)errors.push([id,...info.issues]);
    actions+=info.count;
  }
  console.log(`Initial states: ${unique.map(x=>x.size)} unique flow/state/screen texts. ${actions} initial actions.`);
  assert.deepEqual(errors,[]);
  for(const set of unique) assert.equal(set.size,ids.length);
  await visit('D-06');await act('查看提议');await act('通过这条');
  assert(await evaluate(()=>document.querySelector('#screen').innerText.includes('待处理 · 2')));
  await act('查看提议');await act('退回');
  assert(await evaluate(()=>document.querySelector('#screen').innerText.includes('待处理 · 1')));
  assert(await evaluate(()=>document.querySelector('#state .actual').innerText.includes('退回')));
  await visit('AFT-04');await act('预览每人金额');
  assert(await evaluate(()=>document.querySelector('#screen').innerText.includes('50.01')));
  await act('保存本笔消费');
  await visit('AFT-05');await act('确认这一版');await act('模拟其他人改账');
  assert(await evaluate(()=>document.querySelector('#now').innerText.includes('重新确认')));
  await evaluate(()=>document.querySelector('[data-zoom="flow"]').click());
  assert(await evaluate(()=>document.querySelector('#zoom').open));
  await evaluate(()=>document.querySelector('#close-zoom').click());
  assert(await evaluate(()=>{
    const search=document.querySelector('#search');search.value='GDE-04';search.dispatchEvent(new Event('input'));
    const found=!!document.querySelector('#catalog a[href="#GDE-04"]');
    document.querySelector('#clear').click();return found;
  }));
  for(const [width,height] of [[1440,900],[1200,800],[820,1000],[390,844],[320,720]]){
    await setSize(width,height);
    const overflow=await evaluate(()=>{
      const bad=[];
      for(const el of document.querySelectorAll('#catalog a')) {
        // Use a synthetic navigation for layout samples to avoid Chrome's history-write throttling.
        dispatchEvent(new HashChangeEvent('hashchange',{newURL:el.href}));
        for(const name of ['html','#reader','#screen','.drawing','.simulation']){
          const node=document.querySelector(name);
          if(node.scrollWidth>node.clientWidth+1)bad.push([el.hash,name,node.scrollWidth,node.clientWidth]);
        }
      }
      return bad;
    });
    if(overflow.length)console.log(width,overflow.slice(0,30));
    assert.equal(overflow.length,0,`overflow at ${width}`);
  }
  await setSize(1440);
  await visit('AI-03');await act('上传并识别');await act('请周澄决定');await shot('decide');
  await visit('TEAM-01');await shot('team');
  await setSize(390,844);await visit('WAY-01');await shot('mobile');
  console.log(`Chrome: ${ids.length} point views, ${ids.length*5} layout checks, search, zoom, single decisions and split expenses.`);
}
