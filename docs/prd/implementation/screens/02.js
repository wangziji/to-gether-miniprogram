(() => {
  const main = '墨尔本假期', side = '海边看企鹅', code = 'M8K6Q2', sub = 'P7X9A3';
  const hero = (title, detail) => `<div class="hero"><h2>${title}</h2><p>${detail}</p></div>`;
  const actions = (...items) => `<div class="actions">${items.join('')}</div>`;
  const change = (s, go) => (patch, index, message) => () => {
    Object.assign(s, patch);
    go(index, message);
  };
  const preview = ({panel,row,tag}, name = main, leader = '周澄', count = 8) =>
    panel(name, row('领队', leader) + row('出行日期', '12 月 18 日至 24 日') +
      row('团员', `${count} / 50 人`) + tag(count < 50 ? '可加入' : '人数已满'));
  const validate = ({name,start,end}) => {
    if (!name || [...name].length > 20) return '别名请填写 1–20 字，首尾空格不计';
    if (start && end) {
      const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
      if (days < 1) return '返程日不能早于出发日';
      if (days > 60) return '返程日超出范围，含出发日最多 60 天';
    }
    return '';
  };
  const form = ({field,note}, draft, error) =>
    field('行程别名', 'name', draft.name) +
    note(error?.startsWith('别名') ? error : '别名会显示在微信卡片和邀请预览里，请勿填写个人号码。') +
    field('出发日（选填）', 'start', draft.start, 'date') +
    field('返程日（选填）', 'end', draft.end, 'date') +
    (error?.startsWith('返程') ? note(error) : '');
  const read = get => ({name:get('name').trim(), start:get('start'), end:get('end')});

  point('D-01','一趟旅行一个团队','打开上次旅行|选择下一趟|新建旅行团队|核对两份主行程','上趟已结束|新团队待确认|两趟分别保存|原团队已有主行程','尝试在旧团队再加主行程，保留原记录并引导新建。',(s,{btn,panel,row,note,go})=>{
    const set = change(s,go);
    return panel('已结束 · 塔州周末',row('主行程','塔州周末')+row('领队','周澄')) +
      (s.created ? hero(main,'刚创建 · 主行程 1 个') + row('新邀请',code) + note('新团队里只有你，老朋友需要重新邀请。') :
        s.next ? panel('下一趟 · '+main,note('为这趟旅行单独建队，旧日程和名单留在原处。')+
          btn('创建团队和主行程',set({created:true},2,'两趟旅行已分开'))) :
          actions(btn('筹备下一趟旅行',set({next:true},1,'新团队由周澄带队')),
            btn('在塔州周末再加主行程',set({next:true},3,'每个团队只能有一个主行程，请新建团队'),'plain')));
  });

  point('D-02','谁来决定这次改动','切换领队身份|查看负责的行程|决定集合时间|核对本人指南','主行程领队随团|已选负责范围|本次决定已保存|跨行程决定被拒','周澄不随团仍能管理主行程，但不能代夏青通过子行程改动。',(s,{btn,pick,row,panel,note,go})=>{
    const set = change(s,go), junior = s.who === '夏青', key = junior ? 'beach' : 'city';
    return pick('who',['周澄','夏青'],s.who || '周澄',v=>set({who:v},1,'已切换到'+v)()) +
      panel(junior ? side : main,row('我的身份',junior ? '子行程领队' : '主行程领队') +
        (junior ? note('可管理这次看企鹅的参与者。') : row('本人指南',s.away?'不生成':'随团准备中')+
          btn(s.away?'改为随团':'只管理，不随团',set({away:!s.away},2,'已更新本人指南，团队管理权不变'),'soft')))+
      panel('集合时间调整',row(junior?'码头集合':'酒店集合',junior?'17:30 → 18:00':'08:00 → 08:30')+
        (s[key]?note('已通过 · 新时间已生效'):btn('通过这条改动',set({[key]:true},2,'仅更新当前行程'))))+
      btn('尝试代另一位领队决定',set({},3,'只有该行程的领队能通过'),'plain');
  });

  point('D-03','接受邀请就能同行','夏青打开邀请|确认加入|周澄更新邀请|复查团员资格','尚未加入|已成为团员|邀请更新，席位保留|已被领队移出','重置不影响夏青，移出后再开原邀请也不能恢复资格。',(s,ui)=>{
    const {btn,go,panel,row,note}=ui, set=change(s,go);
    if(s.removed) return note('行程已不可用。')+btn('再开原邀请',s.fresh?set({},3,'邀请已失效'):set({removed:false,in:false,confirm:false},0,'邀请仍有效，请重新确认'));
    if(!s.in) return preview(ui)+btn('夏青 · 接受邀请',set({in:true},1,'已加入，无需等待批准'));
    return hero('欢迎，夏青','12 月 18 日 · 到达墨尔本')+
      panel('周澄的团队管理',row('夏青','正式团员')+row('当前邀请',s.fresh?'V6Y9S2':code)+
        (s.fresh?note('新朋友请用新码，夏青可以继续查看日程。'):btn('重置邀请',set({fresh:true},2,'名单没有变化')))+
        (s.confirm?btn('确认移出夏青',set({removed:true},3,'夏青已失去团队访问权'),'danger'):
          btn('移出夏青',set({confirm:true},1,'将同时删除她发起的子行程并撤销观察'),'plain')));
  });

  point('D-04','从独行到结伴','夏青安排傍晚|保留为个人安排|邀请小闻加入|处理小闻的建议','只有主行程|一人子行程|原安排有了同伴|主领队无法代批','邀请后沿用原安排和邀请码，周澄无法替夏青接受改动。',(s,{btn,panel,row,note,go})=>{
    const set=change(s,go);
    return hero('12 月 20 日 · 傍晚','夏青的自由时间')+
      (!s.solo?btn('自己去看企鹅',set({solo:true},1,'已创建个人安排')):
        panel(side,row('领队','夏青')+row('邀请 CODE',sub)+row('同行',s.pair?'夏青、小闻':'只有我')+
          (!s.pair?btn('邀请小闻并接受',set({pair:true},2,'仍是同一条子行程')):
            s.ok?note('已改到 18:30，同行两人都能看到。'):
              panel('小闻建议晚半小时',actions(btn('夏青通过',set({ok:true},2,'集合时间已更新')),
                btn('周澄代为通过',set({},3,'这条建议仍在等夏青决定'),'plain'))))));
  });

  point('D-05','同一天，不同人的安排','查看夏青的下午|切换周澄视角|核对小闻可见范围|检查受限入口','本人时间线|主行程冲突提示|仅显示受邀内容|私密入口不可用','未受邀的周澄只见一次冲突提示，小闻无法反向打开主行程。',(s,{pick,btn,panel,row,note,go})=>{
    const who=s.who||'夏青', set=change(s,go);
    return pick('who',['夏青','周澄','小闻'],who,v=>set({who:v},v==='周澄'?1:2,'正在查看'+v+'的时间线')())+
      panel('12 月 20 日 · 周日',(who==='小闻'?'':row('12:00','团队午餐'))+
        (who==='周澄'?row('16:00','看展 · 夏青这段另有安排'):row('16:00','海边看企鹅')+row('17:30','码头散步')))+
      (who==='夏青'?note('这两段覆盖了我的看展安排，团队原日程没变。'):
        btn(who==='小闻'?'打开主行程旧链接':'尝试查看另有安排的详情',set({},3,'行程不存在或不可用'),'plain'));
  });

  point('D-07','有邀请码，能改日程吗','查看手中的邀请|用微信身份加入|提交集合建议|核对最新身份','仅持有码|当前为团员|建议等待决定|身份已失效','即使保存了 CODE，被移出后也不能继续提交草稿。',(s,{btn,row,panel,note,go})=>{
    const set=change(s,go);
    return panel('小闻 · 当前身份',row('邀请 CODE',code)+row('身份',s.in?'团员':'未加入')+
      (!s.in?btn('确认加入'+main,set({in:true},1,'已用小闻的身份加入')):btn('模拟被领队移出',set({in:false,sent:false},3,'已移出，草稿没有提交'),'plain')))+
      panel('我的本地草稿',note('建议大家在入口碰面')+
        (s.sent?note('待周澄决定 · 正式日程尚未改动'):btn('提交建议',s.in?set({sent:true},2,'已提交给领队'):set({},3,'邀请码不能用来写入，请先加入'))));
  });

  point('TEAM-01','创建旅行团队','填旅行别名|选日期和是否随团|提交创建|进入主行程或邀请','仅需一个别名|正在确认提交|主行程已创建|表单有误或回执丢失','日期最多含首尾 60 天；没收到回执时重试原提交，不会多建一个团队。',(s,ui)=>{
    const {btn,row,note,go,get,esc,pick,panel}=ui, set=change(s,go);
    if(s.done) return hero(esc(s.draft.name),'主行程 · 周澄带队')+row('本人指南',s.mode==='只管理'?'不生成':'随团准备')+
      actions(btn('进入主行程',set({view:'trip'},2,'已打开主行程')),btn('邀请',set({view:'invite'},2,'已准备好邀请'),'soft'))+
      (s.view==='trip'?panel('我的日程',note('还没有项目，从抵达当天开始安排吧。')):row('邀请 CODE',code));
    if(s.wait) return panel('还没收到创建结果',note('已保留「'+esc(s.draft.name)+'」这次提交。')+btn('重试原提交',set({done:true},2,'已找回刚创建的团队')));
    const submit=lost=>()=>{
      s.draft=read(get); s.error=validate(s.draft);
      if(s.error) return go(3,s.error);
      if(lost) return set({wait:true},3,'网络中断，暂时无法确认结果')();
      set({done:true},2,'团队和主行程已一起创建')();
    };
    return form(ui,s.draft||{name:main},s.error)+
      pick('mode',['我也随团','只管理'],s.mode||'我也随团',v=>set({mode:v,draft:read(get)},1,'之后也可以改')())+
      actions(btn('创建团队',submit(false)),btn('模拟提交后断网',submit(true),'plain'));
  });

  point('TEAM-02','领取专属邀请码','打开新建团队|分配六位短码|核对是否重复|展示可用邀请','还没分配|正在核对候选码|专属码可分享|候选码已经用过','遇到其他行程占用或退役的旧码，自动换一个，不影响原行程。',(s,{btn,panel,row,note,go})=>{
    const set=change(s,go);
    return hero(main,s.ready?s.ready:'邀请 · 等待分配')+
      panel('周澄的邀请',row('样式','6 位字母和数字')+note('不含 0、O、1、I、L，朋友输入时不用区分大小写。')+
        (s.ready?row('分配结果',s.retry?'已跳过旧码，换用新码':'首次分配成功'):
          !s.check?btn('生成专属码',set({check:true},1,'正在核对主、子行程的历史用码')):
          actions(btn('完成分配',set({ready:code},2,'已绑定本次主行程')),
            btn('模拟碰到退役码',set({ready:'T6E7Z4',retry:true},3,'旧码不再使用，已自动换码'),'soft'))))+
      (s.retry?btn('查看新邀请',set({shown:true},2,'新码可用了')):'')+(s.shown?row('卡片路径','/join?code='+s.ready):'');
  });

  point('TEAM-03','发到微信聊天','预览邀请卡片|选择好友或群|确认模拟发送|检查接收方入口','卡片待分享|已选收件人|聊天中已送达|分享组件不可用','无法唤起微信时展示手输码，拒绝剪贴板授权也可以手动输入。',(s,{btn,pick,note,row,panel,go})=>{
    const set=change(s,go);
    if(s.fallback) return panel('请朋友在首页输入',hero(code,'忽略大小写')+
      (s.ask?actions(btn('允许复制',set({ask:false,copied:true},2,'模拟复制成功')),btn('暂不允许',set({ask:false},3,'未复制，仍可手输'),'plain')):
        btn(s.copied?'再次复制':'复制 CODE',set({ask:true},1,'允许将邀请码放入剪贴板吗？'))));
    return panel(s.sent?'微信 · '+s.to:'小程序卡片预览',hero(main,'一起出发 · 查看邀请')+row('卡片路径','/join?code='+code))+
      (s.sent?note('对方打开后还需亲自确认加入。'):
        pick('to',['好友 · 夏青','群聊 · 周末搭子'],s.to,v=>set({to:v},1,'仅发送到所选聊天')())+
        actions(btn('模拟发送',set({sent:true},2,'邀请已发到聊天'), 'primary',!s.to),
          btn('微信分享不可用',set({fallback:true},3,'换用手动邀请'),'plain')));
  });

  point('TEAM-04','打开朋友的邀请','选择打开者|识别是否已加入|确认或直接进入|返回行程首页','收到群卡|新朋友待确认|已进入行程|离线无法加入','老团员跳过预览；新朋友断网时不占名额，恢复后重新确认。',(s,ui)=>{
    const {btn,panel,row,note,go}=ui,set=change(s,go);
    if(s.home) return panel('我的行程',s.inside?row('即将出发',main):note('还没有加入旅行。'))+
      btn('重新打开群卡',set({home:false,preview:true},s.inside?2:1,'已重新识别身份'));
    if(s.inside) return hero(main,'12 月 18 日 · 第一天')+row('09:30','机场集合')+btn('返回首页',set({home:true},2,'已回到首页'));
    if(!s.preview) return panel('微信 · 周末搭子',note('周澄分享了一个小程序')+
      actions(btn('小闻 · 第一次打开',set({preview:true},1,'请确认邀请')),btn('夏青 · 已经加入',set({inside:true},2,'欢迎回来，夏青'),'soft')));
    return preview(ui)+actions(btn(s.off?'恢复网络，确认加入':'加入',set({inside:true},2,'欢迎小闻加入')),
      btn('返回首页',set({home:true},0,'未加入'),'plain'),btn('离线确认',set({off:true},3,'网络不可用，未加入'),'plain'));
  });

  point('TEAM-05','手输朋友发来的 CODE','粘贴聊天中的短码|清理空格和横线|核对邀请预览|加入对应行程','等候输入|已整理为六位|目标已确认|格式不符或查无此码','输入 m8-k 6q2 可识别；包含易混字符时留在输入框纠正。',(s,ui)=>{
    const {field,get,btn,go,row,esc,note}=ui;
    if(s.in) return hero(s.clean===sub?side:main,'已从首页加入 · 小闻');
    return field('输入 6 位 CODE','raw',s.raw??'m8-k 6q2')+
      btn('查找邀请',()=>{
        s.raw=get('raw'); s.clean=s.raw.replace(/[\s-]/g,'').toUpperCase();
        s.valid=/^[A-HJKM-NP-Z2-9]{6}$/.test(s.clean);
        s.found=s.valid && [code,sub].includes(s.clean);
        go(s.found?1:3,!s.valid?'请输入六位，避开 0、O、1、I、L':s.found?'请核对行程':'没有这个 CODE');
      })+(s.clean?row('整理后',esc(s.clean)):'')+
      (s.found?(s.clean===sub?preview(ui,side,'夏青',1):preview(ui))+
        btn('确认加入',()=>{s.in=true;go(2,'邀请已接受');}):note('可直接粘贴带空格或横线的文字。'));
  });

  point('TEAM-06','邀请为什么打不开','选择邀请现状|检查预览|模拟确认前变动|重新核验再加入','尚未核验|预览可加入|名额已确认|邀请或容量已变化','预览不占位，确认前被重置、删除或满员时清空预览并分别说明原因。',(s,ui)=>{
    const {btn,go,pick,note}=ui,set=change(s,go);
    const reasons=['可加入','没有这个 CODE','邀请已失效','团队已删除','该子行程已删除','人数已满'];
    if(s.done) return hero('邀请已接受','已为你留好同行席位');
    if(s.error) return note(s.error)+btn('换一份邀请',set({error:'',status:'可加入',pre:false},0,'请重新检查'));
    return note(s.pre?'确认前，邀请发生了什么变化？':'选择一份收到的邀请')+
      pick('status',reasons,s.status||reasons[0],v=>set({status:v},1,'已选择邀请情形')())+
      (s.pre?preview(ui,side,'夏青',49):'')+
      btn(s.pre?'确认加入':'查看邀请',()=>{
        if(s.status && s.status!==reasons[0]) return set({error:s.status,pre:false},3,s.status)();
        if(s.pre) return set({done:true},2,'已加入第 50 位团员')();
        set({pre:true},1,'仅剩一席，确认时再检查')();
      });
  });

  point('TEAM-07','两人同时抢最后一席','查看剩余名额|选择先提交的人|同时确认加入|重放同一个请求','已有 49 位团员|两份确认待提交|仅新增一条记录|另一人遇到满员','已加入者重复确认仍可进入，另一个账号不能挤进第 51 席。',(s,{btn,pick,row,panel,note,go})=>{
    const set=change(s,go);
    return hero(main,s.win?'50 / 50 · 已满':'49 / 50 · 只差一位')+note('周澄是领队，不占团员名额。保管身份也不占位。')+
      (!s.win?panel('谁先确认？',pick('first',['夏青','小闻'],s.first,v=>set({first:v},1,v+'的确认先到')())+
        btn('两人同时加入',set({win:s.first},2,s.first+'加入成功'),'primary',!s.first)):
        panel('最后一席',row('第 50 位',s.win)+row('有效记录','1 条')+
          actions(btn(s.win+'再点两次',set({},2,'已是团员，直接进入，仍为 50 人')),
            btn((s.win==='夏青'?'小闻':'夏青')+'重试',set({},3,'人数已满，没有新增记录'),'soft'))));
  });

  point('TEAM-08','领队管理团队','核对团队身份|选择移出、重置或删除|复核影响范围|确认最新团队别名','管理入口|等待二次确认|变更已经生效|别名变更需重开','输入期间团队改名会关闭删除确认，必须按新别名重新打开。',(s,{btn,panel,row,field,get,note,go})=>{
    const set=change(s,go), name=s.newName||main;
    if(s.deleted) return note('团队已删除。主、子行程与观察入口已关闭，个人证件仍在账号中。')+btn('打开旧邀请',set({},3,'团队已删除'));
    if(s.member) return panel(name,row('我的身份','团员 · 小闻')+btn('切回周澄',set({member:false},0,'已回到领队视角')));
    const back=btn('取消',set({op:''},0,'未作更改'),'plain');
    if(s.op==='delete') return panel('删除「'+name+'」',note('将关闭全部行程、邀请和观察，所有人立即失去访问权。')+
      field('输入当前别名','confirm','')+btn('永久删除',()=>get('confirm')===name?set({deleted:true},2,'团队已删除')():go(3,'别名不一致，请重新输入'),'danger')+
      (!s.newName?btn('另一台设备改名',set({op:'',newName:'墨尔本夏日'},3,'别名已变更，请重新打开确认'),'soft'):'')+back);
    if(s.op==='remove') return panel('移出夏青？',note('她发起的子行程会被删除，参与者将收到通知，她授予的观察也会结束。')+
      btn('确认移出',set({out:true,op:''},2,'已移出夏青'),'danger')+back);
    if(s.op==='reset') return panel('旧卡片将无法加人',note('已经加入的朋友不受影响。')+btn('确认重置',set({fresh:true,op:''},2,'新 CODE 已启用'))+back);
    return hero(name,'周澄 · 主行程领队')+row('邀请 CODE',s.fresh?'K7WA93':code)+
      (s.fresh?btn('检查旧码',set({},3,'邀请已失效'),'plain'):btn('重置邀请',set({op:'reset'},1,'请核对邀请影响'),'soft'))+
      panel('团队成员',row('小闻','团员')+(s.out?'':btn('移出夏青',set({op:'remove'},1,'请核对关联安排'),'soft')))+
      actions(btn('删除团队',set({op:'delete'},1,'需要输入别名'),'danger'),btn('切到小闻',set({member:true},1,'团员没有管理入口'),'plain'));
  });

  point('TEAM-09','退出后还剩什么','夏青查看关联安排|核对即将结束的访问|确认退出|检查小闻的通知','仍是团队成员|等待确认退出|退出与撤权完成|通知暂未送达','通知失败不会恢复访问，补发多次只在小闻的收件箱出现一次。',(s,{btn,row,panel,note,go})=>{
    const set=change(s,go);
    if(s.left) return panel('夏青 · 我的行程',row('仍可进入','独立受邀 · 老街早餐')+row('账号证件','保留')+note('主行程、自己发起的子行程和授权观察已关闭。'))+
      panel('小闻 · 收件箱',s.fail?note('暂时没有通知'):row('1 条','行程已不可用')+
        note('不附带已失效的内容。'))+actions(btn(s.fail?'补发通知':'再次投递',set({fail:false},2,'收件箱只有一条通知')),
        btn('打开失效入口',set({},3,'行程已不可用'),'plain'));
    return hero(main,'夏青 · 团员')+panel('退出影响',row(side,'由我发起 · 删除')+row('亲友观察','立即撤销')+row('老街早餐','独立受邀 · 保留'))+
      (s.review?actions(btn('确认退出并通知',set({left:true},2,'已通知受影响的朋友')),
        btn('退出时通知失败',set({left:true,fail:true},3,'退出已生效，通知待补发'),'soft')):
        actions(btn('退出团队',set({review:true},1,'子行程将一并删除，请确认')),btn('换周澄尝试退出',set({},3,'主领队不能退出或转让，只能删除团队'),'plain')));
  });

  point('TEAM-10','只管理自己的同行人','夏青打开参与者页|查看本次邀请|调整同行人|核对主团队是否保留','子行程管理中|操作待复核|仅子行程变化|团队管理被拒','删除这次看企鹅的安排不会移出主团队成员，也不影响主行程观察。',(s,{btn,panel,row,note,go})=>{
    const set=change(s,go);
    if(s.gone) return panel(main,row('夏青','仍是团员')+row('主行程观察','仍有效')+btn('检查旧子行程卡片',set({},3,'该子行程已删除')));
    return hero(side,'夏青 · 本次领队')+
      (s.op?panel(s.op==='del'?'删除这次安排？':'移出小闻？',note('仅影响本次同行和对应观察内容，不更改主团队。')+
        btn('确认操作',set({gone:s.op==='del',out:true,op:''},2,'已更新本次参与范围'),'danger')+btn('保留原状',set({op:''},0,'已取消'),'plain')):
        panel('本次参与者',row('夏青','领队')+(s.out?note('暂时只有我'):row('小闻','团员')+btn('移出小闻',set({op:'out'},1,'复核移出范围'),'soft'))+
          (s.invite?row('本次邀请',sub):btn('邀请朋友',set({invite:true},1,'只邀请到本次安排'))))+
        actions(btn('删除子行程',set({op:'del'},1,'复核删除范围'),'danger'),btn('尝试管理主团队',set({},3,'只有周澄能管理主团队'),'plain')));
  });

  point('TEAM-11','让亲友看看我的旅程','夏青指定小闻|确认只读范围|小闻核验后查看|解除或撤销观察','未授权|等待指定亲友打开|只读观察生效|错人或旧链接被拒','转发给他人无效；撤销后旧会话不再显示安排，重新授权也不会复活旧链接。',(s,{btn,panel,row,note,go})=>{
    const set=change(s,go);
    const close=by=>set({closed:true,open:false,invite:false},2,by+'已结束观察，旧页面已清空');
    const stale=btn('重开旧观察链接',set({},3,'这份观察授权已失效'),'plain');
    if(!s.invite) return panel('夏青 → 小闻',row('指定亲友','小闻 · 已识别')+row('范围','本人参与的时间线和地图')+
      note('不分享实时位置、证件或指南。亲友不能编辑，也不会成为团员。')+
      btn(s.closed?'重新授权':'确认授权并邀请',set({invite:true,trim:false,map:false},1,'无需领队审批，只有小闻可打开'))+(s.closed?stale:''));
    if(!s.open) return panel('夏青发来观察邀请',note('仅限指定账号，无法转授。')+
      actions(btn('小闻打开',set({open:true},2,'身份一致 · 仅供查看')),btn('转发后由周澄打开',set({},3,'不是指定亲友，无法查看'),'plain'))+
      (s.closed?stale:'')+btn('夏青撤销',close('夏青'),'plain'));
    return hero('夏青的旅程','小闻 · 只读观察')+btn(s.map?'看时间线':'看地图',set({map:!s.map},2,'只显示夏青参加的安排'),'soft')+
      panel('12 月 20 日',row(s.map?'① 联邦广场':'12:00','团队午餐')+(s.trim?'':row(s.map?'② 海边码头':'17:30',side)))+
      (!s.trim?btn('模拟子行程删除',set({trim:true},2,'仅保留仍可见的主行程'),'plain'):'')+
      actions(btn('小闻解除',close('小闻'),'soft'),btn('夏青撤销',close('夏青'),'soft'),btn('周澄移除观察',close('周澄'),'plain'));
  });

  point('TEAM-12','按出发时间找行程','浏览旅行首页|切换当地日期|打开刚加入的安排|检查失权后的首页','按当地日期分组|日期已切换|进入仍有权的行程|入口移除或空首页','只有子行程身份时不展示主行程；已结束但仍有权限的旅行可以打开。',(s,{btn,pick,panel,note,go,esc})=>{
    const set=change(s,go), day=s.day||'12-14';
    if(s.open) return hero(esc(s.open),'我的行程 · 仍可查看')+btn('返回首页',set({open:''},0,'已返回行程列表'));
    if(s.empty) return panel('还没有可进入的旅行',actions(btn('创建团队',set({entry:'请填写旅行别名'},1,'已选择新建')),
      btn('输入 CODE',set({entry:'请准备朋友发来的 6 位码'},1,'已选择加入'),'soft'))+note(s.entry||'从这里开启第一趟旅行'));
    const groups=['进行中','即将出发','日期待定','已结束'];
    const trips=[['城市漫步','12-12','12-16'],[side,'12-20','12-20'],['山间小住','',''],['塔州周末','12-02','12-06']];
    const group=([,a,b])=>b&&day>b?3:a&&day<a?1:a&&b?0:2;
    return note('墨尔本当地日期')+pick('day',['12-14','12-20','12-25'],day,v=>set({day:v},1,'已按当地日期重新分组')())+
      groups.map((title,i)=>{
        const items=trips.filter(t=>group(t)===i&&!(s.lost&&t[0]===side));
        return items.length?panel(title,items.map(([name,a,b])=>btn((name===side?'刚加入 · 子行程 · ':'')+name+(a?' '+a+' 至 '+b:''),set({open:name},2,'已打开'+name),name===side?'primary':'soft')).join('')):'';
      }).join('')+
      (!s.lost?btn('模拟子行程失权',set({lost:true},3,'行程已不可用'),'plain'):note('行程已不可用'))+
      btn('查看空首页',set({empty:true},3,'当前没有可进入的行程'),'plain');
  });

  point('TRIP-07','发起自己的子行程','从主行程进入|填邀请展示名|确认团员资格|领取独立邀请','夏青已加入主行程|填写新安排|自动成为子领队|创建前资格失效','创建前退出团队会拒绝提交，不留下子行程或邀请码。',(s,{btn,field,get,esc,panel,row,go,note})=>{
    const set=change(s,go);
    if(s.lost) return note('已退出团队，未创建任何安排。')+btn('模拟重新加入',set({lost:false},1,'可以继续填写'));
    if(s.done) return hero(esc(s.name),'个人安排 · 夏青带队')+row('独立 CODE',sub)+note('没有带入主行程的材料、证件或其他人。')+
      btn('准备分享',set({share:true},2,'子行程邀请已生成'))+(s.share?panel(esc(s.name),row('邀请路径','/join?code='+sub)):'');
    if(!s.edit) return hero(main,'夏青 · 主行程团员')+btn('发起子行程',set({edit:true},1,'先给这次安排取个名字'));
    return field('邀请展示名','side',s.name??side)+note('这个名字会出现在给朋友的邀请里。')+
      btn('先自己去',()=>{s.name=get('side').trim();if(!s.name)return go(3,'请填写邀请展示名');set({done:true},2,'已为你创建独立安排')();})+
      btn('提交前退出主团队',()=>set({lost:true,name:get('side')},3,'需要有效的主行程团员身份')(),'plain');
  });

  point('TRIP-08','邀请团队外的朋友','夏青选同行对象|发送子行程邀请|对方确认加入|查看对方首页','独立邀请待发|对方查看预览|仅新增子行程资格|主行程访问受限','团队外的小闻只能看这次安排，原有团员则保留自己的主行程入口。',(s,ui)=>{
    const {btn,panel,row,pick,go}=ui,set=change(s,go), external=s.to!=='阿禾';
    if(s.joined) return panel((s.to||'小闻')+'的首页',row('刚加入',side)+(external?
      btn('尝试打开主行程',set({},3,'行程不存在或不可用'),'plain'):row('原有行程',main)))+
      btn('换一位受邀人',set({joined:false,sent:false,to:external?'阿禾':'小闻'},0,'切换邀请对象'),'soft');
    if(s.sent) return preview(ui,side,'夏青',0)+btn('接受这次邀请',set({joined:true},2,'已加入子行程'));
    return hero(side,'邀请 CODE · '+sub)+pick('to',['小闻','阿禾'],s.to||'小闻',v=>set({to:v},1,'已选择'+v)())+
      row('对方身份',external?'团队外的朋友':'已有主行程团员资格')+btn('发送子行程卡片',set({sent:true},1,'已切换到对方预览'));
  });

  point('TRIP-09','决定子行程改动','小闻提出新时间|核对待决定项目|切换到夏青|接受或退回建议','原定傍晚六点|改动待决定|已按领队选择处理|主领队代批无效','周澄不能代批；退回后仍按原时间集合。',(s,{btn,panel,row,field,get,esc,go,note})=>{
    const set=change(s,go);
    if(s.denied) return note('周澄 · 没有这次行程的决定权。')+btn('交还夏青处理',set({denied:false,leader:true},1,'待决定状态未变'));
    return hero(side,'集合 · '+(s.accept?esc(s.time):'18:00'))+
      (s.done?note(s.accept?'夏青已通过，小闻的时间线已更新。':'夏青已退回，仍按原计划集合。'):
        !s.time?field('小闻建议改到','time','18:30','time')+btn('提交时间建议',()=>{
          const time=get('time'); if(!time||time==='18:00')return go(3,'请选择不同的集合时间');
          set({time},1,'提交成功，原安排仍有效')();
        }):panel('待决定 · 小闻提出',row('集合时间','18:00 → '+esc(s.time))+
          (s.leader?actions(btn('通过',set({done:true,accept:true},2,'已采用新时间')),btn('退回',set({done:true},2,'保留原时间'),'soft')):
            actions(btn('夏青查看建议',set({leader:true},1,'已切换到本次领队')),btn('周澄尝试代批',set({denied:true},3,'未通过'),'plain')))));
  });

  point('TRIP-10','同级安排，不再套一层','打开已有子行程|尝试再建一层|回到有权的主行程|平行创建新安排','当前已在子行程|返回主行程|新增同级子行程|嵌套或资格不足','只有子行程身份的小闻不能用这份邀请创建下一级，也不能回到主行程。',(s,{btn,panel,row,pick,note,go})=>{
    const set=change(s,go);
    if(s.parent) return panel(main,row('子行程 ①',side)+(s.extra?row('子行程 ②','花市早茶'):
      btn('另建「花市早茶」',set({extra:true},2,'两次安排都直属主行程'))));
    return pick('who',['夏青','小闻'],s.who||'夏青',v=>set({who:v},1,'当前身份已更新')())+
      hero(side,s.who==='小闻'?'小闻 · 仅参加本次':'夏青 · 子行程领队')+note('这里可以安排项目，不能再往下分行程。')+
      btn('测试嵌套创建请求',set({},3,'子行程下不能再建子行程'),'plain')+
      (s.who==='小闻'?btn('尝试从旧入口发起',set({},3,'需要主行程团员资格'),'soft'):btn('回到主行程另建',set({parent:true},1,'请选择新的同级安排')));
  });

  point('TRIP-11','跨时区核对重叠','选择布里斯班当地时间|换算墨尔本时间|比较本人和领队视图|检查主行程导出','主项 16 至 18 点|实际区间已比对|按参与范围覆盖|时间不全不推断','布里斯班 17 点对应墨尔本 18 点，首尾相接不覆盖；多次重叠也只提示一次。',(s,{btn,pick,panel,row,note,go})=>{
    const set=change(s,go), mode=s.mode||'15:00', overlap=['15:00','多段重叠'].includes(mode);
    const original=row('16:00–18:00','团队看展');
    if(s.public) return panel(s.export?'主行程导出 · 12 月 20 日':'周澄 · 12 月 20 日',original+
      (overlap?note('夏青这段另有安排'):'')+row('地图','维州美术馆'))+
      btn('预览主行程导出',set({export:true},2,'只包含主行程地点'),'soft')+btn('回到夏青视角',set({public:false,export:false},1,'已切换到本人'));
    return note('12 月 20 日 · 布里斯班时间（比墨尔本慢 1 小时）')+
      pick('mode',['15:00','17:00','多段重叠','时间待定','已退出'],mode,v=>set({mode:v},v==='时间待定'?3:1,v==='时间待定'?'缺少时间，暂不覆盖':'已按实际时间比对')())+
      panel('夏青 · 墨尔本当地时间',(overlap?'':original)+(mode==='已退出'?'':row(mode==='时间待定'?'待定':overlap?'16:00–17:00':'18:00–19:00',side))+
        (mode==='多段重叠'?row('17:00–17:30','海边散步'):'')+note(overlap?'已在我的时间线上替换看展，原项目仍保留。':'看展安排不变。'))+
      btn('查看周澄的主行程',set({public:true},2,'已按周澄的权限显示'));
  });

  point('TRIP-12','调整旅行日期','周澄编辑日期与别名|保存新版行程|更新缺口和指南|核对邀请与成员','旧版已保存|新日期已保存待计算|准备事项已更新|版本冲突或计算失败','重算失败保留新版日期，不展示旧指南；重试只计算已保存版本。',(s,ui)=>{
    const {btn,get,esc,panel,row,note,go}=ui,set=change(s,go);
    const previous={name:main,start:'2026-12-18',end:'2026-12-24'};
    const saved=s.saved||previous;
    const summary=hero(esc(saved.name),`${esc(saved.start||'出发待定')} 至 ${esc(saved.end||'返程待定')}`)+row('原邀请与名单',code+' · 8 位团员');
    if(s.saved) return summary+panel('行前准备 · 新版',s.done?row('日程缺口',saved.start?'已检查出发日接驳':'待补出发日')+
      row('入境指南',saved.start?'已更新到期时间':'待确定日期'):note(s.fail?'计算失败，旧版已隐藏。':'已保存，等待更新缺口和指南。')+
      btn(s.fail?'重新计算':'更新缺口和指南',set({done:true},2,'已按新日期更新'))+
      btn('模拟计算中断',set({fail:true},3,'已保存的日期不会回滚'),'plain'));
    return summary+form(ui,s.draft||previous,s.error)+btn('保存修改',()=>{
      s.draft=read(get);s.error=validate(s.draft);
      if(s.error)return go(3,s.error);
      set({saved:s.draft},1,'已保存新版本')();
    })+btn('模拟另一台设备先保存',()=>set({draft:read(get)},3,'版本已更新，保留输入，请核对后再保存')(),'plain');
  });

  point('SRV-01','加入前能看到什么','打开持码预览|查看可公开资料|尝试访问非公开内容|确认加入后打开日程','仅收到邀请|五项预览可见|正式团员可看日程|未加入不返回详情','持码访问材料或名单不会得到内容，失效后连旧别名也不再展示。',(s,ui)=>{
    const {btn,panel,row,go,note}=ui,set=change(s,go);
    if(s.expired) return note('邀请已失效，请联系邀请人。')+btn('刷新旧预览',set({},3,'邀请已失效'));
    if(s.in) return hero(main,'你已成为团员')+panel('12 月 18 日',row('09:30','机场集合')+row('11:30','市中心午餐'));
    if(!s.open) return panel('微信好友发来邀请',row('CODE',code)+btn('仅查看预览',set({open:true},1,'尚未加入')));
    return preview(ui)+btn('加入并查看日程',set({in:true},2,'已按团员身份打开'))+
      actions(...['日程','材料','名单','证件'].map(label=>btn('尝试读取'+label,set({},3,'仅凭邀请无法查看'+label),'plain')))+
      btn('模拟领队重置后刷新',set({expired:true},3,'邀请已失效'),'soft');
  });

  point('SRV-06','查询过于频繁','选择手输或链接|连续查询邀请|查看何时能再试|到时重新查找','本分钟尚未查询|账号累计查询中|已知码中断连错|等待限流或锁定结束','第 21 次查询要等到下一分钟，连续 10 次查无锁 10 分钟，切换入口或刷新不能解锁。',(s,{btn,pick,panel,row,note,go})=>{
    const set=change(s,go), used=s.used||0, miss=s.miss||0;
    const query=(type,n=1)=>()=>{
      for(let i=0;i<n;i++){
        if(s.used>=20)return set({wait:1},3,'请在 1 分钟后重试')();
        s.used=(s.used||0)+1;
        s.miss=type==='miss'?(s.miss||0)+1:0;
        if(s.miss>=10)return set({wait:10},3,'请在 10 分钟后重试')();
      }
      go(type==='miss'?1:2,type==='miss'?'没有这个 CODE':type==='old'?'邀请已失效，连续未命中已清零':'已找到邀请，连续未命中已清零');
    };
    const entry=pick('entry',['手动输入','微信链接'],s.entry||'手动输入',v=>set({entry:v},s.wait?3:1,s.wait?`${s.wait} 分钟后再试`:'同一账号共享查询次数')());
    if(s.wait) return entry+hero('稍后再试',s.wait+' 分钟后可重新查询')+
      btn('刷新页面',set({},3,`请在 ${s.wait} 分钟后重试`),'plain')+
      btn('模拟等待结束',set({used:0,miss:s.wait===10?0:miss,wait:0},2,'现在可以查询了'));
    return entry+panel('小闻 · 本分钟',row('已查询',`${used} / 20 次`)+row('连续查无',`${miss} / 10 次`)+note('已失效的邀请也算找到过。'))+
      actions(btn('查询有效码',query('ok')),btn('查询失效码',query('old'),'soft'),btn('查询未知码',query('miss'),'soft'))+
      actions(btn('连续查无 10 次',query('miss',10),'plain'),btn('连续查有效码 21 次',query('ok',21),'plain'));
  });
})();
