(() => {
  const hero = (title, text) => `<div class="hero"><h2>${title}</h2><p>${text}</p></div>`;
  const fine = text => `<p class="fine">${text}</p>`;
  const actions = (...items) => `<div class="actions">${items.join('')}</div>`;
  const advice = fine('这是对照和提醒，不是法律或医疗意见，也不代为提交。');
  const people = ['周澄', '夏青', '小闻'];
  function controls(s, ui) {
    const change = (patch, step, message) => {
      Object.assign(s, patch);
      ui.go(step, message);
    };
    const act = (label, patch, step, message, kind = 'primary', disabled = false) =>
      ui.btn(label, () => change(patch, step, message), kind, disabled);
    return { ...ui, change, act };
  }

  // All coordinates below are drawing units in a schematic, not geographic data.
  const stops = [
    ['01/01', '09:10', '墨尔本机场', 54, 36],
    ['01/01', '15:00', '河岸旅店', 137, 117],
    ['01/01', '17:30', '联邦广场', 250, 94],
    ['01/02', '10:00', '州立图书馆', 210, 37],
    ['01/02', '14:00', '艺术中心', 259, 160],
  ];
  function street(ids, focus, marker) {
    const routes = ['01/01', '01/02'].map(day => ids.filter(i => stops[i][0] === day));
    return `<svg viewBox="0 0 320 196" width="100%" role="group" aria-label="墨尔本街区示意，连线只表示顺序">
      <rect width="320" height="196" rx="16" fill="#e9eee5"/>
      <path d="M0 85L93 67L117 137L9 160Z M245 0H320V61L264 72Z" fill="#c8dfbd"/>
      <path d="M0 178Q76 149 150 164T320 117" stroke="#a2d6dc" stroke-width="21" fill="none"/>
      <g transform="rotate(-12 160 96)" stroke="#fffdf4" stroke-width="7" fill="none">
        <path d="M-5 28H340M-5 67H340M-5 105H330M-5 142H340M44 -30V190M103 -30V170M161 -30V165M218 -30V215M280 -30V220"/>
        <path d="M-8 77H340M183 -10V210" stroke="#f6d59f" stroke-width="4"/>
      </g>
      <g fill="#496e64" font-size="10"><text x="16" y="116">旗杆花园</text><text x="55" y="174">雅拉河</text><text x="10" y="190">示意图 · 非导航路线</text></g>
      ${routes.map((route, n) => route.length < 2 ? '' : `<polyline points="${route.map(i => stops[i].slice(3).join(',')).join(' ')}" fill="none" stroke="${n ? '#b76935' : '#167864'}" stroke-width="3" stroke-dasharray="6 3"/>`).join('')}
      ${ids.map(i => {
        const [, , name, x, y] = stops[i];
        return `<g transform="translate(${x} ${y})">
          <circle r="${focus === i ? 20 : 15}" fill="${focus === i ? '#f6b451' : '#fff'}" stroke="#166b58" stroke-width="2"/>
          <text y="29" text-anchor="middle" font-size="11" fill="#153d35" stroke="#fff" stroke-width="3" paint-order="stroke">${name}</text>
          ${marker ? `<foreignObject x="-23" y="-21" width="46" height="43"><center xmlns="http://www.w3.org/1999/xhtml">${marker(i)}</center></foreignObject>` :
            `<text y="5" text-anchor="middle" fill="#166b58">◆</text>`}
        </g>`;
      }).join('')}</svg>`;
  }

  point('TRIP-01', '每天的安排', '打开墨尔本假期|选中当地日期|展开当天安排|刷新日期范围',
    '全程日历|按天浏览|日程已展开|所选日已移除', '选 01/03 后缩短行程，回到全程，未定日期的安排仍单列。', (s, ui) => {
      const { pick, panel, row, act, change, note } = controls(s, ui);
      const days = { '01/01': ['09:10 抵达墨尔本', '15:00 河岸旅店入住'], '01/02': ['10:00 州立图书馆'] };
      if (!s.short) days['01/03'] = [];
      const day = s.day || '全程';
      return hero('墨尔本假期', `01/01 — ${s.short ? '01/02' : '01/03'} · 主行程 · 周澄带队`) +
        pick('day', ['全程', ...Object.keys(days)], day, d => change({ day: d, open: false }, 1, `正在看${d}`)) +
        Object.entries(days).filter(([d]) => day === '全程' || day === d).map(([d, items]) =>
          panel(d, !items.length ? note('待安排') : s.open || day !== '全程' ? items.map(x => row(x.slice(0, 5), x.slice(6))).join('') :
            row(`${items.length} 项`, items[0].slice(6)))).join('') +
        (day === '全程' ? panel('日期待定', row('时间待定', '和小闻逛市集')) + note('01/04 · 港口午餐已生效，在设定日期之外。') : '') +
        actions(act('展开时间线', { open: true }, 2, '按当地时间排列，空日保留'), act('行中打开 · 今天 01/02', { day: '01/02' }, 1, '已定位到当地今天', 'soft'),
          act(s.short ? '恢复三天' : '刷新 · 缩短至 01/02', { short: !s.short, day: day === '01/03' ? '全程' : day },
            day === '01/03' ? 3 : 2, day === '01/03' ? '这一天已移除，已回到全程' : '已保留当前选择', 'plain'));
    });

  point('TRIP-02', '给这一天起名', '查看跨城路线|领队发起对话|确认新的日标题|追加车次再看标题',
    '按地点命名|等待领队确认|手写标题已保留|团员不能改写', '切到夏青，仍能看路线和周澄写的标题，但不能代改。', (s, ui) => {
      const { panel, pick, act, change, row, field, get, btn, esc, note } = controls(s, ui);
      const d = s.day || '01/02';
      const route = d === '01/02' ? `墨尔本 → 吉朗${s.more ? ' → 洛恩' : ''}` : '墨尔本';
      return pick('day', ['01/01', '01/02'], d, day => change({ day, edit: false }, 1, '切换当天标题')) +
        hero(esc(s[d] || route), `${d} · ${s[d] ? '周澄命名' : '根据已知地点'} · ${route}`) +
        panel('当天足迹', d === '01/01' ? row('15:00', '河岸旅店') : row('08:20', '火车到吉朗') +
          (s.more ? row('12:15', '巴士到洛恩') : act('加上中午到洛恩的巴士', { more: true }, 2, '已更新路线，手写标题不变', 'soft'))) +
        pick('role', ['周澄', '夏青'], s.member ? '夏青' : '周澄', v => change({ member: v === '夏青', edit: false }, v === '夏青' ? 3 : 0, `以${v}查看`)) +
        (s.member ? note('只有这趟行程的领队周澄能改标题。') : !s.edit ? act('对话改标题', { edit: true }, 1, '想把这一天叫什么？') :
          panel(`把 ${d} 改叫…`, field('日标题', 'title', s[d] || '和海风见面') + btn('就叫这个', () => {
            const name = get('title').trim();
            if (!name) return ui.go(3, '还没有写标题，保留原名');
            change({ [d]: name, edit: false }, 2, '已记下这个名字');
          })));
    });

  point('TRIP-03', '一天走到哪儿', '看全程点位|按日期筛选|点标记找项目|从列表聚焦地图',
    '两天足迹|只看当天|地点已聚焦|地图暂不可用', '关闭地图组件后仍能选日查地址，重试恢复当天点位。', (s, ui) => {
      const { pick, panel, act, change, note, row } = controls(s, ui);
      const day = s.day || '全程';
      const ids = stops.map((_, i) => i).filter(i => day === '全程' || stops[i][0] === day);
      const focus = (i, label, kind) => act(label, { day: stops[i][0], focus: i }, 2, `${stops[i][1]} · ${stops[i][2]}`, kind);
      return pick('day', ['全程', '01/01', '01/02', '01/03'], day, v => change({ day: v, focus: null }, 1, `已切到${v}`)) +
        (s.down ? note('地图暂不可用 · 下方仍可查地址') : ids.length ? street(ids, s.focus, i => focus(i, String(i + 1), i === s.focus ? 'primary' : 'soft')) : note('当天没有可标出的地点')) +
        panel(`${day} · ${ids.length} 个地点`, ids.map(i => row(`${i + 1} · ${stops[i][1]}`, s.down ? stops[i][2] :
          focus(i, stops[i][2], i === s.focus ? 'primary' : 'plain')) +
          (s.focus === i || s.down ? fine(['Airport Dr', '8 River Walk', 'Swanston St', '328 Swanston St', '100 St Kilda Rd'][i]) : '')).join('') +
          (day === '01/03' || day === '全程' ? row('时间待定', '花市 · 暂无位置') : '')) +
        act(s.down ? '重试地图' : '模拟地图加载失败', { down: !s.down }, s.down ? 2 : 3, s.down ? '地图已恢复' : '保留文字行程', 'soft');
    });

  point('TRIP-04', '跨年航班与三晚住宿', '查看跨年航线|切到到达日|核对入住至退房|打开同一张机票',
    '全程双端弧线|按日展示端点|同一航班详情|到达位置未定', '去掉到达坐标后不画航线，次日落地时间与酒店仍在。', (s, ui) => {
      const { panel, pick, change, act, row, note } = controls(s, ui);
      const day = s.day || '全程', all = day === '全程';
      const from = all || day === '12/31', to = (all || day === '01/01') && !s.missing;
      const hotel = ['15:00 入住', '住宿', '住宿', '11:00 退房'];
      return pick('day', ['全程', '12/31', '01/01', '01/02', '01/03', '01/04'], day, v => change({ day: v, detail: false }, 1, `显示${v}的安排`)) +
        (from || to ? `<svg width="100%" viewBox="0 0 320 94" role="img" aria-label="航班端点示意">
          <rect width="320" height="94" rx="15" fill="#143f39"/>
          ${from && to ? '<path d="M42 58Q160 -32 278 58" stroke="#ffcf85" stroke-width="2" stroke-dasharray="6 4" fill="none"/><text x="149" y="22" fill="#fff">✈</text>' : ''}
          ${from ? '<circle cx="42" cy="58" r="5" fill="#ffcf85"/><text x="18" y="82" fill="#fff">上海 PVG</text>' : ''}
          ${to ? '<circle cx="278" cy="58" r="5" fill="#ffcf85"/><text x="217" y="82" fill="#fff">墨尔本 MEL</text>' : ''}</svg>` : '') +
        (s.missing && (all || day === '01/01') ? note('到达端暂无位置') : '') +
        (from ? act('12/31  20:10 · 上海起飞', { detail: true }, 2, '已打开去程机票', 'soft') : '') +
        (all || day === '01/01' ? act('次日 01/01  09:10 · 墨尔本抵达', { detail: true }, 2, '这是同一段去程', 'soft') : '') +
        (s.detail ? panel('去程 · 示例航班 MT26', row('上海 UTC+8', '2026/12/31 20:10') + row('墨尔本 UTC+11', '次日 2027/01/01 09:10')) : '') +
        (day !== '12/31' ? panel('河岸旅店 · 3 晚', hotel.map((item, i) => all || day === `01/0${i + 1}` ? row(`01/0${i + 1}`, item) : '').join('')) : '') +
        act(s.missing ? '恢复机场位置' : '试试缺少到达坐标', { missing: !s.missing, day: '全程' }, s.missing ? 2 : 3, s.missing ? '航线已连接' : '仅标出已知端点', 'plain');
    });

  point('TRIP-05', '票面时间与地址', '查看当地日程|切换手机时区|打开无坐标预订|核对材料与备注',
    '票面当地时间|设备时区改变|预订详情可读|原件暂不可读', '原件访问未获准时，仍可读项目地址、时间和集合备注。', (s, ui) => {
      const { panel, pick, row, act, change, note, tag } = controls(s, ui);
      return hero('01/01 · 墨尔本', '当地时间 UTC+11 · 不随手机时区换算') +
        pick('zone', ['手机 · 上海', '手机 · 伦敦', '手机 · 墨尔本'], s.zone || '手机 · 上海', zone => change({ zone }, 1, '票面日期和时间未变')) +
        panel('落地第一天', row('09:10', '航班抵达') + row('15:00', '河岸旅店') +
          act('18:30  榆树小馆 · 暂无位置', { detail: true }, 2, '已展开晚餐预订', 'soft') + row('时间待定', '沿河散步')) +
        (s.detail ? panel('榆树小馆 ' + tag('暂无位置'), row('地址', '12 Elm Lane, Melbourne') + row('确认号', 'DEMO-DINE') +
          row('备注', '侧门集合，找夏青') + row('来源', '小闻转发的确认邮件') +
          (s.denied ? note('原件暂不可读，可按地址找店。') : act('查看原邮件 · 权限已变', { denied: true }, 3, '未能打开原件', 'plain'))) : '');
    });

  point('TRIP-06', '用地图去这里', '选择目的地|点导航图标|选择地图应用|查看微信返回结果',
    '地点可导航|微信应用选择|已交给地图应用|当前设备不支持', '改选无坐标的小馆，隐藏导航入口；海外唤起失败仍保留地址。', (s, ui) => {
      const { pick, panel, change, act, note, row } = controls(s, ui);
      const place = s.place || '墨尔本机场', missing = place === '榆树小馆';
      return pick('place', ['墨尔本机场', '榆树小馆'], place, v => change({ place: v, sheet: false, result: '' }, v === '榆树小馆' ? 3 : 0, v)) +
        (missing ? note('暂无位置') : street([0], 0)) +
        panel(place, row('地址', missing ? '12 Elm Lane' : 'Airport Dr, Melbourne Airport') +
          (!missing ? act('➤ 导航', { sheet: true, result: '' }, 1, '请选择设备支持的地图应用') : '')) +
        (s.sheet ? panel('微信 · 打开方式（演示）', actions(act('系统地图', { sheet: false, result: '已交给系统地图，路线以地图应用为准。' }, 2, '模拟微信返回成功'),
          act('没有可用应用', { sheet: false, result: '暂时打不开海外地点，可手抄上方地址。' }, 3, '已返回机场详情', 'soft'),
          act('取消', { sheet: false }, 0, '留在地点详情', 'plain'))) : '') +
        (s.result ? note(s.result) : '') + fine('不读取你的位置。海外可用性以微信真机返回为准。');
    });

  point('GAP-01', '哪一晚还没住处', '从抵达日逐晚查看|核对退房那晚|查看续住材料|领队通过续住',
    '少一晚住宿|续住等待决定|三晚已覆盖|返程日未知', '撤去返程日期，只检查已知过夜区间，不向后推算。', (s, ui) => {
      const { panel, row, act, note } = controls(s, ui);
      return hero('墨尔本 · 住宿日历', `01/01 抵达  —  ${s.unknown ? '返程待定' : '01/04 返程'}`) +
        panel('按当地夜晚核对', row('01/01', '河岸旅店 · 入住') + row('01/02', '河岸旅店 · 住宿') +
          (!s.unknown || s.done ? row('01/03', s.done ? '已续住' : '11:00 退房 · 晚上还没有住宿') : note('只确认了前两晚，后面暂不推算。'))) +
        (s.done ? note('住到 01/04 退房，退房当天不另算一晚。') : !s.unknown ?
          (s.pending ? panel('夏青提交 · 还未生效', row('续住一晚', '01/03 — 01/04') + act('周澄通过续住', { done: true }, 2, '这一晚已补齐')) :
            act('查看 01/03 续住单', { pending: true }, 1, '等领队通过后再更新住宿')) : '') +
        act(s.unknown ? '恢复返程日期' : '返程改为待定', { unknown: !s.unknown }, s.unknown ? 0 : 3, '按已知日期重算', 'plain') + advice;
    });

  point('GAP-02', '接机和送机', '切换接送方向|对照前后地点|通过匹配的接驳|检查另一段提示',
    '两段待补|核对接驳端点|本段已衔接|终点不匹配', '通过市区到码头的车单，不会抵消机场接送提示。', (s, ui) => {
      const { pick, panel, act, change, note, row } = controls(s, ui);
      const dir = s.dir || '接机', inbound = dir === '接机';
      return hero(`还有 ${2 - Number(!!s.接机) - Number(!!s.送机)} 段接驳待补`, '墨尔本机场 MEL · 河岸旅店') +
        pick('dir', ['接机', '送机'], dir, v => change({ dir: v, wrong: false }, 1, `核对${v}安排`)) +
        panel(inbound ? '01/01 · 落地以后' : '01/04 · 返程之前', row(inbound ? '09:10 机场' : '11:00 旅店', inbound ? '→ 15:00 旅店' : '→ 16:00 机场') +
          (s[dir] ? note(inbound ? '10:30 接机车已安排' : '12:00 送机车已安排') :
            note(inbound ? '落地后还没有去河岸旅店的方式。' : '退房后还没有去机场的方式。') +
            act(`通过${dir}车单`, { [dir]: true, wrong: false }, 2, '只更新这一段接驳'))) +
        (s.wrong ? note('市区 → 码头已记录，和本段起讫不同。') : act('通过另一单 · 市区到码头', { wrong: true }, 3, '这张车单不经过机场', 'soft')) + advice;
    });

  point('GAP-03', '两座城之间', '查看相邻停留城市|展开火车票|确认起讫城市|通过后核对下一段',
    '两城缺连接|车票尚未通过|城际交通已接上|仅有市内交通', '市区电车无法连接吉朗，原有吉朗到洛恩的巴士不受影响。', (s, ui) => {
      const { panel, row, act, note } = controls(s, ui);
      return panel('01/02 · 沿海小旅行', row('07:30', '墨尔本 · 早餐') +
        (s.rail ? row('08:20', '↓ 火车 · 南十字站出发') : note('墨尔本 → 吉朗还没有城际交通')) +
        row('10:00', '吉朗 · 海滨栈道') + row('12:15', '↓ 海岸巴士') + row('14:20', '洛恩 · 入住')) +
        (!s.rail ? panel('待核对的票', s.review ? row('08:20 → 09:35', '墨尔本 → 吉朗') +
          act('通过这段火车', { rail: true }, 2, '三座城市都有交通连接了') :
          act('展开小闻的火车票', { review: true }, 1, '待决定的车票还不算已安排')) : '') +
        (s.tram ? note('市内电车只在墨尔本停靠，不算跨城。') : act('加入市内电车票', { tram: true }, 3, '城际段没有变化', 'plain')) + advice;
    });

  point('GAP-04', '回程有着落吗', '打开全程提示|查看新增航段|确认是否回出发地|通过返程机票',
    '全程一条待办|返程机票待审|往返已齐|新增的仍是去程', '再加一段澳洲境内航班，仍只保留一条全程返程提醒。', (s, ui) => {
      const { panel, row, act, note } = controls(s, ui);
      return hero(s.done ? '往返都有安排' : '还没有返程', `墨尔本假期 · 全程提示 ${s.done ? 0 : 1} 条`) +
        panel('已生效的航段', row('12/31', '上海 → 墨尔本') + (s.leg ? row('01/03', '墨尔本 → 悉尼') : '') +
          (s.done ? row('01/06', `${s.leg ? '悉尼' : '墨尔本'} → 上海`) : '')) +
        (!s.done ? actions(s.ticket ? act(`通过 01/06 ${s.leg ? '悉尼' : '墨尔本'} → 上海`, { done: true }, 2, '返程已加入，移除全程提示') :
          act('查看回上海的机票', { ticket: true }, 1, '返程待领队确认'),
        s.leg ? note('飞悉尼是下一站，尚未回到上海。') : act('再飞一段到悉尼', { leg: true, ticket: false }, 3, '全程仍只有一条提示', 'soft')) : '') + advice;
    });

  point('GAP-05', '这一晚不住酒店', '领队说明住宿打算|回答是哪一晚|记入当地日期|改写或撤回说明',
    '两晚未安排|等待指定晚间|例外已记下|原缺口重新出现', '撤回某晚说明，只恢复这一晚的缺口，不动另一晚记录。', (s, ui) => {
      const { panel, pick, change, act, row, note } = controls(s, ui);
      return panel('周澄 · 和行程助手说', pick('reason', ['住朋友家', '在路上'], s.reason || '', reason => change({ reason }, 1, '指的是当地哪一晚？')) +
        (s.reason ? note(`这一晚${s.reason}。是哪一天晚上呢？`) + actions(...['01/02', '01/03'].map(d =>
          act(`${d} 晚`, { [d]: s.reason, reason: '' }, 2, `已按${d}晚记录，不新增酒店`))) : fine('选择一句说明，再指定日期。同一晚可以改写。'))) +
        ['01/02', '01/03'].map(d => panel(`${d} 晚`, s[d] ? row('周澄说', `这一晚${s[d]}`) +
          act('撤回这晚说明', { [d]: '' }, 3, '这晚还没有住宿安排', 'plain') : note('还没有住宿'))).join('') + advice;
    });

  point('GAP-06', '只为我收起', '查看自己的缺口|点先这样|切到另一位团员|通过材料为全团补齐',
    '个人提醒可见|仅本人收起|所有人已补齐|隐藏未保存', '试一次保存失败，原来的可见状态和本人计数都不变。', (s, ui) => {
      const { pick, change, act, panel, note } = controls(s, ui);
      const me = s.me || '夏青';
      return pick('me', people, me, v => change({ me: v, all: false }, 1, `切到${v}的提醒`)) +
        hero(`${me} · ${s.done || s[me] ? 0 : 1} 条提示`, '墨尔本假期 · 01/03 晚') +
        (s.done ? note('周澄已通过旅店续住单，所有人的这条提醒都已移除。') :
          panel(s.all ? '全部提示' : '我的日程', s[me] && !s.all ? act('全部提示 · 已收起 1', { all: true }, 1, '可以随时恢复', 'soft') :
            note(`这晚还没有住宿${s[me] ? ' · 已收起' : ''}`) +
            actions(act(s[me] ? '恢复提醒' : '先这样', { [me]: !s[me], all: false }, 1, '只改变自己的列表'),
              act('模拟保存失败', {}, 3, '没有保存成功，保持原来的显示', 'plain'))) +
          (me === '周澄' ? act('通过续住材料', { done: true }, 2, '全团已补齐这晚住宿') : fine('切到领队周澄，可以通过续住材料。'))) + advice;
    });

  point('CHK-01', '一起列行李单', '选准备类别|填写名称和备注|添加到团队清单|按添加者管理项目',
    '分组清单|填写新项目|手动项已保存|内容或删除受限', '小闻不能删夏青的项目，具体证件号码也不能写进共享备注。', (s, ui) => {
      const { pick, panel, row, field, get, esc, act, change, btn, tag } = controls(s, ui);
      const me = s.me || '夏青', group = s.group || '物品';
      const items = s.items || [{ name: '薄外套', owner: '夏青', memo: '海边风大', group: '物品' },
        { name: '转换插头', owner: '建议', group: '物品' }, { name: '核对出行证件', owner: '周澄', group: '证件' },
        { name: '下载车票', owner: '小闻', group: '预订' }];
      return pick('me', people, me, v => change({ me: v, add: false }, 0, `${v}的清单视角`)) +
        pick('group', ['证件', '预订', '物品'], group, v => change({ group: v, add: false }, 0, `查看${v}`)) +
        panel(`墨尔本假期 · ${group}`, items.map(item => {
          if (item.group !== group) return '';
          const allowed = me === '周澄' || me === item.owner;
          return row(esc(item.name), tag(item.owner)) + (item.memo ? fine(esc(item.memo)) : '') +
            (allowed ? act('删除此项', { items: items.filter(x => x !== item) }, 2, '已从本行程删除', 'plain') :
              act('谁能删除？', {}, 3, '只有添加者和本行程领队可删除', 'plain'));
        }).join('') || fine('还没有这一类准备项')) +
        (s.add ? panel(`添加${group}`, field('名称', 'name', '折叠伞') + field('备注 · 全团可见', 'memo') +
          fine('只写准备事项，不写证件号码或具体证件资料。') + btn('加入清单', () => {
            const name = get('name').trim(), memo = get('memo').trim();
            if (!name || /\d{5}|证件号|护照号|出生日期|有效期[:：]/i.test(name + memo)) return ui.go(3, '请填名称，并去掉具体证件资料');
            change({ items: [...items, { name, memo, owner: me, group }], add: false }, 2, '已单独添加，同名项未合并');
          })) : act('＋ 添加准备项', { add: true }, 1, '可选填一条共享备注')) +
        act('重新整理建议', {}, 2, '没有新建议，已有项目与备注未改动', 'soft');
    });

  point('CHK-02', '我准备好了', '查看参与人数|确认自己的准备状态|保存并核对人数|重试或同步新日程',
    '一人已准备|等待本人确认|人数已同步|提交未生效', '模拟断网提交，回到上次确认的勾选，重试相同值不多算人。', (s, ui) => {
      const { pick, panel, change, act, row, note } = controls(s, ui);
      const me = s.me || '夏青', ready = s.ready || ['周澄'];
      const checked = ready.includes(me);
      return hero('备好转换插头', `3 人里 ${ready.length} 人已准备`) +
        pick('me', people, me, v => change({ me: v, editing: false }, 0, `现在是${v}本人`)) +
        panel('我的状态', row(me, checked ? '✓ 已准备' : '还未准备') +
          (!s.editing ? act(checked ? '改为未准备' : '我准备好了', { editing: true }, 1, '确认修改自己的状态？') :
            actions(act(checked ? '确认未准备' : '确认已准备', {
              ready: checked ? ready.filter(x => x !== me) : [...ready, me], editing: false, saved: true,
            }, 2, '按参与账号更新人数'), act('提交时断网', { editing: false }, 3, '未保存，恢复到上次确认状态', 'soft')))) +
        fine('3 个参与账号 · 另有 1 套保管身份，不计人数。') +
        (s.saved ? act('重试上次保存', {}, 2, '相同状态已保存，人数不变', 'plain') : '') +
        (s.synced ? note('接机改到 10:30，准备状态已保留。') : act('同步接机时间改动', { synced: true }, 2, '日程更新不重置勾选', 'soft'));
    });

  point('SCN-01', '适合这趟旅行的提醒', '查看已知材料|补充同行情况|对照场景依据|把事项移到清单',
    '仅按订单识别|多种场景并存|清单接手提醒|信息不足不推断', '只有一条含糊描述时，不猜同行年龄，也不生成对应事项。', (s, ui) => {
      const { panel, row, act, tag, note } = controls(s, ui);
      const evidence = { 亲子: '小闻说会带宝宝', 长者: '周澄说有长者同行', 度假: '夏青说以海边度假为主' };
      return panel('墨尔本假期 · 为什么看到这些？', row('上海 → 墨尔本 → 吉朗', '出境 · 多城') + row('已确认租车单', '自驾') +
        Object.keys(evidence).filter(k => s[k]).map(k => row(evidence[k], tag(k))).join('')) +
        panel('补充同行情况 · 可多选', actions(...Object.keys(evidence).map(k =>
          act(`${s[k] ? '✓ ' : '＋ '}${k}`, { [k]: !s[k] }, 1, `已更新${k}依据`, s[k] ? 'primary' : 'soft'))) +
          act('只知道「全家一起去」', { 亲子: false, 长者: false }, 3, '年龄情况还不清楚，仅保留有依据的场景', 'plain')) +
        (s.list ? panel('准备清单 · 物品', row('转换插头', '已列入')) + note('提示里不再重复这件事。') :
          panel('出境提醒', row('转换插头', '可提前备好') + act('放进准备清单', { list: true }, 2, '已从提示移入清单'))) + advice;
    });

  point('SCN-02', '同行照应', '选择同行场景|对照当地时间和订单|补充确认信息|查看仍需留意的事项',
    '各项依据可查|场景提醒展开|已确认的事项收起|时间或数量未达条件', '把出发改到 07:00、游览减为三站，收起早出发与站点偏多提示。', (s, ui) => {
      const { pick, change, panel, act, note, row } = controls(s, ui);
      const kind = s.kind || '亲子';
      const cases = {
        亲子: ['租车、酒店和机票', ['租车单未写儿童座椅', '酒店未写婴儿床', '机票未写婴儿车托运'], '补上三份确认说明'],
        长者: [s.light ? '07:00 出发 · 3 站' : '06:45 出发 · 4 站', [...(s.light ? [] : ['出发早于当地 07:00', '当天有 4 个不同游览站点']),
          '过夜航班 09:10 到，上午 11:00 还要看展，可留点休息时间'], '把展览挪到下午，改为 08:00 出发、3 站'],
        度假: ['酒店已含餐 · 夏青提过浮潜', ['浮潜还没见到确认单'], '加入浮潜确认单'],
        自驾: ['墨尔本取车 · 出境租车', ['还车时间和地点还没定'], '补齐 01/04 12:00 机场还车'],
      };
      const [basis, hints, label] = cases[kind];
      return pick('kind', Object.keys(cases), kind, v => change({ kind: v }, 1, `按${v}安排对照`)) +
        panel(`${kind} · ${s[kind] ? '已调整' : basis}`, (s[kind] ? row('已确认', label) :
          hints.map(noteText => note(noteText)).join('') + act(label, { [kind]: true }, 2, '已收起对应提醒')) +
          (kind === '自驾' ? note('出境自驾，可自行向租车方核对证件要求。') : '')) +
        act('试试 07:00 出发、只逛 3 站', { kind: '长者', light: true, 长者: false }, 3, '只剩过夜抵达后的上午游览提醒', 'soft') + advice;
    });

  point('SCN-03', '出发前再看一眼', '切换境内外行程|浏览全部提示|查看入境日一般说明|带着提示继续看地图',
    '出境准备提示|一般说明已展开|地图照常可看|境内不展示入境内容', '切换到境内多城，只剩一条两城交通缺口，地图仍可打开。', (s, ui) => {
      const { pick, panel, act, change, note, row } = controls(s, ui);
      return pick('scope', ['出境', '境内'], s.home ? '境内' : '出境', v => change({ home: v === '境内', guide: false, map: false },
        v === '境内' ? 3 : 0, '按当前行程重新整理')) +
        panel(s.home ? '上海 → 杭州 · 1 条' : '墨尔本假期 · 3 条', s.home ? note('上海到杭州还没有城际交通。') :
          row('出发前', '准备上网方式') + row('出发前', '核对随身证件') + note('墨尔本到吉朗还没有城际交通。') +
          act('01/01 入境日说明', { guide: true }, 1, '仅展示一般说明', 'soft')) +
        (s.guide ? panel('一般说明', '到达后按现场指引办理，具体要求以官方为准。') : '') +
        (s.map ? (s.home ? panel('杭州 · 目的地示意', '<svg viewBox="0 0 300 92" width="100%"><rect width="300" height="92" fill="#e7f0de"/><ellipse cx="85" cy="45" rx="65" ry="39" fill="#9dd9de"/><path d="M152 0V92M0 78H300" stroke="white" stroke-width="6"/><text x="160" y="52" fill="#14634c">● 湖滨</text></svg>') : street([0, 1], 1)) :
          act('继续看地图', { map: true }, 2, '待办不影响浏览')) + advice;
    });

  point('SRV-04', '为地址补上位置', '查看待定位地址|按地点查找|核对位置来源|更正地址后再查',
    '地址尚无坐标|正在匹配地点|已采用可靠位置|旧结果或多义结果未采用', '查找中更正地址，迟到的旧位置不会覆盖新地址。', (s, ui) => {
      const { panel, pick, change, act, note, row } = controls(s, ui);
      const places = { 墨尔本: ['州立图书馆', '328 Swanston St', 'WGS84'], 上海: ['虹桥站', '申贵路', 'GCJ-02'] };
      const city = s.city || '墨尔本', [name, address, system] = places[city];
      return pick('city', Object.keys(places), city, v => change({ city: v, found: false, pending: false, changed: false }, 0, '仅使用地点字段')) +
        panel(s.changed ? `${name} · 正门` : name, row('地址', address + (s.changed ? ' · 正门入口' : '')) +
          (s.found ? row('位置来源', `已核准地点库 · ${system}`) + (city === '墨尔本' ? street([3], 3) : note('虹桥站已标记')) : note('暂无位置'))) +
        (s.pending ? panel('正在核对地点', actions(act('返回唯一匹配', { found: true, pending: false }, 2, '地址未变，已补上位置'),
          act('返回多个同名地点', { pending: false }, 3, '无法确定是哪一个，保留文字地址', 'soft'),
          !s.changed ? act('改为正门 · 旧结果随后到达', { changed: true, pending: false }, 3, '地址已更正，忽略旧结果', 'plain') : '')) :
          act(s.found ? '重新匹配' : '尝试补全位置', { pending: true, found: false }, 1, '同一地址只查找一次')) +
        fine('离线演示 · 仅按公共地点和地址匹配，不发送旅客信息。');
    });

  point('SRV-07', '先看上次的行程', '打开上次浏览的日期|发起 4G 刷新|同步日程清单与提示|核对上次成功时间',
    '缓存内容先显示|刷新中仍可读|整页同步完成|刷新超时保留旧版', '刷新超时后保留旧时间与内容，重试成功才切到新版本。', (s, ui) => {
      const { panel, row, act, note, pick, change } = controls(s, ui);
      const day = s.day || '01/01';
      return hero(s.pending ? '正在刷新…' : s.fresh ? '已同步 · 10:26' : '上次加载 · 09:40', '墨尔本假期 · 4G 情景演示') +
        pick('day', ['01/01', '01/02'], day, v => change({ day: v }, 1, '刷新期间也能切日')) +
        panel(day, row(day === '01/01' ? '接机' : '看展', day === '01/01' ? s.fresh ? '10:30' : '待安排' : '14:00') +
          row('车票已准备', s.fresh ? '2 / 3' : '1 / 3') + row('全程提示', s.fresh ? '0 条' : '1 条 · 接机')) +
        (s.pending ? actions(act('收到完整更新', { fresh: true, pending: false }, 2, '整页已替换，保留所选日期'),
          act('刷新超时', { pending: false, failed: true }, 3, '仍是 09:40 的内容', 'soft')) :
          s.fresh ? act('较早的请求现在才返回', {}, 3, '忽略旧响应，仍显示 10:26 的内容', 'plain') :
            (s.failed ? note('刷新未完成，可再试一次。') : '') + act(s.failed ? '重试刷新' : '刷新行程', { pending: true }, 1, '保留上次成功内容')) +
        fine('体验目标 · 有缓存 1 秒内可读，4G 刷新 2 秒内完成。此处不是实测。');
    });

  point('SRV-08', '行程还能放多少', '选择容量项目|预览新增影响|尝试保存|调整到可用范围',
    '当前占用可查|新增待复核|在限额内保存|超限整项未写入', '酒店跨过已满的 01/03，整笔不写入，01/02 仍是 39 项。', (s, ui) => {
      const { panel, pick, change, act, row, note } = controls(s, ui);
      const limits = {
        每天: ['01/02 · 39 项，01/03 · 40 项', '加一晚跨日酒店', '01/03 已达每天 40 项，酒店仍在待核对。', '改加 01/02 单日午餐', '01/02、01/03 均为 40 项'],
        团员: ['49 / 50 人', '再加入 2 人', '团员最多 50 人，目前还可加入 1 人。', '只加入 1 人', '50 / 50 人'],
        天数: ['含首尾共 59 天', '加入第 61 天的项目', '总跨度会超过 60 天，原日期不变。', '改至第 60 天', '跨度 60 天 · 领队设定未改'],
        保管身份: ['我的账号 · 29 套', '另存 2 套身份', '每个账号最多 30 套保管身份，不占团员名额。', '仅保存 1 套', '我的账号 · 30 套'],
      };
      const key = s.key || '每天', [now, add, warning, adjust, after] = limits[key];
      return pick('key', Object.keys(limits), key, v => change({ key: v, preview: false, blocked: false }, 0, `检查${v}上限`)) +
        panel(key === '保管身份' ? '个人证件夹' : '墨尔本假期', row('当前', s[key] ? after : now)) +
        (s[key] ? note('已保存，其余安排没有变化。') : !s.preview ? act(add, { preview: true }, 1, '保存前再次核对余量') :
          panel(add, (s.blocked ? note(warning) : act('确认保存', { blocked: true }, 3, warning)) +
            act(adjust, { [key]: true }, 2, after, 'soft')));
    });

  point('SRV-09', '没网也能翻看', '断网打开已存副本|切换只读内容|重连校验访问权|恢复浏览或清除副本',
    '离线副本可读|重连先验权|访问已恢复|无副本或已移出', '换号不带走副本，重连发现移出时清除旧内容，不退回缓存。', (s, ui) => {
      const { panel, pick, change, act, row, note } = controls(s, ui);
      if (s.removed) return note('已移出墨尔本假期，本机的这份副本已清除。');
      if (s.empty) return hero('离线 · 暂无可用副本', '小闻 · 联网后才能加载自己的行程') + act('联网重试', { checking: true, empty: false }, 1, '正在核对小闻的权限');
      if (s.checking) return panel('正在核对访问权限', actions(act('确认仍可访问', { online: true, checking: false }, 2, '已恢复本人视图'),
        act('收到移出通知', { removed: true }, 3, '已清除旧副本', 'soft')));
      const tab = s.tab || '行程';
      return hero(s.online ? '已联网 · 访问正常' : '离线 · 显示 12/14 09:40 的版本', `墨尔本假期 · ${s.user || '夏青'}`) +
        pick('tab', ['行程', '清单', '指南'], tab, v => change({ tab: v }, 0, `查看${v}`)) +
        panel(tab, tab === '行程' ? row('01/01 15:00', '河岸旅店 · 8 River Walk') + (!s.online ? note('地图暂不可用，地址仍可读。') : '') :
          tab === '指南' ? '一般说明 · 按到达大厅现场指引办理。可以把本人看到的入境卡和行程文本存成图片或 PDF，证件原件不能离线。' :
            row('薄外套', s.ready ? '已准备' : '未准备') + act('我准备好了', { ready: true }, 2, '已在线保存', 'soft', !s.online || s.ready)) +
        (!s.online ? fine('只读 · 不能勾选、通过改动或收起提示，不会排队补写。') +
          actions(act('恢复联网', { checking: true }, 1, '先检查权限'), act('断网换到小闻', { user: '小闻', empty: true }, 3, '已清除上一个账号的副本', 'plain')) :
          act('再次断网', { online: false }, 0, '只读浏览'));
    });

  point('SRV-10', '回到小程序', '回到前台检查版本|查看顶部更新提示|手动刷新内容|对照清单与行程版本',
    '上次浏览的位置|发现更新未替换|已应用所选更新|访问范围缩小', '子行程权限收回时立即移除相应项目和地图点，无需等待刷新。', (s, ui) => {
      const { panel, act, row, note } = controls(s, ui);
      const list = s.pending === '清单';
      return (s.pending ? panel('行程有更新', `本次变化：${s.pending}` + actions(act('刷新', {
        pending: '', checked: s.checked || list, updated: s.updated || !list,
      }, 2, list ? '仅清单变化，行程仍是原版本' : '已换成新的接机时间'), act('稍后再看', { pending: '' }, 0, '继续显示原内容', 'plain'))) : '') +
        panel('01/01 · 墨尔本', row(`行程 V${s.updated ? 2 : 1}`, s.updated ? '10:30 接机' : '10:00 接机') +
          row(`清单 R${s.checked ? 2 : 1}`, s.checked ? '2 人已准备' : '1 人已准备') +
          (s.revoked ? note('访问范围已变更，仅显示主行程。') : row('17:30 · 子行程', '联邦广场')) +
          street(s.revoked ? [0] : [0, 2], 0)) +
        (!s.pending ? actions(!s.updated ? act('回到前台 · 接机改时', { pending: '接机时间' }, 1, '点击刷新才会替换') : '',
          !s.checked ? act('回到前台 · 仅清单变化', { pending: '清单' }, 1, '清单有更新', 'soft') : '') : '') +
        (!s.revoked ? act('子行程访问权收回', { revoked: true }, 3, '已同步移除失权内容和标记', 'plain') : '');
    });

  point('SRV-11', '我的微信能用吗', '选择手机系统|核对微信基础库|打开海外地点|查看设备支持结果',
    '平台待核对|已达最低版本|地图选择可用|需升级或手抄地址', '低于 3.0.0 提示升级微信；版本达标也不保证海外地图可唤起。', (s, ui) => {
      const { panel, pick, change, act, row, note } = controls(s, ui);
      const os = s.os || 'iOS';
      return hero(`${os} 微信`, '支持 iOS 和安卓 · 基础库最低 3.0.0') +
        pick('os', ['iOS', '安卓'], os, v => change({ os: v, version: '', result: '' }, 0, `切换到${v}微信`)) +
        panel('选择演示环境', pick('version', ['2.32.2', '3.0.0', '当前版'], s.version || '', v =>
          change({ version: v, result: '' }, v === '2.32.2' ? 3 : 1, v === '2.32.2' ? '当前版本过低' : '基础库符合要求'))) +
        (!s.version ? fine('选一个基础库版本，看看设备支持情况。') : s.version === '2.32.2' ?
          note('微信版本较低，升级后再打开墨尔本假期。') +
          act('模拟升级到最低支持版', { version: '3.0.0' }, 1, '现在可以打开行程') :
          panel('墨尔本机场 · 海外', row('地址', 'Airport Dr, Melbourne Airport') +
            actions(act('模拟返回应用列表', { result: '微信可选择地图应用，尚未开始导航。' }, 2, '已收到选择列表'),
              act('模拟海外唤起失败', { result: '设备未能打开地图，可手抄上方地址。' }, 3, '地图不可用，保留地址', 'soft')) +
            (s.result ? note(s.result) : ''))) + fine('离线演示不代表设备检测结果，海外地图以真机验收为准。');
    });
})();
