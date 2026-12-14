(() => {
  const hero = (k, title, sub) => `<div class="hero"><p>${k}</p><h2>${title}</h2><p>${sub}</p></div>`;
  const actions = (...items) => `<div class="actions">${items.join('')}</div>`;
  const change = (s, {go}) => (patch, index, msg) => {
    Object.assign(s, patch);
    go(index, msg);
  };
  const gallery = '180 St Kilda Rd, Melbourne';
  const missing = '还没有已核对的资料';

  point('D-17', '谁能替我开启共享', '查看主行程|选自己的共享范围|确认前台使用|切到子行程核对',
    '本人默认关闭|等待本人同意|仅本次行程生效|领队无权代开',
    '切到领队视角尝试代开，周澄原有选择不变，子行程也不会沿用主行程设置。', (s, ui) => {
      const {panel, row, pick, btn, note} = ui;
      const set = change(s, ui);
      const trip = s.trip || '墨尔本假期';
      const scope = s[trip] || '关闭';
      return pick('trip', ['墨尔本假期', '海岸一日游'], trip, v => set({trip:v, draft:null}, 0, '每段行程单独设置')) +
        hero(trip === '墨尔本假期' ? '主行程 · 周澄本人' : '子行程 · 周澄本人', scope, '只更新上次主动打开时的一处位置') +
        panel('我的选择', pick('draft', ['关闭', '指定夏青', '全部团员'], s.draft || scope, v =>
          v === '关闭' ? set({[trip]:v, draft:null}, 2, '该行程已停止共享') : set({draft:v}, 1, '请本人决定是否共享')) +
          (s.draft ? note(`仅供${s.draft === '指定夏青' ? '夏青' : '本行程当前团员，不含亲友'}查看，方便会合。只留最后一份，可随时关闭。`) +
            btn('单独同意并允许前台位置（模拟）', () => set({[trip]:s.draft, draft:null}, 2, '微信和系统许可有效，等下次主动打开')) +
            btn('暂不同意', () => set({draft:null}, 0, '保留原选择'), 'plain') : '')) +
        panel('领队能做什么？', row('位置设置', '只能改自己的') +
          btn('模拟领队替周澄开启', () => set({draft:null}, 3, '只有周澄能更改自己的共享范围'), 'soft'));
    });

  point('WAY-01', '当地生活手册', '选行程城市|对照两地时间|翻看生活提示|查阅来源和辖区',
    '目的地待选|当地时间已换算|目录版本可查|城市资料缺项',
    '切换到吉朗，保留标为全国适用的条目，未收录的领事资料不借用其他城市号码。', (s, ui) => {
      const {panel, row, pick, note, btn, tag} = ui;
      const set = change(s, ui);
      const city = s.city || '墨尔本';
      return (city === '城市待定' ? hero('墨尔本假期', '城市待定', '确认时区后显示当地时间') :
        hero(`墨尔本假期 · 12 月 14 日 · ${city}`, '11:30　当地时间', '北京 08:30 · 夏令时快 3 小时')) +
        pick('city', ['墨尔本', '吉朗', '城市待定'], city, v => set({city:v, source:false}, v === '墨尔本' ? 1 : 3, v === '墨尔本' ? '按当地日期换算' : missing)) +
        (city === '城市待定' ? panel('时差 · —', note(missing)) :
          panel('出门前看一眼', tag('澳大利亚 · 全国适用') + row('货币', '澳元 AUD') + row('电压与插头', '230 V · I 型') +
            row('日常语言', '英语') + row('小费', '随意，不强制')) +
          panel('当地求助', row('紧急电话 · 全国适用', '000') +
            (city === '墨尔本' ? row('中国驻墨尔本总领馆', '维州、塔州') : note(missing))) +
          (s.source ? panel('资料出处 · 示例版 06', note('澳大利亚旅游局、Triple Zero、中国驻墨尔本总领馆 · 示例核对日 2026-12-10。时区 Australia/Melbourne。')) :
            btn('查看资料来源', () => set({source:true}, 2, '已展开本版依据'))));
    });

  point('WAY-02', '从地点去打车', '打开目的地|核对交给服务的地址|选择打车服务|返回查看地点',
    '地点已选|等待跳转确认|已返回行程|改用文字地址',
    '国内跳转已对接的打车小程序；海外没有对应小程序时复制英文或当地语地址。', (s, ui) => {
      const {panel, btn, pick, note, row} = ui;
      const set = change(s, ui);
      const place = s.place || '维州美术馆';
      const address = {'维州美术馆':gallery, '南岸入口':'Southbank Promenade, Melbourne'}[place];
      const back = msg => set({step:'fallback'}, 3, msg);
      return pick('place', ['维州美术馆', '南岸入口', '临时集合点'], place, v => set({place:v, step:''}, 0, '已更换目的地')) +
        hero('墨尔本假期 · 下一站', place, address || '地址还没有') +
        panel('去这里', row('地点信息', place === '维州美术馆' ? '支持 WGS84' : '暂无位置') +
          note('只传目的地，不传订单、联系人或共享位置。叫车与付款在对方应用完成。') +
          (s.step === 'confirm' ? actions(
            btn('打开打车服务（模拟）', () => set({step:'away'}, 1, '仅交接目的地名和有效坐标')),
            btn('设备不支持', () => back('服务不可用，可出示下方地址'), 'soft'),
            btn('取消跳转', () => back('已取消，地点仍在'), 'plain')) :
            s.step === 'away' ? btn('返回墨尔本假期', () => set({step:'back'}, 2, '请到打车服务查看是否叫到车')) :
              btn('打车', () => place === '维州美术馆' ? set({step:'confirm'}, 1, '确认要打开的服务') : back(address ? '无可用坐标，请复制地址' : '请先补充地点地址')))) +
        (address && s.step !== 'away' ? panel('给司机看', `<p>${address}</p>` + (s.step === 'copy' ?
          note('允许微信使用剪贴板复制此地址？') + actions(btn('允许复制（模拟）', () => set({step:'copied'}, 2, '仅复制了文字地址')), btn('不允许', () => back('未复制，可继续出示'), 'plain')) :
          btn('复制地址', () => set({step:'copy'}, 1, '等待微信隐私授权'), 'soft'))) : '');
    });

  point('WAY-03', '给路人看这张卡', '选今天的地点|挑一句问法|放大英文卡|收起继续赶路',
    '选定目的地|短句已对照|出示模式|地点缺少译名',
    '换到河畔集合处时只展示行程原名与地址，明确英文地名还没有对照。', (s, ui) => {
      const {btn, panel, note, pick, tag} = ui;
      const set = change(s, ui);
      const place = s.place || '维州美术馆';
      const phrase = s.phrase || '怎么走';
      const known = place === '维州美术馆';
      const card = hero('English · 当地语言', phrase === '怎么走' ? 'How do I get here?' : 'Can I walk there?',
        known ? 'NGV International' : '河畔集合处') +
        panel(known ? gallery : 'Southbank Promenade, Melbourne', tag(place) +
          `<p>${phrase === '怎么走' ? '请问这里怎么走？' : '请问可以走过去吗？'}</p>` +
          (known ? '' : note('英文地名还没有对照，保留原名。')));
      if (s.large) return card + btn('收起问路卡', () => set({large:false}, 0, '已回到地点选择'), 'soft');
      return pick('place', ['维州美术馆', '河畔集合处'], place, v => set({place:v}, v === '河畔集合处' ? 3 : 1, '已带入地点和原地址')) +
        pick('phrase', ['怎么走', '能步行吗'], phrase, v => set({phrase:v}, 1, '已切换核对过的短句')) +
        card + btn('只显示问路卡', () => set({large:true}, 2, '可直接出示给路人'));
    });

  point('WAY-04', '随身确认夹', '打开本次行程|按日期找预订|核对可读版本|打开确认内容',
    '确认单索引|已选预订|可读版本已打开|原件不可共享',
    '选择无法分离证件字段的租车附件，仍可查看取车安排，但无法打开原件。', (s, ui) => {
      const {panel, btn, note, row, tag} = ui;
      const set = change(s, ui);
      const tickets = [
        ['12.14 · 住宿', '南岸花园酒店', '15:00 入住', '普通原件', '花园双床房 · 2 晚'],
        ['12.15 · 航班', '墨尔本 → 悉尼', '08:45 起飞', '遮除版', 'T3 航站楼 · 经济舱'],
        ['12.16 · 租车', '市区门店', '10:00 取车', '不可共享']
      ];
      const t = tickets[s.id];
      return hero('墨尔本假期 · 夏青', '3 项已订安排', '只收录已有确认，不提供下单') +
        (!t ? tickets.map(([date, title, time], i) => panel(date, row(title, time) +
          btn('查看确认单', () => set({id:i, open:false}, 1, '已选择' + title), 'soft'))).join('') :
          panel(t[1], tag(t[0]) + row('当地时间', t[2]) + row('可用版本', t[3]) +
            (s.open ? (t[4] ? `<h3>${t[4]}</h3>` + note(s.id === 1 ? '证件字段已整段移除。' : '来自周澄转发的预订邮件。') :
              note('附件无法可靠遮除证件信息，请向预订人索取单独确认。')) :
              btn('核验并打开', () => set({open:true}, t[4] ? 2 : 3, t[4] ? '已打开' + t[3] : '仅显示行程安排'))) +
          btn('返回全部确认', () => set({id:null}, 0, '已收起附件'), 'plain')));
    });

  point('WAY-05', '今天带伞吗', '看当地日期|选择停留城市|刷新该城预报|对照出门提醒',
    '同日两城|正在查预报|当日预报有效|旧预报已隐藏',
    '查墨尔本时切换到吉朗，即使上一城稍后返回，也只保留吉朗的预报。', (s, ui) => {
      const {panel, btn, pick, note, row} = ui;
      const set = change(s, ui);
      const city = s.city || '墨尔本';
      const mel = city === '墨尔本';
      const ready = s.status === 'ready';
      return panel('12 月 14 日 · 当地周一', row('09:00 墨尔本', '16:00 吉朗') +
        pick('city', ['墨尔本', '吉朗', '停留未定'], city, v => set({city:v, status:'loading', old:s.status === 'loading' && city !== v ? city : null}, v === '停留未定' ? 3 : 1, '按行程选城，不使用定位'))) +
        (city === '停留未定' ? note('请从今天的行程选择停留城市。') :
          hero(city, ready ? (mel ? '22°C · 短时阵雨' : '19°C · 多云') : s.status === 'expired' ? '预报已过期' : s.status ? '查询中…' : '今天的天气',
            ready ? (mel ? '午后逛美术馆，带把小伞。' : '海边风大，备一件外套。') : '不会用昨天的天气代替') +
          (ready ? note('澳大利亚气象局 · 模拟预报 · 12 月 14 日 07:30 发布') : '') +
          (s.status === 'loading' ? btn('查看返回的预报', () => set({status:'ready'}, 2, city + '今日预报已更新')) :
            btn('刷新预报', () => set({status:'loading'}, 1, '正在查询' + city))) +
          (s.old ? btn('收到' + s.old + '迟到的预报', () => set({old:null}, 3, '忽略旧请求，仍显示' + city), 'plain') : '') +
          btn('只有昨日预报', () => set({status:'expired'}, 3, '没有有效的当日资料'), 'soft')) +
        note('这是对照和提醒，不是法律或医疗意见，也不代为提交。');
    });

  point('WAY-06', '菜单逐行翻译', '选一张菜单|核对原图|提交中文翻译|逐行看原文',
    '待识别|翻译中|已出结果或部分结果|识别或翻译失败',
    '翻译超时可继续查询同一任务，换图后迟到的旧译文不会盖住新菜单。', (s, ui) => {
      const {panel, pick, note, tag, btn, row} = ui;
      const set = change(s, ui);
      const photo = s.photo || '午餐 JPG';
      const blurry = photo === '模糊 PNG';
      const invalid = {'大图 JPG':'12 MB，超出 10 MB 上限', '空白 PNG':'没有识别到文字，请对准菜单重拍'}[photo];
      const lines = blurry ? [['Flat white', '澳白咖啡'], ['…', '未识别']] : [['Pumpkin soup', '南瓜汤'], ['Grilled trout', '烤鳟鱼']];
      const working = s.phase === 'busy';
      const done = s.phase === 'done';
      return panel('周澄的相册 · 每次一张', pick('photo', ['午餐 JPG', '模糊 PNG', '大图 JPG', '空白 PNG'], photo,
        v => set({photo:v, phase:'', old:working || s.phase === 'timeout'}, 0, '已切换图片')) +
        note('仅本人可见，原图和结果仅为翻译短期保留，不进订单。')) +
        hero(photo, invalid ? (s.phase === 'error' ? invalid : '待识别') : lines.map(l => l[0]).join(' / '),
          invalid ? 'JPG 或 PNG · 最多 10 MB' : blurry ? '10 MB · 右下角有反光' : '1 MB · 午市菜单') +
        (done ? panel(blurry ? '部分结果' : '已出结果', tag('AI 翻译') + lines.map(l => row(...l)).join('') +
          note('配料和过敏原请向店员确认，翻译不会下单。')) :
          working ? panel('翻译中', btn('查看翻译结果', () => set({phase:'done'}, 2, blurry ? '有一行看不清' : '两行均已翻译')) +
            actions(btn('服务超时', () => set({phase:'timeout'}, 3, '翻译超时，保留本次任务'), 'soft'),
              btn('网络不稳', () => set({phase:'weak'}, 3, '网络较弱，联网后再查'), 'soft'))) :
            btn(s.phase && !invalid ? '继续查询原任务' : '开始识别', () => set({phase:invalid ? 'error' : 'busy'}, invalid ? 3 : 1, invalid || '正在翻译这张菜单'))) +
        (s.old ? btn('上一张译文已返回', () => set({old:false}, 3, '旧图结果已忽略'), 'plain') : '');
    });

  point('WAY-07', '突发状况与联系人', '查当地求助渠道|确认是否拨号|维护账号联系人|核对领队可见内容',
    '公共号码可查|等待本人确认|联系人已同步|拨号受限或身份失效',
    '切换到原领队后联系人详情立即收起，仍可查看适用当地的公共求助信息。', (s, ui) => {
      const {panel, pick, btn, note, row, field, get, esc} = ui;
      const set = change(s, ui);
      const role = s.role || '周澄本人';
      const self = role === '周澄本人';
      const allowed = self || role === '当前领队';
      const c = self && s.pending ? s.pending : s.contact;
      const save = offline => {
        const data = ['name', 'tel', 'relation'].map(key => get(key).trim());
        if (data.some(v => !v)) return ui.go(3, '请填全三项演示资料');
        set(offline ? {pending:data, edit:false} : {contact:data, pending:null, edit:false}, offline ? 3 : 2, offline ? '仅本机待同步，领队看不到更改' : '已更新账号联系人');
      };
      return panel('澳大利亚 · 公共求助', row('报警、消防、急救', '000') + note('Triple Zero · 全国适用 · 演示，不会拨出') +
        (s.dial ? actions(btn('确认拨号（模拟）', () => set({dial:false}, 2, '模拟交给拨号器，未实际呼叫')),
          btn('无法拨号', () => set({dial:false}, 3, '请在手机上手动输入上方号码'), 'soft'),
          btn('取消', () => set({dial:false}, 0, '未拨出'), 'plain')) :
          btn('拨打 000', () => set({dial:true}, 1, '是否打开拨号器？'))) +
        row('中国驻墨尔本总领馆', '维州、塔州') + note('领保电话：还没有已核对的资料，请向总领馆官方渠道查证。')) +
        pick('role', ['周澄本人', '当前领队', '原领队', '亲友'], role, v => set({role:v, edit:false, dial:false}, ['原领队','亲友'].includes(v) ? 3 : 0, '已重新核验身份')) +
        panel('账号紧急联系人', !allowed ? note('当前身份无权查看。') : s.edit ?
          note('只填写虚构示例，不会拨出或发送消息。') + field('姓名', 'name', esc(c?.[0] || '小闻')) +
          field('电话', 'tel', esc(c?.[1] || '000-示例'), 'tel') + field('关系', 'relation', esc(c?.[2] || '朋友')) +
          actions(btn('保存', () => save(false)), btn('离线保存', () => save(true), 'soft')) :
          (c ? row(esc(c[0]), esc(c[2])) + row('电话', esc(c[1])) : note('暂未添加联系人')) +
          (self ? (s.pending ? btn('待同步 · 恢复联网', () => set({contact:s.pending, pending:null}, 2, '当前领队可查看最新资料')) : '') +
            actions(btn(c ? '修改资料' : '添加联系人', () => set({edit:true}, 1, '不会自动加入报平安名单'), 'soft'),
              c ? btn('删除', () => set({pending:null, contact:null}, 2, '已从账号删除'), 'danger') : '') : note('仅可查看，不可代改。')));
    });

  point('WAY-08', '我到了，报个平安', '勾选收件人|确认实际名单|主动提交平安消息|查看每人通知结果',
    '尚未选人|核对本次名单|站内可看|名单变动或回执未知',
    '确认前撤销小闻的观察资格需重新核对；提交后重复点击不会多发微信通知。', (s, ui) => {
      const {panel, btn, row, note, tag} = ui;
      const set = change(s, ui);
      const names = s.names || [];
      const people = ['夏青', '小闻'];
      const intro = hero('墨尔本假期 · 周澄', '我已平安抵达', '这条消息不含位置，也不需要开启定位。');
      if (s.sent) {
        const notify = unknown => set({receipt:unknown ? '微信结果未知' : '微信已受理'}, unknown ? 3 : 2, unknown ? '不重复尝试，站内仍可看' : '受理不表示已读');
        return intro + panel('已提交 · 站内 1 条', names.map(n => row(n, s.lost === n ? '已失权，不可读' : n === '小闻' ? '仅 App 内 · 无订阅' : s.receipt || 'App 内可看 · 待通知')).join('') +
          (names.includes('夏青') && !s.receipt && s.lost !== '夏青' ? actions(btn('发送一次订阅提醒', () => notify(false)),
            btn('微信回执超时', () => notify(true), 'soft'), btn('夏青先退出', () => set({lost:'夏青'}, 3, '通知前已退出，跳过夏青'), 'plain')) : '') +
          btn('再次提交', () => ui.go(2, '沿用原记录，不重复通知'), 'plain')) +
          (s.card ? panel('微信卡片 · 你有一条新消息', note('仅本人登录后核对收件资格。') +
            [...people, '其他好友'].map(n => btn(n + '打开', () => {
              const ok = names.includes(n) && s.lost !== n;
              ui.go(ok ? 2 : 3, ok ? '周澄：我已平安抵达' : '不在有效名单中，无法查看');
            }, 'soft')).join('')) : btn('手动发到微信聊天（模拟）', () => set({card:true}, 2, '封面不显示详情')));
      }
      return intro + (s.confirm ? panel('只发给以下人', `<h3>${names.join('、')}</h3>` +
        btn('确认发送', () => set({sent:true}, 2, '选定的人已可在 App 内查看')) +
        (names.includes('小闻') ? btn('小闻解除观察', () => set({confirm:false, revoked:true, names:names.filter(n => n !== '小闻')}, 3, '小闻资格失效，请重新确认名单'), 'soft') : '') +
        btn('返回修改', () => set({confirm:false}, 0, '尚未发送'), 'plain')) :
        panel(`收件人 · 已选 ${names.length} 人`, people.map((n, i) =>
          row(n, i ? '亲友 · ' + (s.revoked ? '已解除观察' : '观察有效') : '团员 · 可提醒一次') +
          btn(names.includes(n) ? '取消选择' : '选择' + n, () => set({names:names.includes(n) ? names.filter(x => x !== n) : [...names, n]}, 1, '请核对收件人'), names.includes(n) ? 'primary' : 'soft', !!(i && s.revoked))).join('') +
          tag('紧急联系人不会自动加入')) + btn('核对名单', () => names.length ? set({confirm:true}, 1, '确认后才会发送') : ui.go(3, '请至少选择一人')));
    });

  point('WAY-09', '我的位置给谁看', '选择共享范围|指定可见的人|单独同意前台位置|下次打开后查看共享',
    '共享关闭|等待同意或采样|最新位置已共享|位置不可用或撤回待同步',
    '离线关闭会先停本机采样，联网确认撤回前不显示已撤回。', (s, ui) => {
      const {panel, btn, pick, row, note} = ui;
      const set = change(s, ui);
      const scope = s.scope || '关闭';
      const target = scope === '全部团员' ? '本行程当前团员，不含亲友' : s.person || '夏青';
      const close = () => set({scope:'关闭', active:null, pending:false, shared:false}, 2, '撤回已确认，旧位置不可读');
      const intro = hero('墨尔本假期 · 周澄本人', s.pending ? '关闭待同步' : s.active || '关闭', s.shared ? '已共享上次打开的位置' : '不在后台定位，不记录路线');
      if (s.pending) return intro + note('本机已停止采样，原查看者可能仍可读取。') + btn('恢复联网，先同步撤回', close);
      return intro + panel('本次行程', pick('scope', ['关闭', '指定人', '全部团员'], scope, v =>
        v === '关闭' ? close() : set({scope:v, editing:true}, 1, '新范围确认后生效')) +
        (scope === '指定人' ? pick('person', ['夏青', '小闻', '夏青和小闻'], target, v => set({person:v, editing:true}, 1, '小闻有有效观察关系')) +
          row('夏青 · 团员', '小闻 · 已授权观察的亲友') : '')) +
        (scope !== '关闭' && s.editing ? panel('单独授权 · 方便会合', note(`仅供${target}查看。微信和系统允许后，下次主动打开只保留最新一份；可在这里关闭。`) +
          btn('同意并允许前台位置（模拟）', () => set({active:target, shared:false, editing:false}, 1, '新成员不能查看之前的位置')) +
          btn('拒绝位置许可', () => set({scope:'关闭', active:null, shared:false}, 3, '位置不可用，仍可浏览和报平安'), 'plain')) : '') +
        (s.active ? actions(btn('模拟主动重开', () => set({shared:true}, 2, '仅更新一份位置')),
          btn('离线关闭', () => set({pending:true, shared:false}, 3, '已暂停，等待同步'), 'danger')) : '');
    });

  point('WAY-10', '上次打开时在哪里', '以亲友身份查看|核对指定授权|等待周澄主动打开|读一次时间和位置',
    '只有观察权限|等待新快照|上次打开可见|位置已清空',
    '定位失败不会给旧位置换上新时间；切后台或断网后要重新核验才能查看。', (s, ui) => {
      const {panel, btn, row, note, tag} = ui;
      const set = change(s, ui);
      const hide = reason => set({visible:false, reason}, 3, reason);
      return panel('小闻 · 亲友视角', row('周澄的时间线', '14:30 参观美术馆') + tag('行程安排不是实际位置')) +
        (s.visible ? hero('上次打开 · 6 分钟前', '联邦广场附近', '12 月 14 日 14:12 · 墨尔本当地时间') :
          panel('周澄的位置', note(s.reason || (s.granted ? '等周澄下次主动打开小程序。' : '观察时间线不包含位置授权。')))) +
        (!s.granted ? btn('模拟周澄指定小闻并同意', () => set({granted:true, reason:''}, 1, '仅看今后共享的位置')) :
          actions(btn('周澄主动打开（模拟）', () => set({available:true, visible:false, reason:'有一份新位置，请核验后查看。'}, 1, '本次前台采样完成')),
            btn('重新核验并查看', () => s.available ? set({visible:true}, 2, '只显示最近一次，不是实时位置') : hide('位置不可用'), 'soft'),
            btn('下次定位失败', () => set({visible:false, available:false, reason:'位置不可用，本次没有新的位置。'}, 3, '不沿用上次地点'), 'plain'))) +
        (s.visible ? actions(btn('切到后台', () => hide('已收起位置，返回后请重新核验。'), 'soft'),
          btn('失去网络', () => hide('无法联网核验，未保留离线位置。'), 'plain')) : '') +
        (s.granted ? btn('周澄撤销指定', () => set({granted:false, available:false, visible:false, reason:'共享已撤销，旧入口不再可用。'}, 3, '仍可观察时间线'), 'danger') : '');
    });

  point('SRV-12', '撤回后还能看到吗', '检查当前授权|模拟一次前台打开|在返回前撤权|用原入口复查',
    '有效快照一份|本次定位返回中|只留最新一份|旧授权已失效',
    '采样途中退出、移除、删团或撤销，晚到的位置会被丢弃，原查看入口无法恢复读取。', (s, ui) => {
      const {panel, note, row, btn, pick} = ui;
      const set = change(s, ui);
      const revoked = !!s.event;
      const initial = {event:null, busy:false, fresh:false, read:false};
      return hero('墨尔本假期 · 周澄 → 夏青', revoked ? '原授权已失效' : '仅保留 1 份', revoked ? '已清理当前共享位置' : '前台使用 · 无后台权限') +
        panel('共享记录', row('可读快照', revoked ? '0 份' : s.fresh ? '14:12 更新' : '13:50 更新') +
          row('本次采样', s.busy ? '等待返回' : '无待处理请求') +
          (s.busy ? btn('收到定位结果', () => revoked ? set({busy:false}, 3, '授权已变更，丢弃迟到的位置') :
            set({busy:false, fresh:true, read:false}, 2, '已覆盖旧快照，只保留一份')) :
            !revoked ? btn(s.fresh ? '重试同一次打开' : '模拟主动打开小程序', () => s.fresh ? ui.go(2, '同次打开不增加记录') : set({busy:true}, 1, '前台许可有效，等待一次定位')) : '')) +
        (revoked ? note(`${s.event} · 已看到的内容或截图无法远程抹除。`) :
          panel('改变访问资格', pick('event', ['撤销共享', '周澄退出', '夏青被移除', '删除团队', '系统权限撤销'], '', v => set({event:v, read:false, fresh:false}, 3, '原有读取权限已取消')))) +
        panel('夏青的原入口', (s.read && !revoked ? row('上次打开', s.fresh ? '14:12 · 联邦广场' : '13:50 · 南岸') : '') +
          btn('重新打开旧链接', () => set({read:!revoked}, revoked ? 3 : 2, revoked ? '已无法读取，旧链接失效' : '当前授权仍有效'), 'soft')) +
        btn('重新体验撤回过程', () => set(initial, 0, '已恢复演示起点'), 'plain');
    });
})();
