(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const plain = line => esc(line.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const doc = lines => lines.map(({line}) => {
    if (/^#{1,3} /.test(line)) return `<h3>${plain(line.replace(/^#+ /,''))}</h3>`;
    return `<p class="${line.startsWith('- ') ? 'bullet' : ''}">${plain(line.replace(/^- /,''))}</p>`;
  }).join('');
  const fullList = modules.flatMap(m => Object.entries(m.entries)
    .map(([id,body]) => ({...points.get(id),body,m}))
    .sort((a,b) => Number(a.id.startsWith('D-')) - Number(b.id.startsWith('D-'))));
  let current;
  let matches = fullList;
  const sessions = new Map();
  const callbacks = [];
  const session = () => sessions.get(current.id);
  const arrow = '<i class="arrow" aria-hidden="true"></i>';
  const box = (text,active,extra='',step='') => `<div class="box ${extra}${active?' active':''}" ${active?'aria-current="step"':''}>${step ? `<span class="step">${step}</span>` : ''}${esc(text)}</div>`;
  function redraw() {
    const {index,message,trace} = session();
    const {flow,states} = current;
    const stepIndex = index === 3 ? -1 : index === 2 ? 3 : index === 1 ? Math.min(2, trace.length) : 0;
    $('flow').innerHTML = `<div class="route">${flow.map((step,i) =>
      box(step, stepIndex === i,'',`0${i+1}`)).join(arrow)}</div>`;
    $('state').innerHTML = `<div class="states">${states.slice(0,3).map((label,i) =>
      box(label,index === i)).join(arrow)}<i class="down"><small>分支</small></i>${box(states[3],index === 3,'bad')}</div>`+
      (trace.length ? `<div class="actual"><b>实际操作路径</b>${trace.map(({from,action,to})=>
        `<div>${esc(states[from])} <span>— ${esc(action)} →</span> ${esc(states[to])}</div>`).join('')}</div>` : '');
    $('now').textContent = states[index];
    $('message').textContent = message;
  }
  function renderDevice(resetScroll=false) {
    const screen = $('screen');
    const active = document.activeElement;
    const previous = screen.contains(active) ? active.textContent : '';
    const scroll = screen.scrollTop;
    callbacks.length = 0;
    const { data } = session();
    const register = fn => callbacks.push(fn)-1;
    const ui = {
      esc,
      btn: (label,fn,kind='primary',disabled=false) =>
        `<button type="button" class="btn ${esc(kind)}" data-event="${register(fn)}" ${disabled?'disabled':''}>${esc(label)}</button>`,
      panel: (title,html) => `<section class="panel">${title?`<h3>${title}</h3>`:''}${html}</section>`,
      tag: text => `<span class="tag">${text}</span>`,
      row: (label,value) => `<div class="row"><span>${label}</span><span>${value??''}</span></div>`,
      field: (label,key,value='',type='text') => `<label class="field">${esc(label)}<input id="field-${esc(key)}" type="${esc(type)}" autocomplete="off" value="${esc(value)}"></label>`,
      get: key => $('field-'+key)?.value ?? '',
      note: text => `<div class="note">${text}</div>`,
      pick: (key,options,selected,fn) => `<div class="pick" role="group" aria-label="${esc(key)}">${options.map(value =>
        `<button type="button" class="btn" aria-pressed="${value===selected}" data-event="${register(()=>fn(value))}">${esc(value)}</button>`).join('')}</div>`,
      go: (index,message='') => {
        const sessionData=session();
        sessionData.trace.push({from:sessionData.index,action:sessionData.last,to:index});
        if(sessionData.trace.length>4)sessionData.trace.shift();
        Object.assign(session(),{index,message});
        redraw();
        renderDevice();
      }
    };
    $('app-title').textContent = current.title;
    screen.innerHTML = current.render(data,ui);
    screen.scrollTop = resetScroll ? 0 : scroll;
    if(previous) [...screen.querySelectorAll('button')].find(b=>b.textContent===previous && !b.disabled)?.focus({preventScroll:true});
  }
  $('screen').addEventListener('click',e=>{
    const el = e.target.closest('button[data-event]');
    if (el && !el.disabled) {
      session().last=el.textContent.trim();
      callbacks[Number(el.dataset.event)]();
    }
  });
  function showArticle() {
    const {id,title,body,edge,m} = current;
    const nfr = m.paragraphs.findIndex(p=>p.line==='## Non-functional');
    const functional = m.paragraphs.slice(1,nfr).filter(p=>!p.line.includes('prototype.html'));
    const related = functional.filter(p=>p.ids.includes(id) && !p.line.includes('](../2026'));
    const heading = (title,which) => `<div class="figure-title"><h2>${title}</h2><button data-zoom="${which}">放大 ↗</button></div><div id="${which}" role="img" aria-label="${esc(current.title)} · ${title}" class="drawing"></div>`;
    const details = (label,content) => `<details class="inline-doc"><summary>${label}</summary>${content}</details>`;
    $('article').innerHTML = `<div class="lead"><div class="crumb"><b>${id}</b><span>${['一期','二期','三期'][m.id==='07'?2:m.id==='06'?1:0]}　/　${m.title}</span></div>
      <h1>${esc(title)}</h1><p class="explanation">${plain(body)}</p></div>
      <div class="below">${heading('交互流程','flow')}${heading('状态转移','state')}
      <div class="edge"><b>边界场景</b>${esc(edge)}</div>
      ${related.length ? details('本条关联的实施细则',doc(related)) : ''}
      ${details('Functional · 模块正文与验收用例',doc(functional))}
      ${details('Non-functional · 性能与合规',doc(m.paragraphs.slice(nfr+1)))}
      ${details('跨模块验收基线',doc(baseline.split('\n').map(line=>({line}))))}</div>`;
    $('reader').scrollTop = 0;
    document.title = `${id} · ${title} | to-gather`;
  }
  function renderCatalog(reveal) {
    const query = $('search').value.trim().toLowerCase();
    matches = fullList.filter(p => `${p.id} ${p.title} ${p.body} ${p.edge} ${p.m.title}`.toLowerCase().includes(query));
    $('count').textContent = query ? `匹配 ${matches.length} 项` : `全部需求 · ${matches.length} 项`;
    $('clear').hidden = !query;
    $('catalog').innerHTML = modules.map(m=>{
      const group = matches.filter(p=>p.m===m);
      if (!group.length) return '';
      return `<details ${query || m===current.m?'open':''}><summary>${m.id}　${m.title}<small>${group.length}</small></summary>
        ${group.map(p=>`<a href="#${p.id}" ${p.id===current.id?'aria-current="page"':''}><code>${p.id}</code><span>${esc(p.title)}</span></a>`).join('')}</details>`;
    }).join('') || '<p class="edge">没有匹配项，试试输入编号或缩短关键词。</p>';
    const chosen = $('catalog').querySelector('[aria-current]');
    if (chosen && reveal) {
      const top = chosen.getBoundingClientRect().top;
      if(top<180 || top>innerHeight-65) $('library').scrollTop += top-innerHeight*.42;
    }
    const pos = matches.indexOf(current);
    $('counter').textContent = `${fullList.indexOf(current)+1} / ${fullList.length}`;
    $('previous').disabled = pos<=0;
    $('next').disabled = pos===matches.length-1 || !matches.length;
  }
  const firstState = () => ({index:0,message:'操作手机页面，查看状态变化。',data:{},trace:[]});
  function route(event) {
    const requested = new URL(event?.newURL || location.href).hash.slice(1).toUpperCase();
    current = fullList.find(p=>p.id===requested) || fullList.find(p=>p.m.id===requested) ||
      fullList.find(p=>p.id==='TEAM-01');
    if (!sessions.has(current.id)) sessions.set(current.id,firstState());
    if (!matches.includes(current)) $('search').value='';
    showArticle();
    renderCatalog(true);
    redraw();
    renderDevice(true);
    $('library').classList.remove('open');
    window.scrollTo(0,0);
  }
  $('menu').onclick = () => $('library').classList.toggle('open');
  $('catalog').onclick = e => {if(e.target.closest('a')) $('library').classList.remove('open')};
  $('previous').onclick = () => {location.hash=matches[matches.indexOf(current)-1].id};
  $('next').onclick = () => {location.hash=matches[matches.indexOf(current)+1].id};
  $('search').oninput = () => renderCatalog(false);
  $('search').onkeydown = e => {if(e.key==='Enter' && matches.length)location.hash=matches[0].id};
  $('clear').onclick = () => {$('search').value='';renderCatalog(true)};
  $('reset').onclick = () => {sessions.set(current.id,firstState());renderDevice(true);redraw()};
  $('article').onclick = e => {
    const which = e.target.dataset.zoom;
    if (!which) return;
    $('zoom-title').textContent = current.title + (which==='flow'?' · 交互流程':' · 状态转移');
    $('zoom-content').innerHTML = `<div class="drawing">${$(which).innerHTML}</div>`;
    $('zoom').showModal();
  };
  $('close-zoom').onclick = () => $('zoom').close();
  addEventListener('hashchange', route);
  route();
})();
