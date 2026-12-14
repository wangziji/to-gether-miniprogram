(() => {
  const names = ['周澄','夏青','小闻'];
  const digits = {CNY:2,AUD:2,JPY:0,KWD:3};
  const money = (n,unit) => (n/10**digits[unit]).toFixed(digits[unit]);
  function allocate({minor,unit,people}) {
    return people.map((name,i) => [name,Math.floor(minor/people.length) + Number(i<minor%people.length)]);
  }
  const initial = () => [
    {title:'机场快线',minor:7500,unit:'AUD',people:names},
    {title:'咖啡与甜点',minor:2890,unit:'AUD',people:names.slice(0,2)},
    {title:'出发前 · 旅行保险',minor:30000,unit:'CNY',people:names},
  ];
  function ledger(s,u,mode) {
    const {btn,row,panel,tag,note,pick,field,get,go,esc}=u;
    s.items ??= initial();
    s.version ??= 3;
    s.people ??= [...names];
    s.unit ??= 'AUD';
    s.confirmed ??= [];
    s.name ??= '周澄';
    s.view ??= mode;
    const person = pick('当前用户',names,s.name,n=>{s.name=n;go(0,`以${n}身份打开报表`)});
    const sums = {};
    for (const item of s.items) sums[item.unit]=(sums[item.unit] || 0)+item.minor;
    const totals = Object.entries(sums).map(([unit,n])=>row(unit,money(n,unit))).join('');
    const header = `<div class="hero"><p>墨尔本假期　/　${s.items.length} 笔消费</p><h2>旅行账本</h2>${totals}</div>`;
    function showForm(index) {
      const item=s.items[index];
      s.edit=index;
      s.unit=item?.unit ?? 'AUD';
      s.people=[...(item?.people ?? names)];
      s.draft=item?.title ?? '菲茨罗伊午餐';
      s.amount=item?money(item.minor,item.unit):'100.01';
      s.view='edit'; s.preview=null;
      go(1,index===undefined?'选择币种和参加分摊的人':'已打开原记录，不修改已保存版本');
    }
    if(s.view==='edit') {
      const remember=()=>{s.draft=get('title');s.amount=get('sum');s.preview=null};
      function preview() {
        remember();
        const d=digits[s.unit];
        const [major,fraction='']=s.amount.split('.');
        const minor=Number(major+fraction.padEnd(d,'0'));
        if(!s.draft.trim()||s.draft.trim().length>80||!s.people.length||!/^\d+(\.\d+)?$/.test(s.amount)||fraction.length>d||minor<1||minor>=1e12)
          return go(3,`请检查名称、分摊人或金额，${s.unit} 最多 ${d} 位小数。`);
        s.preview={minor,title:s.draft.trim(),unit:s.unit,people:[...s.people]};
        go(1,'查看分摊预览，确认后才入账');
      }
      if(s.preview) {
        const p=s.preview;
        return panel('确认分摊',row('消费项',esc(p.title))+row('合计',`${p.unit} ${money(p.minor,p.unit)}`)+
          allocate(p).map(([name,n])=>row(name,money(n,p.unit))).join('')+
          btn('保存本笔消费',()=>{
            const changed=!s.items[s.edit] || ['title','minor','unit','people'].some(k=>String(p[k])!==String(s.items[s.edit][k]));
            if(changed) {
              if(s.edit===undefined)s.items.push(p);else s.items[s.edit]=p;
              s.version++;s.confirmed=[];
            }
            s.view='report';s.preview=null;go(2,changed?'记录已保存，新版本需要重新确认':'未发生改动，保留确认状态');
          })+btn('返回修改',()=>{s.preview=null;go(1,'继续编辑')},'soft')+
          btn('模拟名单已变化',()=>{s.preview=null;go(3,'名单有变，请重新核对参与者后预览')},'plain'));
      }
      return panel(s.edit===undefined?'记一笔':'修改消费',
        field('消费名称','title',s.draft??'菲茨罗伊午餐')+
        field('实际金额','sum',s.amount??'100.01')+
        pick('币种',Object.keys(digits),s.unit,unit=>{remember();s.unit=unit;go(1,`按 ${digits[unit]} 位小数核对金额`)})+
        row('参与分摊',`${s.people.length} 人`)+
        btn('全员均摊',()=>{remember();s.people=[...names];go(1,'选中全部参与账号')},'soft')+
        names.map(name=>btn((s.people.includes(name)?'✓ ':'')+name,()=>{
          remember();s.people=names.filter(n=>n===name?!s.people.includes(n):s.people.includes(n));go(1,'按当前所选人员均摊');
        },s.people.includes(name)?'soft':'plain')).join('')+
        btn('预览每人金额',preview)+btn('取消',()=>{s.view='report';go(0,'未保存，原账本不变')},'plain'));
    }
    const report = s.items.map((c,i)=>panel(esc(c.title),row(`${c.people.length} 人均摊`,`${c.unit} ${money(c.minor,c.unit)}`)+
      allocate(c).map(([name,n])=>row(name,money(n,c.unit))).join('')+
      btn('编辑这笔',()=>showForm(i),'plain'))).join('');
    const confirm = panel(`报表 v${s.version}`,row('已确认',`${s.confirmed.length} / 3 人`)+
      names.map(n=>row(n,tag(s.confirmed.includes(n)?'已确认':'待确认'))).join('')+
      btn('确认这一版',()=>{s.confirmed.push(s.name);go(2,`${s.name}已确认当前报表，不产生转账`)},'primary',s.confirmed.includes(s.name))+
      btn('模拟其他人改账',()=>{s.items[0].minor+=100;s.version++;s.confirmed=[];go(3,'报表已更新，请核对新版本')},'soft'));
    const byPerson=names.map(name=>{
      const amounts={};
      for(const c of s.items){
        const share=allocate(c).find(([n])=>n===name);
        if(share) amounts[c.unit]=(amounts[c.unit]??0)+share[1];
      }
      return row(name,Object.entries(amounts).map(([unit,n])=>`${unit} ${money(n,unit)}`).join(' / '));
    }).join('');
    return (mode==='confirm'?person:'')+header+btn('＋ 记一笔',()=>showForm())+panel('个人分摊 · 按币种汇总',byPerson)+
      (mode==='confirm'?confirm:'')+report+(mode==='confirm'?'':note('仅汇总实际开支和分摊，不进行支付或转账。'));
  }
  point('D-20','只记录消费，不结算','查看行程账本|按人分摊|核对分币种明细|更正记录','账本可读|核对明细|新版本生效|名单需更新','付款人不影响均摊对象，金额变更不生成债务或收款提醒。',(s,u)=>ledger(s,u,'report'));
  point('AFT-01','新增或修改消费','填写消费和金额|选择币种和人员|预览明细|确认保存','待填写|分摊预览|已记录|金额或名单无效','录入 JPY 10.5，提示精度不符；改为整数后重试。',(s,u)=>ledger(s,u,'edit'));
  point('AFT-04','部分人员均摊','选中一笔消费|勾选分摊人|按最小单位分配余数|检查金额守恒','待选择|已分配|金额已核对|分摊人为空','全员默认随团成员。可以按份数计入保管身份人数，不展示证件。主行程和子行程账本分开。',(s,u)=>{
    if(!s.people)s.people=names.slice(0,2);
    return ledger(s,u,'edit');
  });
  point('AFT-05','共同确认返程报表','打开最新账本|分币种核对|成员逐人确认|保留版本记录','返程待确认|核对中|当前用户已确认|修改后重新确认','切换人员确认同一版，再模拟改账，之前的确认不计入新版。',(s,u)=>ledger(s,u,'confirm'));
  const tripArt=`<svg viewBox="0 0 320 130" width="100%" aria-label="墨尔本黄昏插图"><rect width="320" height="130" rx="10" fill="#f9ddac"/><circle cx="237" cy="49" r="26" fill="#eb9666"/><path d="M0 84 40 65 64 76 95 55 129 70 186 51 249 72 320 61V130H0" fill="#80a79e"/><path fill="#295c55" d="M0 97h58V53h13v44h14V31h17v66h9V62h21v35h40V46h24v51h10V68h12v29h41V77h30v20h31v33H0"/><path d="M0 112Q100 94 168 115T320 111" stroke="#f9ddac" fill="none" stroke-width="3"/></svg>`;
  function story(s,{btn,panel,row,note,field,get,esc,go,pick},sharing) {
    s.title??='沿着雅拉河，走进墨尔本';
    s.channel??='微信好友';
    const selection=pick('分享给',['微信好友','微信群','朋友圈'],s.channel,v=>{
      s.channel=v;s.checked=false;s.sent=false;go(1,'请按新的受众范围检查公开预览');
    });
    const article=panel(esc(s.title), (s.photo||sharing?tripArt:'')+
      '<p class="fine">AI 整理 · 12 月 14 日 — 15 日</p><p>第一天　坐机场快线抵达市中心，沿雅拉河散步。</p><p>第二天　穿过巷弄，去维州美术馆看展。</p>');
    if(sharing)return selection+article+note('已去除私密子行程、票据、邀请信息与照片位置。')+
      (s.sent?btn('停用在线分享',()=>{s.sent=false;s.checked=false;go(3,'链接已失效，已保存的图片不能远程收回')},'danger'):
        btn(s.checked?`分享给${s.channel}`:'确认这份公开预览',()=>{
          if(s.checked){s.sent=true;go(2,'已模拟分享，不产生行程访问权')}else{s.checked=true;go(1,'请主动选择分享')}
        }))+
        btn('模拟来源被撤销',()=>{s.sent=false;s.checked=false;go(3,'原预览已作废；重新剔除不可见内容')},'plain');
    if(!s.started)return `<div class="hero"><p>墨尔本假期 · 两天一晚</p><h2>留住这次旅行</h2></div>`+
      panel('本次可用素材',row('主行程','2 天 · 4 项')+row('私人照片','待选择')+btn('生成回顾',()=>{s.started=true;go(1,'已生成私人草稿')})+
        btn('模拟生成失败',()=>{s.started=true;go(3,'自动整理暂不可用，可手工编辑标题和照片')},'soft'));
    return article+(s.saved?note('已存为私有回顾，未自动分享。')+btn('继续编辑',()=>{s.saved=false;go(1,'正在编辑私有版本')},'soft'):
      panel('编辑私人回顾',field('标题','title',s.title)+btn(s.photo?'移除照片':'添加示例照片',()=>{s.title=get('title');s.photo=!s.photo;go(1,'照片只保存在当前草稿')},'soft')+
        btn('保存回顾',()=>{if(!get('title').trim())return go(3,'请填写标题');s.title=get('title');s.saved=true;go(2,'仅保存私人版本')})));
  }
  point('AFT-02','编辑旅行回顾','选择可见安排|按天生成草稿|编辑标题与照片|保存私人版本','已选行程|草稿可编辑|私有已保存|生成或校验失败','模型不可用时仍可人工整理，不能自动公开任何内容。',(s,u)=>story(s,u,false));
  point('AFT-03','安全分享旅行回顾','选择分享范围|检查公开副本|确认后分享|管理分享链接','待预览|预览已核对|已创建分享|分享失效','分享前切换渠道，旧确认失效；分享后可撤销在线入口。',(s,u)=>story(s,u,true));
})();
