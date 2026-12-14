(() => {
  const notice = '这是对照和提醒，不是法律或医疗意见，也不代为提交。';
  const draft = '这是对照填写的底稿，不会提交给海关或航空公司。';
  const hero = (title, text) => `<div class="hero"><h2>${title}</h2><p>${text}</p></div>`;
  const stack = (...parts) => `<div class="stack">${parts.join('')}</div>`;
  const actions = (...parts) => `<div class="actions">${parts.join('')}</div>`;
  const fine = text => `<p class="fine">${text}</p>`;
  const remind = (...parts) => stack(...parts, fine(notice));
  const guide = (...parts) => stack(...parts, fine(notice), fine(draft));
  const rows = (ui, list) => list.map(pair => ui.row(...pair)).join('');
  const change = (s, ui, patch, index, msg) => {
    Object.assign(s, patch);
    ui.go(index, msg);
  };
  const airfare = ui => ui.panel('电子客票 · 已确认', rows(ui, [
    ['航班 / 订座号', 'MU737 · Q7M2XT'], ['上海浦东 T1', '12 月 17 日 20:15 CST'],
    ['墨尔本 T2', '12 月 18 日 10:00 AEDT'], ['舱位 / 行李', '经济舱 V · 1 × 23 kg']
  ]) + fine('来源：12 月 10 日转发的行程单 · 票面当地时间'));
  const hotel = ui => ui.panel('河湾公寓 · MEL-5826', rows(ui, [
    ['入住', '12 月 18 日 15:00 AEDT'], ['退房', '12 月 21 日 11:00 AEDT'],
    ['房型', '双床房 × 1 · 3 晚'], ['地址', '8 Sample Lane, Melbourne VIC 3000']
  ]) + fine('来源：酒店确认邮件 · 演示地址'));
  const passport = ui => ui.panel('夏青 · 本次选用的护照', rows(ui, [
    ['姓名', 'XIA, QING'], ['护照号', 'DEMO-XQ-01'], ['有效期至', '2031-04-08']
  ]) + fine('账号证件 · 合成样本'));
  const official = 'www.abf.gov.au/entering-and-leaving-australia';
  const source = '澳大利亚边防局 · Incoming Passenger Card · 12 月 10 日核对（模拟）';

  point('D-15', '行前服务边界', '查看周澄的安排|区分推荐和确认|核对已订住宿|查看出行工具说明',
    '行前概览|查看推荐|确认单展开|外部应用不可用', '未安装打车应用时保留目的地地址，不会派车或产生订单。', (s, ui) => {
      const tab = s.tab || '住宿';
      return stack(hero('墨尔本假期', '12 月 18 日 · 落地后的第一站'),
        ui.pick('tab', ['住宿', '上网', '打车'], tab, tab => change(s, ui, {tab, detail: false}, 1, `查看${tab}安排`)),
        tab === '住宿' ? stack(ui.panel('已收进日程', ui.row('河湾公寓', '有确认邮件') +
          ui.btn('展开已有确认', () => change(s, ui, {detail: 'booked'}, 2, '已打开原有预订'))),
          ui.panel('对话推荐', ui.row('南岸小筑', '参考价 A$168 / 晚') +
          ui.btn('查看推荐依据', () => change(s, ui, {detail: 'idea'}, 1, '推荐未加入日程'), 'soft')),
          s.detail === 'booked' ? hotel(ui) : s.detail ? ui.note('距车站步行约 8 分钟。仅为参考，未查询库存，也没有预订。') : '') :
          tab === '上网' ? remind(ui.panel('出发前核对', '请向运营商确认澳大利亚漫游范围和费用。这里不销售流量包。')) :
            ui.panel('从机场到住处', ui.row('目的地', '8 Sample Lane, Melbourne') +
              ui.btn('模拟唤起打车应用', () => change(s, ui, {detail: true}, 3, '手机未安装可用应用')) +
              (s.detail ? ui.note('请在手机上自行选择出行方式。没有发出叫车请求。') : '')));
    });

  point('D-16', '提醒能帮我做什么', '打开出发前问答|选择想了解的问题|阅读能核对的内容|找到自行办理渠道',
    '常见问题|定位资料|自助渠道可见|需要专业确认', '询问能否入境或是否要接种时，只列可咨询的机构，不给个人结论。', (s, ui) => {
      const questions = [
        ['能帮我递交入境卡吗？', '你可以对照机票和住宿信息自行填写。小程序不会把资料发给任何机构。', '请自行查看澳大利亚边防局的旅客说明。'],
        ['我的签证一定能入境吗？', '签证文件是核对材料，不能用来保证放行。', '请向目的地移民主管部门核实个人情况。'],
        ['我需要补种疫苗吗？', '公开旅行健康信息不能替代个人医疗评估。', '请带上接种记录，咨询旅行医学门诊。']
      ];
      const q = questions[s.q];
      return remind(hero('出发前问一问', '夏青 · 上海出发，墨尔本落地'),
        ...questions.map(([label], q) => ui.btn(label, () => change(s, ui, {q, more: false}, 1, '已找到对应说明'), 'soft')),
        q ? ui.panel(q[0], q[1] + (s.more ? ui.note(q[2]) : ui.btn('我可以找谁确认？', () =>
          change(s, ui, {more: true}, s.q ? 3 : 2, s.q ? '请向专业机构确认' : '请本人办理')))) : '');
    });

  point('PRE-01', '交通与住宿凭证', '进入目标行程|挑选预订项目|核对材料权限|展开邮件或附件',
    '已确认项目|材料核对中|可读版本已打开|未获授权或网络中断', '多人票据仅获一人授权时只能读独立遮除版；无法分离时不显示缩略图或摘要。', (s, ui) => {
      const roles = ['团员', '领队', '全部获授权', '仅一人授权', '亲友', '未加入', '仅其他行程'];
      const role = s.role || roles[0];
      const items = ['机票', '酒店', '接驳', '租车'];
      const item = s.item || items[0];
      const mixed = item === '机票' || item === '接驳';
      const full = role === '全部获授权';
      const blocked = item === '接驳' && !full;
      const data = [
        ['机票', '12/17 20:15 · 浦东 T1'], ['酒店', '12/18 15:00 · 河湾公寓'],
        ['接驳', '12/18 10:45 · 墨尔本 T2'], ['租车', '12/19 09:00 · 市区门店']
      ];
      const check = () => change(s, ui, {mode: 'open'}, blocked ? 3 : 2, blocked ? '没有可安全共享的附件' : '已重新核对行程及材料权限');
      return stack(hero('墨尔本假期 · 确认夹', '查看身份 · 仅演示本次行程权限'),
        ui.pick('role', roles, role, role => change(s, ui, {role, mode: ''}, roles.indexOf(role) > 3 ? 3 : 0, '已切换查看身份')),
        roles.indexOf(role) > 3 ? ui.note('你没有本行程的材料查看权限。') : stack(
          ui.panel('已确认 · 当地时间', rows(ui, data)),
          ui.pick('item', items, item, item => change(s, ui, {item, mode: 'check'}, 1, '核对中 · 正文和附件分别检查')),
          ui.panel(`${item} · ${mixed ? '多人附件' : '转发邮件'}`,
            actions(ui.btn(s.mode === 'fail' ? '重试读取' : '读取材料', check),
              ui.btn('模拟断网', () => change(s, ui, {mode: 'fail'}, 3, '网络中断，未加载原件'), 'plain'))),
          s.mode === 'fail' ? ui.note('连接恢复后重试，不会新增预订。') : s.mode === 'check' ? ui.tag('核对中') :
            s.mode !== 'open' ? '' : blocked ? ui.note('无共享版本 · 无法从扫描件中完整移除证件资料。') :
              stack(ui.tag(mixed ? full ? '两份证件均已授权 · 原件' : '仅可读遮除版 · 已移除整段证件资料' : '可读普通原件'),
                item === '机票' ? airfare(ui) : item === '酒店' ? hotel(ui) : item === '接驳' ?
                  ui.panel('接机单 · SH-728', 'T2 到达厅 B 柱 · 2 人 · 河湾公寓') :
                  ui.panel('取车确认 · CAR-204', '12/19 09:00 至 12/20 18:00 AEDT · 南十字站门店 · 紧凑型自动挡'),
                mixed && full ? ui.panel('附件 · 合成证件页', ui.row('夏青', 'DEMO-XQ-01') + ui.row('小闻', 'DEMO-W-02')) : '')));
    });

  point('PRE-02', '一天的票与订位', '查看周六安排|选择车票或门票|沿同份凭证切换|核对晚餐订位',
    '三项已入日程|定位联票|票面可读|订位缺少材料', '电话订位没有邮件时保留已确认时间，不把待决定的改时当作正式安排。', (s, ui) => {
      const list = [['08:40', '南十字站 → 海港', '公共交通'], ['10:00', '海港展馆 · 东门', '景点'], ['18:30', '榆树餐厅 · 南岸', '餐厅']];
      return stack(hero('12 月 19 日 · 周六', '墨尔本假期 · 当地时间 AEDT'),
        ...list.map(([time, place, type], i) => ui.panel(`${time}　${place}`, ui.row(type, '已确认') +
          ui.btn(i === 2 ? '查看订位记录' : '定位联票项目', () => change(s, ui, {i, read: false}, i === 2 ? 3 : 1,
            i === 2 ? '确认单还没有' : '两项共用一份联票'), 'soft'))),
        s.i === undefined ? '' : s.i === 2 ? ui.panel('确认单还没有', '周澄电话确认 · 3 位，靠窗。改到 19:00 的提议尚未通过。') :
          ui.panel('海港一日通 · BAY-639', ui.row('对应项目', list[s.i][2]) +
            (s.read ? stack('12/19 有效 · 3 人 · 来源：景区联票 PDF',
              ui.note(s.i ? '第 2 页 · 10:00–10:30 入馆，东门验票。' : '第 1 页 · 08:40 发车，4 号站台。'),
              ui.btn(s.i ? '翻回车票' : '翻到门票', () => change(s, ui, {i: 1 - s.i}, 2, '仍是同一份联票'), 'plain')) :
              ui.btn('打开对应票页', () => change(s, ui, {read: true}, 2, '已打开联票')))));
    });

  point('PRE-03', '按日看天气', '选择当地出行日|按项目匹配城市|查看预报与更新时间|服务恢复后刷新',
    '落地日待查|日期已切换|两城预报可读|预报暂缺', '超出预报窗口、日期未定和超时分别提示，过时记录不当作新预报。', (s, ui) => {
      const dates = ['12/18', '12/19', '1/08', '日期待定'];
      const day = s.day || dates[0];
      const reason = day === dates[2] ? '当前预报只到 12 月 20 日，请临近出发再看。' :
        day === dates[3] ? '先确定行程日期，才能匹配当天预报。' : s.error ? '天气服务超时。上次更新 12/13 16:00 AEDT，已过时。' : '';
      return remind(hero('沿途天气', '按项目所在地日期 · 澳大利亚东部夏令时'),
        ui.pick('day', dates, day, day => change(s, ui, {day, read: false, error: false}, dates.indexOf(day) > 1 ? 3 : 1, '已切换当地日期')),
        reason ? ui.note(reason) : !s.read ? ui.note('当天有两处户外安排，看看要带什么。') :
          stack(ui.panel('墨尔本 · 市区步行', ui.row(day, day === dates[0] ? '阵雨 14–21°C' : '晴 15–24°C') + '轻便雨具可放在随身包。'),
            ui.panel('吉朗 · 海滨散步', ui.row(day, day === dates[0] ? '多云 13–19°C' : '有风 14–22°C') + '海边风大，带一件薄外套。'),
            fine('来源：澳大利亚气象局预报样本 · 12/14 08:00 AEDT 更新')),
        dates.indexOf(day) < 2 ? actions(ui.btn(s.error ? '重试' : '查看当天预报', () => change(s, ui, {read: true, error: false}, 2, '已匹配两城项目')),
          ui.btn('模拟超时', () => change(s, ui, {error: true}, 3, '行程和确认单仍可用'), 'plain')) : '');
    });

  point('PRE-04', '落地后怎么上网', '阅读目的地说明|核对自己的套餐|选择备用方式|保存出发提醒',
    '套餐未知|已记录本人反馈|已选备用方案|覆盖范围未确认', '不知道套餐覆盖范围时提醒联系运营商，不显示已开通或收费结论。', (s, ui) =>
    remind(hero('澳大利亚 · 手机上网', '12 月 18 日抵达 · 离开机场前记得核对网络'),
      ui.panel('境外使用国内号码', '如套餐不覆盖当地数据漫游，请另备上网方式。' + fine('来源：运营商国际漫游地区说明 · 12/10 核对样本')),
      ui.panel('运营商怎么说？', ui.pick('plan', ['尚未确认', '包含当地数据', '不包含'], s.plan || '尚未确认',
        plan => change(s, ui, {plan, backup: ''}, plan === '尚未确认' ? 3 : 1, '仅记录你的反馈'))),
      !s.plan || s.plan === '尚未确认' ? ui.note('请向运营商确认澳大利亚覆盖、开通状态、费用和用量上限。') :
        ui.panel(s.plan === '不包含' ? '请另备网络' : '出发前再核对生效日期', ui.pick('backup', ['机场 Wi-Fi', '随身热点', '提前存离线地图'], s.backup,
          backup => change(s, ui, {backup}, 2, '已记在本次行前提醒里'))),
      s.backup ? ui.row('我的准备', s.backup) : ''));

  point('PRE-05', '入境材料索引', '按类别找材料|分清公开与私人来源|核对适用条件|发现冲突后回查官方',
    '六类资料|来源已筛选|适用范围可见|依据不足或冲突', '公开说明不包含个人健康或申报内容；私人文件只能从本人资料区核对。', (s, ui) => {
      const refs = {
        签证: ['澳大利亚内政部 · Visa list', '按访问目的核对签证类别，不判断你是否符合资格。', '本人上传 · 签证通知 PDF'],
        入境卡: ['澳大利亚边防局 · Incoming Passenger Card', '抵澳旅客请核对适用人群与填写方式。', '本人保存 · 空白卡样本'],
        疫苗: ['卫生部门 · Travellers', '行经地区与个人情况不同，请向专业机构核对。', '仅限本人资料区查看健康文件'],
        申报: ['农业部门 · Bringing goods', '携带食品、植物等物品时，请核对官方分类。', '个人申报内容不在此展示'],
        入境信息: ['机场 · International arrivals', '墨尔本国际到达 · 核对到达厅指引。', '行程单 · MU737 到达 T2'],
        特殊要求: ['两份口岸说明适用范围重叠', '无法确认是否适用，请向口岸主管机构核实。', '还没有']
      };
      const key = s.key || '签证';
      const info = refs[key];
      return guide(hero('澳大利亚 · 行前核对', '仅整理已有材料 · 12/10 官方说明样本'),
        ui.pick('key', Object.keys(refs), key, key => change(s, ui, {key, view: ''}, 1, '已切换材料类别')),
        actions(...['公开说明', '用户提供'].map(view => ui.btn(view, () => change(s, ui, {view}, key === '特殊要求' ? 3 : 2, `查看${view}`), 'soft'))),
        s.view ? ui.panel(`${key} · ${s.view}`, s.view === '公开说明' ? stack(info[0], ui.note(info[1])) : info[2]) : ui.note('请选择要核对的来源。'));
    });

  point('GDE-01', '每次落地各一份', '切换目标行程|选择当地到达日|从当天顶部打开|改签后核对卡片',
    '按行程分组|已选到达日|本次入境已定位|取消后入口撤下', '改签复用同一次入境，取消只移除对应卡；主行程不列子行程的人员或卡片。', (s, ui) => {
      const scope = s.scope || '主行程';
      const sub = scope === '子行程';
      const events = sub ? [['12/21', '奥克兰', 'NZ124']] : [[s.shift ? '12/19' : '12/18', '墨尔本', 'MU737'], ['12/24', '墨尔本', 'NZ125']];
      const i = s.i || 0;
      const [date, city, flight] = events[i];
      const id = `${scope}${i}`;
      return guide(ui.pick('scope', ['主行程', '子行程'], scope, scope => change(s, ui, {scope, i: 0, open: false}, 0, '已进入目标行程')),
        hero(sub ? '奥克兰短游' : '墨尔本假期', `${date} · ${city}当地日期 · 夏青本人`),
        ui.pick('date', events.map(e => e[0]), date, date => change(s, ui, {i: events.findIndex(e => e[0] === date), open: false}, 1, '已定位落地日')),
        s[id] ? ui.note('这段航班已取消，当天不再显示对应入境卡。') :
          ui.panel(`当天行程 · 第 ${i + 1} 次入境`, ui.row(flight, city) +
            ui.btn('打开我的入境卡', () => change(s, ui, {open: true}, 2, '已匹配本次入境')) +
            (s.open ? ui.note(`${flight} · ${date} 实际过关 · ${sub ? '新西兰' : '澳大利亚'}入境资料卡`) : '')),
        !sub && !i && !s[id] ? ui.btn('模拟改签到次日', () => change(s, ui, {shift: true}, 2, '首张卡已移至 12/19，未重复生成'), 'soft', !!s.shift) : '',
        ui.btn(s[id] ? '恢复示例航段' : '模拟取消该航段', () => change(s, ui, {[id]: !s[id], open: false}, s[id] ? 0 : 3, '已按生效航段重算'), 'plain'));
    });

  point('GDE-02', '中转要过关吗', '查看联程票|核对是否过关|匹配过境要求|返回当天安排',
    '待核对是否入境|已选中转事实|已确定入口类型|票面信息冲突', '只经停时默认无指南；仅在适用模板明确要求时出现过境对照。', (s, ui) => {
      const mode = s.mode || '不确定';
      const domestic = mode === '大陆境内';
      const transit = mode === '仅经停';
      const result = domestic ? '上海至广州，境内段不显示入境或签证建议。' : transit ?
        s.rule ? '仅过境对照 · 核对下一程登机牌与中转区指引。' : '留在中转区 · 没有入境指南。' :
        mode === '过关再转机' ? '新加坡入境卡 · 12/17 当地到达，只生成一次。' : '待核对是否入境';
      return guide(hero(domestic ? '上海 → 广州' : '上海 → 新加坡 → 墨尔本', '联程票本身不能说明是否需要过关'),
        ui.pick('mode', ['不确定', '仅经停', '过关再转机', '大陆境内', '票据冲突'], mode,
          mode => change(s, ui, {mode, rule: false, done: false}, mode === '票据冲突' ? 3 : 1, '已更新过关事实')),
        transit ? ui.pick('rule', ['无过境要求', '有适用要求'], s.rule ? '有适用要求' : '无过境要求',
          v => change(s, ui, {rule: v === '有适用要求', done: false}, 1, '口岸过境说明 · 模拟模板 v2')) : '',
        ui.btn('查看当天入口', () => change(s, ui, {done: true}, ['不确定', '票据冲突'].includes(mode) ? 3 : 2, result)),
        ui.note(mode === '票据冲突' ? '票面与本人说明不一致 · 待核对是否入境' : s.done ? result : '待核对是否入境'));
    });

  point('GDE-03', '在哪里填入境卡', '选择口岸示例|匹配已发布模板|查看办理方式|核对官方出处',
    '等待选择口岸|匹配适用范围|已显示办理方式|模板不可采用', '两条规则冲突时标记复核，不按编辑时间猜选；免填场景不提供预填表。', (s, ui) => {
      const samples = {
        新加坡: ['提前在线提交', 'ICA · SG Arrival Card', 'www.ica.gov.sg'],
        墨尔本: ['落地填写', 'ABF · Incoming Passenger Card', official],
        免填样本: ['按目前的模板，落地不需要另填入境卡。'],
        范围冲突: ['办理方式未知 · 两条适用范围重叠，已标记运营复核。']
      };
      const key = s.key || '墨尔本';
      const [method, name, url] = samples[key];
      return guide(hero('抵达机场 · 空路入境', '以下为办理方式演示，不代表实时政策'),
        ui.pick('key', Object.keys(samples), key, key => change(s, ui, {key, show: false, copied: false}, 1, '正在核对口岸和适用方式')),
        ui.btn('核对办理方式', () => change(s, ui, {show: true}, key === '范围冲突' ? 3 : 2, method)),
        !s.show ? '' : !url ? ui.note(method + (key === '免填样本' ? ' 核对日期：2026/12/10' : '')) :
          ui.panel(method, stack(name, fine('国际航班入境 · 2026/12/10 核对 · v3'), fine(url),
            ui.btn(s.copied ? '网址已复制（模拟）' : '同意复制官方网址', () => change(s, ui, {copied: true}, 2, '请自行打开官网'), 'soft'))));
    });

  const terms = [
    ['姓名', 'Full name', '氏名', 'XIA, QING'], ['国籍', 'Nationality', '国籍', 'CHINA'],
    ['护照号', 'Passport number', '旅券番号', 'DEMO-XQ-01'], ['出生日期', 'Date of birth', '生年月日', '1996-02-14'],
    ['性别', 'Sex', '性別', 'F'], ['护照有效期', 'Date of expiry', '旅券有効期限', '2031-04-08'],
    ['航班号', 'Flight number', '便名', 'JL082'], ['出发地', 'Port of departure', '出発地', 'Shanghai'],
    ['到达地', 'Port of arrival', '到着地', 'Tokyo Haneda'], ['到达日期', 'Date of arrival', '到着年月日', '2026-12-16'],
    ['停留天数', 'Length of stay', '滞在日数', '2 days'], ['当地住址', 'Address during stay', '滞在先住所', '1-2 Demo, Tokyo']
  ];
  point('GDE-04', '逐栏看三语对照', '打开东京段样本|切换当地语言|对照十二个栏位|核查术语缺口',
    '中文英文日文并列|术语已切换|栏位已定位|当地词条缺失', '英文与当地用词相同只列一次，没有译名时保留中英文和缺失提示。', (s, ui) => {
      const lang = s.lang || '日语';
      const local = ['MU737', 'Shanghai', 'Melbourne', '2026-12-18', '4 days', '8 Sample Lane, Melbourne'];
      return guide(hero(lang === '日语' ? '东京 · 入境表用词' : '墨尔本 · 入境表用词', '夏青本人 · 12 栏 · 合成示例'),
        ui.pick('lang', ['日语', '英语同词', '缺少译名'], lang, lang => change(s, ui, {lang, focus: ''}, lang === '缺少译名' ? 3 : 1, '已切换当地术语样本')),
        ui.pick('focus', ['全部', '护照', '航班', '停留'], s.focus || '全部', focus => change(s, ui, {focus}, 2, '仅显示选定栏位')),
        ...terms.map(([zh, en, ja, value], i) => {
          const group = i < 6 ? '护照' : i < 10 ? '航班' : '停留';
          if (s.focus && s.focus !== '全部' && s.focus !== group) return '';
          const label = lang === '日语' ? `${en} · ${ja}` : lang === '英语同词' ? en : `${en} · 当地语言还没有对照`;
          const from = i < 6 ? '账号护照' : i < 10 ? '入境机票' : i === 10 ?
            (lang === '日语' ? '12/16–17' : '12/18–21') + ' · 本人确认，示例含首尾日' : '首晚住宿确认';
          return ui.panel(zh, fine(label) + ui.row('填写值', i >= 6 && lang !== '日语' ? local[i - 6] : value) + fine(`来源：${from}`));
        }));
    });

  point('GDE-05', '核对每个值的出处', '打开不完整底稿|检查相互矛盾的姓名|选择本次依据|补充当地住址',
    '缺项仍可读|等待本人核对|本次值已确认|地址为空或计法未知', '不自动覆盖账号护照，不用常用地址代填；缺离境日或适用计法时不算天数。', (s, ui) =>
    guide(hero('夏青 · 墨尔本', '资料不齐也可以先对照其他栏位'),
      ui.panel('姓名 · Full name', ui.row('账号护照', 'XIA, QING') + ui.row('机票识别', 'XIA, QIN') +
        (s.ok ? ui.tag('本人已核对 · 本次采用护照 XIA, QING') : stack(ui.note('来源不一致，暂不预填。'),
          ui.btn('我已核对，以护照为准', () => change(s, ui, {ok: true}, 2, '未更改账号证件'))))),
      ui.panel('停留天数 · Length of stay', ui.row('到达 · MU737', '12/18') +
        ui.row('停留天数', s.days ? '4 天' : '还没有') + (s.days ? fine('本人确认 12/21 离境 · 示例计法含首尾日') :
          ui.btn('确认 12/21 离境，含首尾日', () => change(s, ui, {days: true}, 1, '已补齐日期和适用计法'), 'soft'))),
      ui.panel('当地住址 · Address during stay', ui.row('本人提供', s.addr ? ui.esc(s.addr) : '还没有') +
        ui.field('填写本次住宿地址（请使用虚构地址）', 'address', '') + ui.btn('确认本次地址', () => {
          const addr = ui.get('address').trim();
          change(s, ui, addr ? {addr} : {}, addr ? 2 : 3, addr ? '来源已标记为本人提供' : '请填写本次住址，不会套用常用地址');
        }))));

  point('GDE-06', '在柜台对照填写', '打开个人底稿|对照航班栏|标记自己已核对|清除本机标记',
    '待逐项查看|已核对一栏|两栏已核对|退出前仍有未核对项', '尚未核对完时收起底稿会提示遗漏，所有勾选仅代表本人阅读。', (s, ui) => {
      const count = Number(!!s.flight) + Number(!!s.address);
      return guide(hero('手边的填写底稿', `墨尔本 T2 · 已核对 ${count} / 2`),
        ...[['flight', '航班号 · Flight number', 'MU737', '入境机票'], ['address', '当地住址 · Address during stay', '8 Sample Lane, Melbourne VIC 3000', '首晚酒店确认']].map(([key, title, value, from]) =>
          ui.panel(title, stack(value, fine(`来源：${from}`), ui.btn(s[key] ? '已核对 · 撤销' : '这栏核对好了', () =>
            change(s, ui, {[key]: !s[key]}, !s[key] && count === 1 ? 2 : 1, '仅更新个人阅读标记'), 'soft')))),
        actions(ui.btn('结束核对', () => ui.go(count === 2 ? 2 : 3, count === 2 ? '核对完成，请自行填写正式表格' : `还有 ${2 - count} 栏未核对`)),
          ui.btn('清除标记', () => change(s, ui, {flight: false, address: false}, 0, '已清除阅读进度'), 'plain')));
    });

  point('GDE-07', '谁能看我的预填', '切换查看身份|请求本人或代管资料|确认剪贴板用途|撤权后再开旧链接',
    '一般办理说明|等待单独同意|私有字段可读|权限失效或拒绝复制', '撤权、拒绝或权限超时均不回显缓存；领队和插件看不到部分号码或缺项统计。', (s, ui) => {
      const role = s.role || '夏青本人';
      const allowed = ['夏青本人', '授权保管者'].includes(role) && !s.revoked;
      const read = () => change(s, ui, {stage: allowed ? 'consent' : ''}, allowed ? 1 : 3, allowed ? '请确认本次用途' : '当前不能读取私人资料');
      return stack(ui.pick('role', ['夏青本人', '授权保管者', '领队', '团员', '亲友', '插件'], role,
        role => change(s, ui, {role, stage: '', revoked: false}, role === '亲友' ? 3 : 0, '已按当前身份重新检查')),
        role === '亲友' ? ui.note('亲友时间线不提供入境指南。') : guide(
          ui.panel('一般说明 · 抵澳', '落地填写 · 请自行核对正式表格。' + fine(source)),
          ui.btn(s.revoked ? '重开旧链接' : '读取本次预填', read),
          s.stage === 'consent' && allowed ? ui.panel('仅用于本次入境对照', '读取夏青的账号护照，不发送给第三方。' +
            actions(ui.btn('同意读取', () => change(s, ui, {stage: 'read'}, 2, '已核对当前账号及证件授权')),
              ui.btn('暂不读取', () => change(s, ui, {stage: ''}, 3, '仍可阅读一般说明'), 'plain'))) : '',
          allowed && ['read', 'copy'].includes(s.stage) ? stack(passport(ui),
            s.stage === 'copy' ? ui.panel('允许写入微信剪贴板？', '仅复制本次护照号，请注意其他应用可能读取。' +
              actions(ui.btn('允许（模拟）', () => change(s, ui, {stage: 'read'}, 2, '已模拟复制，未写入系统剪贴板')),
                ui.btn('拒绝', () => change(s, ui, {stage: 'read'}, 3, '未复制，仍可查看'), 'plain'))) :
              ui.btn('复制护照号', () => change(s, ui, {stage: 'copy'}, 1, '等待剪贴板同意')),
            ui.btn('模拟撤销本次授权', () => change(s, ui, {stage: '', revoked: true}, 3, '旧引用已失效，手动保存的副本不受影响'), 'danger')) : ''));
    });

  point('GDE-08', '没有模板也能看', '打开未覆盖的目的地|查看有来源的资料|检查缺失项目|重新匹配模板',
    '空白入境资料卡|已找到票面资料|已补入本人确认值|仍无有效模板', '没有适用模板时不猜当地语言、提交方式或停留算法，只有已核对资料会出现。', (s, ui) =>
    guide(hero('入境资料卡', '墨尔本假期 · 模拟当地模板暂缺'),
      ui.note('这个目的地还没有模板，办理方式以官方为准'),
      ui.panel('抵达信息 · Arrival', ui.row('航班号', s.ticket ? 'MU737 · 入境机票' : '还没有') +
        ui.row('到达日期', s.ticket ? '12/18 · 入境机票' : '还没有') + fine('当地语言还没有对照') +
        ui.btn('对照已选机票', () => change(s, ui, {ticket: true}, 1, '已核对票面当地日期'), 'soft')),
      ui.panel('当地住址 · Address', s.home ? '8 Sample Lane, Melbourne · 本人核对首晚确认单' :
        '还没有' + ui.btn('确认使用首晚公寓地址', () => change(s, ui, {home: true}, 2, '仅补充资料，不推断办理方式'), 'soft')),
      ui.btn('重新查找适用模板', () => change(s, ui, {missing: true}, 3, '仍无有效版本，资料卡已保留')),
      s.missing ? ui.note('请向目的地主管部门核对。停留天数：还没有。') : ''));

  point('GDE-09', '回看三份原始资料', '选择底稿来源|按对象重新验权|打开对应凭证|旧引用失效后重试',
    '三个独立入口|已定位来源|原件可读|缺少原件或引用到期', '返程后 30 天或无返程日最后保存后 180 天清理指南引用，不删除账号护照或行程票据。', (s, ui) => {
      const modes = ['本人', '普通团员', '酒店缺件', '返程后 30 天', '无返程日已满 180 天'];
      const mode = s.mode || modes[0];
      const expired = modes.indexOf(mode) > 2;
      const options = ['本次证件', '入境机票', '第一晚酒店'];
      const denied = s.i === 0 && mode === '普通团员';
      const missing = s.i === 2 && mode === '酒店缺件';
      return guide(ui.pick('mode', modes, mode, mode => change(s, ui, {mode, i: undefined, show: false}, modes.indexOf(mode) > 2 ? 3 : 0, '已重新检查引用有效期')),
        expired ? stack(ui.note('这份指南的引用已清理。账号证件和行程票据仍按各自规则保存。'),
          ui.btn('重开旧指南', () => ui.go(3, '旧链接不可读'))) : stack(
          hero('底稿从哪里来', '夏青 · 12 月 18 日入境 · 每份材料单独核验'),
          ...options.map((label, i) => ui.btn(label, () => change(s, ui, {i, show: false}, 1, '已定位，尚未读取原件'), 'soft')),
          s.i !== undefined ? ui.btn(`核验并打开${options[s.i]}`, () => change(s, ui, {show: true}, denied || missing ? 3 : 2, denied ? '未获证件授权' : missing ? '原件还没有' : '可查看本次材料')) : '',
          !s.show ? '' : denied ? ui.note('证件仅本人或授权保管者可读。') : missing ? ui.note('原件还没有') : [passport, airfare, hotel][s.i](ui)));
    });

  point('GDE-10', '这次谁一起出发', '核对随团账号|勾选本次保管身份|生成独立对照|取消选用后再看',
    '两个账号各用本人护照|待确认代管名单|已按人分开|未随团或取消选用', '周澄不随团时撤下本人卡，仍能为已选的小闻查看底稿；保管身份不增加团员人数。', (s, ui) => {
      const people = ['小闻', '闻妈妈'];
      const selected = people.filter(p => s[p]);
      return guide(hero('周澄的出行设置', '成员名单 · 周澄（领队）、夏青（团员）'),
        ui.pick('join', ['领队随团', '领队不随团'], s.away ? '领队不随团' : '领队随团',
          v => change(s, ui, {away: v === '领队不随团', saved: false}, v === '领队不随团' ? 3 : 1, '夏青仍使用自己账号的护照')),
        ui.panel('我获授权保管的资料', stack(...people.map(p => ui.btn(`${s[p] ? '✓ 已选' : '未选'} · ${p}`, () =>
          change(s, ui, {[p]: !s[p], saved: false}, s[p] ? 3 : 1, s[p] ? '已取消选用，旧卡不可读' : '仅用于墨尔本假期'), s[p] ? 'primary' : 'soft')))),
        ui.btn('核对本次卡片', () => change(s, ui, {saved: true}, 2, '成员名单仍为 2 个账号')),
        s.saved ? ui.panel('按实际出行人分别生成', stack(
          ui.row('夏青', '本人账号 · 仅她可看'), s.away ? '' : ui.row('周澄', '本人账号护照'),
          ...selected.map(p => ui.row(p, '独立代管卡 · 不占成员名额')),
          selected.includes('小闻') ? ui.note('小闻 · 已过期，仍可对照。来源：我保管的护照。') : '')) : '');
    });

  point('LEG-02', '每条提醒的说明', '切换提醒场景|阅读具体依据|展开说明范围|收起后再检查页底',
    '五类提醒|已切换提醒|说明持续可见|依据不完整', '折叠详情或来源不足时，页面底部的固定说明始终保留。', (s, ui) => {
      const types = {
        指南: ['落地填写', source], 缺口: ['还没有第一晚住址', '首晚酒店确认未附地址，请本人核对。'],
        天气: ['海边有风，带件薄外套', '吉朗 · 12/19 气象局样本 · 12/14 08:00 AEDT 更新'],
        漫游: ['出发前核对数据覆盖', '运营商境外服务说明 · 个人套餐未知'],
        偏好: ['晚餐前再问一次配料', '来自你保存的饮食偏好，餐厅尚未确认。']
      };
      const type = s.type || '偏好';
      const [title, detail] = types[type];
      return (type === '指南' ? guide : remind)(hero('墨尔本假期 · 提醒', '12 月 17 日 · 出发前一天'),
        ui.pick('type', Object.keys(types), type, type => change(s, ui, {type, more: false}, 1, '已切换提醒')),
        ui.panel(title, (s.more ? ui.note(detail) : '') + ui.btn(s.more ? '收起依据' : '这条提醒从哪来？', () =>
          change(s, ui, {more: !s.more}, !s.more && ['缺口', '漫游'].includes(type) ? 3 : 2, '页底说明始终可见'), 'soft')));
    });

  point('SRV-05', '模板更新与重开', '查看现有机场卡|模拟运营变更|重新打开原指南|核对新版本或降级结果',
    '已打开 v1|运营变更待重开|新发布版本生效|撤下或失效后仅留资料卡', '草稿不替换已发布版本；撤下后在线重开不能取回旧办理方式，离线仅保留一般说明。', (s, ui) => {
      const current = s.current || 'v1';
      const next = s.next || current;
      const valid = ['v1', 'v2'].includes(current);
      const ops = {'草拟 v2': next, '撤下模板': '已撤下', '核对并发布 v2': 'v2', '有效期届满': '已过期', '来源失效': '待复核'};
      return guide(hero('墨尔本 T2 · 同一张机场卡', '国际空路入境 · 政策变更仅为模拟'),
        ui.panel(s.offline ? '离线 · 上次一般说明' : '上次打开的指南', valid ?
          stack(ui.tag(`${current} · ${current === 'v1' ? '12/10' : '12/14'} 核对`),
            current === 'v1' ? '落地填写' : '提前在线提交', fine('澳大利亚边防局 · IPC · 样本有效至 2027/01/31')) :
          stack('入境资料卡', ui.note('这个目的地还没有模板，办理方式以官方为准'))),
        ui.panel('运营演练 · 不影响真实指南', stack(ui.row('线上状态', next),
          ui.pick('op', Object.keys(ops), s.op || '', op => change(s, ui, {op, next: ops[op]}, 1,
            op === '草拟 v2' ? '未发布，线上状态不变' : '下次在线打开时重新匹配')))),
        actions(ui.btn('在线重开机场卡', () => change(s, ui, {current: next, offline: false}, ['v1', 'v2'].includes(next) ? 2 : 3, `已重新匹配：${next}`)),
          ui.btn('断网查看', () => change(s, ui, {offline: true}, 3, '无法刷新，仅显示上次一般说明，不含私人字段'), 'soft')));
    });
})();
