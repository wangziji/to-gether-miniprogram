(() => {
  const hero = (title, subtitle) => `<section class="hero"><h2>${title}</h2><p>${subtitle}</p></section>`;
  const fine = text => `<p class="fine">${text}</p>`;
  const actions = (...items) => `<div class="actions">${items.join('')}</div>`;
  const family = ['夏青', '小闻'];
  const toggle = (list, item) => list.includes(item) ? list.filter(x => x !== item) : [...list, item];
  const names = list => list?.join('、') || '未选用';
  const trip = '墨尔本假期';
  const passport = 'DEMO-MEL';
  function controls(s, ui) {
    const change = (patch, index, message) => {
      Object.assign(s, patch);
      ui.go(index, message);
    };
    const button = (label, patch, index, message, kind = 'primary', disabled = false) =>
      ui.btn(label, () => change(patch, index, message), kind, disabled);
    const choose = (key, items, current, patch = {}) =>
      ui.pick(key, items, current, value => change({ ...patch, [key]: value }, 1, `当前选择：${value}`));
    return { ...ui, change, button, choose };
  }

  point('D-08', '微信身份与插件', '进入我的账号|查看插件申请|限定只读范围|检查代写结果',
    '微信已识别|等待二次授权|只读授权有效|写入被拒绝', '拒绝 OAuth 或尝试超范围写入，原微信账号与行程均不受影响。', (s, ui) => {
      const { panel, row, button, note } = controls(s, ui);
      return hero('周澄 · 微信已登录', '手机号已绑定到此账号 · 不用于插件登录') +
        panel('WorkBuddy', row(trip, '团员 · 可提议修改') + row('插件权限', s.read ? '仅查看日程' : '尚未授权') +
          (s.read ? actions(button('尝试代改航班', {}, 3, '只读授权不能提出修改，航班未变。', 'soft'),
            button('撤销访问', { read: false }, 2, '插件已断开，微信会话仍有效。', 'danger')) :
            s.ask ? note('仅授权查看这次行程。不含证件、住址，不能超过你的团员权限。') +
              actions(button('仅允许读取', { read: true, ask: false }, 2, '可读取墨尔本假期的日程。'),
                button('拒绝', { ask: false }, 3, '未连接插件，仍可在微信查看行程。', 'plain')) :
              button('查看授权申请', { ask: true }, 1, '请单独确认此次 OAuth 申请。')));
    });

  point('D-09', '我的保管夹', '打开账号证件夹|切换本次角色|选夏青同行|核对未选资料',
    '两套私有资料|核对角色|夏青已选用|观察身份受限', '切到亲友后仍能查看自己的保管夹，不能把资料带入观察行程。', (s, ui) => {
      const { panel, row, choose, button, note } = controls(s, ui);
      const role = s.role || '团员';
      return hero('我的证件 · 2 / 30', '周澄的保管夹 · 仅自己可见') +
        panel('已核验', row('夏青', '受托保管') + row('小闻', '监护人保管')) +
        panel(trip, choose('role', ['领队', '团员', '亲友'], role, { used: false }) +
          (role === '亲友' ? button('查看观察范围', {}, 3, '亲友只能看获准的时间线与地图，不能选人。', 'soft') :
            s.used ? note('夏青已选入。小闻的资料仍只在账号里。') +
              button('取消夏青同行', { used: false }, 1, '保管夹仍有两套资料。', 'plain') :
              button('本次只带夏青', { used: true }, 2, '已为这次行程选用夏青的资料。')));
    });

  point('D-10', '只参加大洋路', '进入子行程|确认参与范围|为小闻选用|核对主行程',
    '仅大洋路团员|子行程待确认|仅子行程引用|主行程不可进入', '尝试同步到主行程时，未加入者与保管身份均不会进入主行程。', (s, ui) => {
      const { row, panel, button, tag } = controls(s, ui);
      return hero('大洋路两日游', '墨尔本假期 › 子行程 · 跨境抵达后出发') +
        panel('我的参与范围', row('周澄', '仅参加子行程') + row('团员名单', '2 人') +
          row('本次同行人', s.link ? '小闻 · 仅本次' : '未选') +
          (s.link ? tag('子行程入境指南已生成') : s.ready ?
            button('确认选入小闻', { link: true }, 2, '仅大洋路有这份指南，团员仍为 2 人。') :
            button('选择子行程资料', { ready: true }, 1, '可选小闻 · 已核验监护授权。'))) +
        panel('主行程', row(trip, '未加入') + button('尝试同步到主行程', {}, 3, '没有主行程权限，周澄和小闻均未加入。', 'soft'));
    });

  point('D-11', '谁能看到证件', '选择查看身份|打开入境资料|核对可见内容|检查混合附件',
    '资料未展开|等待身份校验|私密资料可读|仅保留安全内容', '默认不共享。团员可把选定字段给指定成员，行程结束后对方不能再看；原件仍不共享。', (s, ui) => {
      const { panel, choose, button, row, note } = controls(s, ui);
      const role = s.role || '本人';
      const valid = ['本人', '授权保管者'].includes(role);
      return panel('以谁的身份打开？', choose('role', ['本人', '授权保管者', '领队', '团员', '亲友', '插件'], role, { open: false })) +
        panel('墨尔本 · 入境资料', s.open && valid ? row('护照示例', passport) + row('有效期', '2031-08-09') :
          button('查看预填', { open: valid }, valid ? 2 : 3, valid ? '已核对证件与行程授权。' : '没有访问权限，不显示部分号码。')) +
        panel('转发件 · 确认单', note('附件包含无法分离的证件图像。') +
          button('查看共享版', { open: false }, 3, '无法安全遮除机读区和图像，未生成共享版。', 'plain'));
    });

  point('D-12', '两趟旅行，一份证件', '打开账号护照|核对两趟引用|清理已到期行程|尝试恢复旧指南',
    '账号持续保管|核对清理范围|仅旧引用清除|旧指南不可恢复', '注销、撤回和连续 5 年未登录会清理账号证件。行程到期只删引用，不删仍在授权期内的护照。', (s, ui) => {
      const { panel, row, note, button } = controls(s, ui);
      return hero('周澄的护照', '保存在账号 · 用途存续且授权有效') +
        panel('使用记录', row(trip, s.clear ? '指南和引用已删除' : '返程后第 30 天') + row('悉尼跨年', '仍在使用') +
          (s.clear ? button('改晚返程日，再打开', {}, 3, '旧指南已清理，不能从账号重新填回。', 'soft') :
            s.review ? note('仅清理墨尔本。没有返程日时，从最后有效保存起算 180 天。') +
              button('演示到期清理', { clear: true }, 2, '账号护照和悉尼跨年的引用都在。') :
              button('查看清理明细', { review: true }, 1, '证件到期本身不会删除账号资料。')));
    });

  point('D-13', '行前证件提醒', '打开证件页|选入过期护照|查看主领队待办|对比其他人视角',
    '护照已过期|等待选用|主领队收到待办|没有该待办', '子行程领队、其他团员和亲友没有此提示，主领队也看不到持有人。', (s, ui) => {
      const { panel, row, tag, button, pick, change, note } = controls(s, ui);
      const role = s.role || '本人';
      return hero(trip, '出发前 · 提醒中心') +
        (s.used ? pick('role', ['本人', '主领队', '子领队', '团员', '亲友'], role, v =>
          change({ role: v }, ['主领队', '本人'].includes(v) ? 2 : 3, `正在预览${v}的提醒。`)) : '') +
        (role === '本人' ? panel('我的护照', tag('已过期') + row('有效期至', '2025-06-01') +
          (s.used ? note('指南已生成 · 已过期，请核对出行要求。') : s.ask ?
            button('继续生成指南', { used: true, role: '主领队' }, 2, '已选用，以下是主领队收到的全部内容。') :
            button('选入主行程', { ask: true }, 1, '仍可选用，指南不代表证件有效。'))) :
          panel('主行程提醒', role === '主领队' ? tag('证件待更新') : fine('暂无待办')));
    });

  point('ACC-01', '回到我的行程', '从微信冷启动|自动识别微信身份|进入原账号|并行重试打开',
    '微信入口|会话识别中|唯一账号已就绪|会话暂不可用', '微信凭据失效时可重试，多次打开只建立一个账号，不出现登录表单。', (s, ui) => {
      const { panel, button, row, note } = controls(s, ui);
      return hero(s.ready ? '你好，周澄' : '一起出发', s.ready ? '我的旅行 · 微信账号 01' : '从微信打开，自动识别此设备上的微信身份') +
        (s.ready ? panel(trip, row('12 月 21 日', '抵达墨尔本') + button('同时再次打开两次', {}, 2, '两次均回到账号 01，账号总数仍为 1。', 'soft')) :
          s.busy ? panel('正在打开小程序', fine('微信正在确认当前会话…') +
            actions(button('模拟微信响应', { ready: true }, 2, '已识别周澄，自动进入首页。'),
              button('模拟凭据失效', { busy: false, failed: true }, 3, '微信暂不可用，请稍后重试。', 'plain'))) :
            panel('最近使用', (s.failed ? note('未能建立会话，没有新建账号。') : '') +
              button(s.failed ? '重新打开' : '打开小程序', { busy: true }, 1, '正在识别微信身份。')));
    });

  point('ACC-02', '绑定微信手机号', '查看当前账号|唤起微信组件|验证并绑定|检查重复凭据',
    '手机号未绑定|微信等待确认|已绑定当前账号|验证未通过', '拒绝、过期或重复使用验证凭据都不会覆盖现有绑定或合并账号。', (s, ui) => {
      const { panel, button, row, note } = controls(s, ui);
      return panel('账号与安全', row('微信身份', '周澄 · 01') + row('手机号', s.bound ? '演示号码 A' : '未绑定') +
        button(s.bound ? '更换手机号' : '绑定手机号', { ask: true }, 1, '请在微信组件内确认。', 'primary', s.ask)) +
        (s.ask ? panel('微信 · 手机号授权', note('仅用于验证并绑定当前账号。演示不会读取设备号码。') +
          button('允许并验证', { ask: false, bound: true }, 2, '验证通过，仍为周澄的账号 01。') +
          actions(button('拒绝', { ask: false }, 3, '已取消，仍可浏览墨尔本假期。', 'plain'),
            button('凭据过期', { ask: false }, 3, '验证已超时，请重新唤起微信。', 'soft'))) :
          s.bound ? button('再次提交上次凭据', {}, 3, '凭据已使用，绑定未变。', 'plain') : fine('不绑定也可建团或加入旅行。'));
    });

  point('ACC-03', '我的常用资料', '填写可选资料|保存并打开表格|比对居住与住宿|移除首晚酒店',
    '资料可留空|资料仅自己可见|按表格用途取值|住宿仍有缺口', '移除首晚酒店只提示补住宿，不会把常用地址当成目的地酒店。', (s, ui) => {
      const { panel, field, get, btn, button, row, esc, change } = controls(s, ui);
      return panel('个人资料 · 均可选填', field('性别', 'gender', s.gender || '') + field('年龄', 'age', s.age || '', 'number') +
        field('常用地址 · 请用虚构示例', 'home', s.home ?? '示例城晴街') + row('我的证件', '身份证、护照 · 单独管理') +
        actions(btn('保存资料', () => {
          const age = get('age').trim();
          if (age && !/^\d{1,3}$/.test(age)) return ui.go(3, '请填非负整数年龄，或留空。');
          change({ age, gender: get('gender'), home: get('home').trim(), saved: true, form: false }, 1, '资料已保存，同行者不可见。');
        }), button('清空资料', { age: '', gender: '', home: '', form: false, saved: true }, 1, '资料已清空，不影响行程。', 'plain'))) +
        (s.saved ? s.form ? panel('入境表 · 本人预览', row('要求居住地址', esc(s.home || '待填写')) +
          row('首晚住宿', s.missing ? '待补充' : '河畔酒店') + button(s.missing ? '恢复酒店' : '移除首晚酒店',
            { missing: !s.missing }, s.missing ? 2 : 3, s.missing ? '住宿已补齐。' : '仍缺住宿，不使用常用地址补位。', 'soft')) :
          button('查看要求居住地址的表格', { form: true }, 2, '仅为本人填入对应字段。') : '');
    });

  point('ACC-04', '验证发件邮箱', '输入新发件地址|收取演示验证码|验证唯一性并换绑|核对旧地址资格',
    '原邮箱有效|新地址待验证|唯一发件地址已更新|换绑未生效', '验证码不正确或邮箱被并发占用时，仍用原地址核对发件人，不透露占用者。', (s, ui) => {
      const { panel, row, field, get, btn, button, esc, change } = controls(s, ui);
      const current = s.current || 'old@example.invalid';
      return panel('唯一有效发件人', row('已绑定', esc(current)) + fine('仅核对转发件，不读取你的收件箱。') +
        (s.old ? row('上一地址', '已失去投递资格') : '')) +
        (s.pending ? panel('验证码已发送', fine(esc(s.pending)) + field('演示码 062814', 'code') +
          btn('验证并换绑', () => {
            if (get('code').trim() !== '062814') return ui.go(3, '验证码不正确，原邮箱仍有效。');
            change({ old: current, current: s.pending, pending: '' }, 2, '新邮箱已生效，旧地址不能再投递。');
          }) + actions(button('模拟同时被占用', { pending: '' }, 3, '邮箱不可用，请换一个地址。', 'soft'),
            button('验证码过期', { pending: '' }, 3, '请重新获取验证码。', 'plain'))) :
          panel('更换绑定', field('新邮箱', 'mail', s.old || 'new@example.invalid', 'email') +
            btn('发送验证码', () => {
              const mail = get('mail').trim().toLowerCase();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || mail === current) return ui.go(3, '请填写不同的有效邮箱。');
              change({ pending: mail }, 1, '演示验证码已就绪，尚未换绑。');
            })));
    });

  const preferences = {
    交通: '飞机 高铁 自驾 徒步 骑行 游轮',
    住宿: '经济 高档 特色民宿 度假酒店 高层 海景 亲子 滑雪 含早餐',
    饮食: '口味 素食 健身餐 高档餐厅 特色美食 快餐',
    游玩: '博物馆 名胜古迹 艺术馆 自然风光 热门打卡 户外 休闲娱乐 购物'
  };
  point('ACC-05', '旅行偏好', '切换偏好分类|点选多项|保存私人偏好|修改或放弃草稿',
    '尚未设置|多项待保存|偏好已保存|改动已放弃', '放弃未保存的选择会还原上次偏好，清空保存也不影响加入旅行。', (s, ui) => {
      const { panel, button, choose } = controls(s, ui);
      const group = s.group || '交通';
      const draft = s.draft || [];
      return hero('旅行时，我喜欢…', '只用于给你建议 · 不公开他人的选择') +
        choose('group', Object.keys(preferences), group) +
        panel(`${group} · 可多选`, actions(...preferences[group].split(' ').map(item => button(
          draft.includes(item) ? `✓ ${item}` : item, { draft: toggle(draft, item) }, 1, '可以继续跨分类选择。', draft.includes(item) ? 'primary' : 'soft')))) +
        panel(`已选 ${draft.length} 项`, fine(draft.join(' · ') || '暂无偏好') +
          button('保存偏好', { saved: draft }, 2, draft.length ? '已保存，可随时修改。' : '已清空旅行偏好。') +
          actions(button('全部清空', { draft: [] }, 1, '保存后清空生效。', 'plain'),
            button('放弃修改', { draft: s.saved || [] }, 3, '已还原上次保存的选择。', 'plain')));
    });

  point('ACC-06', '用到时再授权', '浏览已加入行程|触发首次使用|回应微信提示|回到行程继续浏览',
    '未请求授权|微信隐私提示|单项操作完成|本次动作取消', '拒绝复制只关闭本次复制，不影响昵称或手机号的选择，也不挡住日程。', (s, ui) => {
      const { panel, row, button, note } = controls(s, ui);
      const uses = { 昵称: '在团队里显示周澄', 手机号: '验证并绑定当前账号', 复制: '将酒店名写入系统剪贴板' };
      const granted = s.granted || [];
      return hero(trip, '12 月 21 日 · 抵达日') + panel('今天', row('16:00', '河畔酒店入住') +
        actions(...Object.keys(uses).map(k => granted.includes(k) ?
          button(`再次使用${k}`, {}, 2, `已模拟：${uses[k]}。`, 'soft') :
          button(`使用${k}`, { ask: k }, 1, '首次使用，请选择是否允许。', 'soft', !!s.ask)))) +
        (s.ask ? panel(`微信隐私保护 · ${s.ask}`, note(`${uses[s.ask]}。此项同意不含证件处理。`) +
          actions(button('允许本项', { granted: [...granted, s.ask], ask: '' }, 2, `已模拟：${uses[s.ask]}。`),
            button('暂不允许', { ask: '' }, 3, `已取消${s.ask}操作。`, 'plain'))) : '') +
        button('查看下一天', { tomorrow: true, ask: '' }, 2, '已打开可见日程。', 'plain') +
        (s.tomorrow ? panel('12 月 22 日', row('10:00', '维多利亚州立图书馆')) : '');
    });

  point('DOC-01', '新增保管身份', '选定证件对象|核验授权并同意用途|手填或识别后校对|确认保存必要字段',
    '证件库未启用|核验与校对中|确认字段已保存|无法受理或任务失效', '没有监护人同意不能上传；撤回后迟到的识别结果不落库，第 31 套也不能保存。', (s, ui) => {
      const { panel, row, button, choose, field, btn, get, change, note, esc } = controls(s, ui);
      const who = s.who || '夏青';
      const doc = s.doc || '护照';
      const proof = { 周澄: '本人身份', 夏青: '成年人本人委托范围', 小闻: '中国大陆未满 14 周岁 · 专门告知及父母或其他监护人资格与同意' }[who];
      if (s.saved) return hero(`${who} · ${doc}`, '仅在账号保管，不按姓名认领或增加团员') +
        panel('确认资料', row('演示编号', esc(s.number)) + row('有效期', esc(s.date)) + row('原件', s.keep ? '已单独保留' : '未长期保存') +
          (s.keep ? button('仅删除原件', { keep: false }, 2, '原件入口已失效，确认字段保留。', 'danger') : '') +
          button('演示添加第 31 套', {}, 3, '保管身份已满，最多 30 套。', 'soft'));
      if (s.revoked) return panel('识别任务已关闭', note('临时原件与中间结果排队删除。') +
        button('模拟识别结果迟到', {}, 3, '授权已撤回，结果未接收。', 'soft') +
        button('重新核验', { revoked: false }, 1, '请重新确认用途。'));
      if (!s.ok) return panel('我的 → 证件', choose('who', ['周澄', ...family], who, { verified: false }) +
        fine(proof) + note('仅用于保管和入境预填，不留核验原件。亲属关系不能代替授权。') +
        (s.verified ? button('单独同意保管与预填', { ok: true }, 1, '授权限此人、此用途。') :
          button('模拟核验通过', { verified: true }, 1, `已核验：${proof}。`)) +
        button('未经核验尝试上传', {}, 3, '核验及用途授权未全部完成，不可上传。', 'soft') +
        button('跳过证件库', { verified: false, skip: true }, 3, '不启用证件库，仍可建团和加入。', 'plain')) +
        (s.skip ? panel(trip, row('普通行程', '可浏览')) : '');
      if (!s.mode) return panel(`${who} · 录入方式`, choose('doc', ['护照', '身份证'], doc) +
        button('手工录入', { mode: '手填' }, 1, '仅填需要的字段。') +
        note('专用 OCR 临时处理样图，不做人脸识别，不交给通用模型或训练。') +
        button('同意专用识别并上传样图', { mode: '识别' }, 1, '临时样图已提交。', 'soft') +
        button('模拟识别失败', {}, 3, '未覆盖旧证件，可重试、手填或放弃。', 'plain'));
      return panel(`${who} · ${doc} · ${s.mode}校对`, field('编号 · 仅限虚构示例', 'number', s.mode === '识别' ? 'DEMO-01' : '') +
        field(s.mode === '识别' ? '有效期 · 未识别，请补充' : '有效期', 'date', '', 'date') +
        btn('确认并保存字段', () => {
          const number = get('number').trim(), date = get('date');
          if (!number || !date) return ui.go(3, '请核对编号并补充有效期，不会猜填。');
          change({ number, date, saved: true }, 2, '已保存一份确认资料。');
        }) + (s.mode === '识别' ? button(s.keep ? '取消长期保留' : '确需原件核对，单独授权保留', { keep: !s.keep }, 1,
          s.keep ? '恢复临时处理。' : '保存时将同时保留原件。', 'soft') : '') +
        button('放弃并撤回', { ok: false, verified: false, mode: '', keep: false, revoked: true }, 3, '已撤回，任务失效。', 'danger'));
    });

  point('DOC-02', '本次同行人', '指定目标行程|多选保管身份|保存本次名单|切换行程另选',
    '各行程独立|名单待提交|目标行程已更新|角色变化未提交', '提交时已失去团员资格会取消此次写入，其他行程选择不变。', (s, ui) => {
      const { panel, row, button, pick, change } = controls(s, ui);
      const trips = [trip, '大洋路', '悉尼跨年'];
      const target = s.target || trip;
      const saved = s.saved || {};
      const draft = s.draft || saved[target] || [];
      return pick('target', trips, target, value => change({ target: value, draft: null }, 1, '已切换到该行程独立的名单。')) +
        panel(`${target} · ${target === trip ? '领队' : '团员'}`, actions(...family.map(n =>
          button(`${draft.includes(n) ? '✓ ' : ''}${n}`, { draft: toggle(draft, n) }, 1, '未选的人不会带入本次行程。', draft.includes(n) ? 'primary' : 'soft'))) +
          button('保存本次同行人', { saved: { ...saved, [target]: draft } }, 2, `本次：${names(draft)}。`) +
          button('模拟提交前被移出', { draft: null }, 3, '实时角色已失效，未写入新名单。', 'plain')) +
        panel('已选用', trips.map(t => row(t, names(saved[t]))).join(''));
    });

  point('DOC-03', '亲友观察范围', '打开观察邀请|查看获准时间线|尝试带入同行人|返回观察地图',
    '亲友已获邀|观察时间线可见|地图正常打开|选用入口不可用', '即使从旧快捷入口尝试选人，亲友也不能向这次行程写入资料。', (s, ui) => {
      const { panel, button, row, note } = controls(s, ui);
      return hero('夏青邀请你看行程', '墨尔本假期 · 亲友观察') +
        (s.enter ? panel(s.map ? '夏青的路线' : '夏青的时间线', s.map ? note('弗林德斯街站 → 联邦广场 · 步行') : row('09:30', '联邦广场集合')) +
          button('从旧入口选同行人', {}, 3, '你没有参加这次行程，不能勾选保管身份。', 'soft') +
          button('查看获准地图', { map: true }, 2, '仅展示夏青获准分享的行程路线。') :
          panel('可看时间线和地图', fine('不加入团队，不显示成员名单。') + button('开始观察', { enter: true }, 1, '已进入亲友视图。')));
    });

  point('DOC-04', '帮家人安排行程', '确认领队不随团|勾选两位家人|生成家人指南|核对领队本人',
    '领队不随团|家人待确认|两份指南就绪|本人无入境记录', '不随团领队点开本人指南时显示无实际入境，不影响为家人选用。', (s, ui) => {
      const { panel, row, button, note } = controls(s, ui);
      return hero('周澄 · 主领队', '墨尔本假期 · 我只负责安排，不随团') +
        panel('12 月 21 日抵达墨尔本', row('夏青 · 受托', s.done ? '指南就绪' : '已核验') + row('小闻 · 监护', s.done ? '指南就绪' : '已核验') +
          (s.done ? note('共 2 份 · 不增加团队人数。') : s.both ?
            button('确认两位实际入境', { done: true }, 2, '已分别生成夏青和小闻的指南。') :
            button('勾选两位家人', { both: true }, 1, '已选 2 人，不含领队本人。'))) +
        button('查看我的入境指南', {}, 3, '周澄不随团，没有本人指南。', 'plain');
    });

  point('DOC-05', '指南按人，名单不变', '查看原团队名单|选小闻实际入境|按名字打开指南|再核对团员人数',
    '团队两人|小闻已勾选|独立指南就绪|不能按姓名入团', '尝试把保管姓名当作成员时，仍需微信账号通过邀请加入。', (s, ui) => {
      const { panel, row, button, tag } = controls(s, ui);
      return panel('团队成员 · 2 人', row('周澄', '领队') + row('夏青', '团员')) +
        panel('入境对照 · MEL', s.guide ? tag('小闻 · 12 月 21 日') + row('护照示例', 'DEMO-KID') + fine('仅授权监护人可见 · 无新增团员') :
          s.selected ? button('打开小闻的指南', { guide: true }, 2, '本次入境有一份以小闻命名的指南。') :
            button('勾选小闻本次入境', { selected: true }, 1, '已添加到同行人，成员仍为 2 人。')) +
        button('按保管姓名加入团队', {}, 3, '姓名不是账号，请通过邀请加入。', 'plain');
    });

  point('DOC-06', '在线查验证件', '选择访问者|指定资料入口|在线复核后打开|断网或重用旧链接',
    '尚未请求资料|入口待校验|短时访问获准|资料不可见', '离线、旧下载地址或同名账号认领均不返回证件值，重新联网需再次校验。', (s, ui) => {
      const { panel, row, button, choose, note } = controls(s, ui);
      const role = s.role || '本人', source = s.source || '护照';
      const allowed = ['本人', '授权保管者'].includes(role);
      const values = { 身份证: 'DEMO-ID', 护照: passport, 原件: '样图 · DEMO-MEL', OCR: '校对稿 · DEMO-MEL', 指南: passport, 邮件附件: '私密页 · DEMO-MEL', 复制: '已模拟复制 · DEMO-MEL' };
      return panel('访问者', choose('role', ['本人', '授权保管者', '同名账号', '领队', '团员', '亲友', '插件'], role, { open: false })) +
        panel('资料入口', choose('source', Object.keys(values), source, { open: false }) +
          (allowed && s.open ? row(source, values[source]) : fine('每次打开都复核身份和用途。同名不能认领。')) +
          button(source === '复制' ? '同意微信复制并校验' : '在线校验并查看', { open: allowed, offline: false }, allowed ? 2 : 3,
            allowed ? '本次访问仅限当前用户与用途。' : '资料不可见。')) +
        actions(button('切换离线', { open: false, offline: true }, 3, '已清空私密内容，离线不缓存证件。', 'soft'),
          button('使用旧下载链接', { open: false }, 3, '凭证已失效，不能下载。', 'plain')) +
        (s.offline && ['本人', '授权保管者', '领队', '团员'].includes(role) ? note('离线 · 09:20 一般说明：请按现场要求出示旅行证件。') : '');
    });

  point('DOC-07', '亲友也有自己的证件夹', '进入账号证件页|查看授权保管资料|切至亲友观察|返回账号管理',
    '保管授权有效|账号资料已打开|回到私有证件夹|观察页无指南', '从账号切到亲友视图即收起私密值，不能查看指南或选用资料。', (s, ui) => {
      const { panel, row, button, note } = controls(s, ui);
      return s.observe ? hero(trip, '亲友 · 观察夏青的日程') +
        panel('今天', row('14:00', '参观艺术馆') + note('亲友无本次同行人和入境指南入口。') +
          button('尝试打开指南旧链接', {}, 3, '观察权限不包含行程指南。', 'soft')) +
        button('返回我的证件', { observe: false, open: true }, 2, '已重新核验账号保管权限。') :
        panel('我的 → 证件 → 受托保管', row('小闻', '监护资格有效') +
          (s.open ? row('护照示例', 'DEMO-KID') : button('查看保管资料', { open: true }, 1, '账号中的保管权限有效。'))) +
        button('切到亲友观察', { observe: true, open: false }, 3, '已收起账号资料，不能选入观察行程。', 'soft');
    });

  point('DOC-08', '更新账号护照', '结束这趟旅行|打开保留的证件|核对版本并换新|下一趟重新选用',
    '行程将结束|账号旧版仍在|新版可复用|版本冲突需重载', '另一设备先保存时不合并旧稿，重载最新版本再更新；主动删除后不能复用。', (s, ui) => {
      const { panel, row, button, note } = controls(s, ui);
      if (s.deleted) return panel('我的证件', note('护照已删除，旧预填与原件入口均失效。') + button('下次再选这份', {}, 3, '资料不可见，请重新录入。', 'soft'));
      return hero('周澄 · 本人护照', s.end ? '墨尔本假期已结束 · 账号仍保管' : '墨尔本假期 · 今日返程') +
        panel('当前保存版本', row('护照', s.newer ? 'DEMO-NEW' : s.conflict || s.reload ? 'DEMO-V2' : 'DEMO-V1') +
          (!s.end ? button('结束这趟旅行', { end: true }, 1, '行程结束不删除账号证件。') :
            s.conflict ? button('重载最新版本', { reload: true, conflict: false }, 1, '已载入另一设备保存的版本。') :
              s.newer ? button('选入悉尼跨年', { next: true }, 2, '已用新版创建独立引用。') :
                actions(button('确认换新为 DEMO-NEW', { newer: true }, 2, '旧版预填与原件权限已失效。'),
                  button('另一设备先保存', { conflict: true }, 3, '版本冲突，已保留另一设备的版本。', 'soft'))) +
          (s.next ? row('悉尼跨年', '已选用新版') : '')) +
        (s.ask ? button('确认永久删除', { deleted: true }, 2, '已停止所有相关访问。', 'danger') :
          button('删除账号护照', { ask: true }, 1, '将一并停止各趟引用，请再次确认。', 'plain'));
    });

  point('DOC-09', '过期护照仍可对照', '查看有效期标签|确认继续选用|打开个人指南|查看领队收到的内容',
    '证件过期未删除|等待继续选用|指南保留过期标识|领队无权读详情', '主领队只见「证件待更新」，点击不能查看是谁或具体过期日期。', (s, ui) => {
      const { panel, row, tag, button, note } = controls(s, ui);
      if (s.lead) return panel('主行程 · 领队待办', tag('证件待更新') +
        button('查看详情', {}, 3, '这里只提供待办提醒。', 'soft')) + button('回到本人指南', { lead: false }, 2, '本人权限已重新校验。');
      return panel(s.guide ? '周澄 · 墨尔本入境指南' : '我的证件 · 护照', tag('已过期') +
        row('有效期至', '2025-11-20') + note('请核对最新证件及入境要求。过期不影响查看填写对照。') +
        (s.guide ? row('护照编号', passport) + button('预览主领队待办', { lead: true }, 3, '已隐藏持有人和所有证件字段。', 'soft') :
          s.ask ? button('继续并查看指南', { guide: true }, 2, '过期标识已同步显示在指南中。') :
            button('选用这本护照', { ask: true }, 1, '证件已过期，是否继续？')));
    });

  point('DOC-10', '行程资料倒计时', '选择计时起点|查看到期前一天|复核最新保存日期|推进至清理日',
    '引用在用|距清理一天|本次引用已清理|重读不能续期', '阅读不续期，清理前有效改期会重算；清理后修改日期不能复活引用。', (s, ui) => {
      const { panel, row, button, pick, change, note } = controls(s, ui);
      const mode = s.mode || '有返程日';
      const limit = mode === '有返程日' ? 30 : 180;
      const day = s.day || 0;
      const cleared = day >= limit;
      return pick('mode', ['有返程日', '无返程日'], mode, v => change({ mode: v, day: 0 }, 0, '已切换独立计时示例。')) +
        hero(`第 ${day} / ${limit} 天`, limit === 30 ? '自返程日起算' : '自最后一次有效保存起算') +
        panel(trip, row('指南和证件引用', cleared ? '已删除' : '可用') +
          (cleared ? note('账号护照、悉尼跨年不受影响。') +
            button('改期后打开旧指南', {}, 3, '已清理，不从账号中恢复。', 'soft') :
            actions(button(day ? `推进至第 ${limit} 天` : `推进至第 ${limit - 1} 天`, { day: day ? limit : limit - 1 }, day ? 2 : 1,
              day ? '已复核最新日期并清理本次指南、引用与对象访问。' : '明天到期。'),
              button('再读一次指南', {}, 3, '读取不改变最后保存时间。', 'plain'),
              button(limit === 30 ? '改为今天返程' : '今天保存新日程', { day: 0 }, 1, '已按最新版本重新计时。', 'soft')))) +
        row('账号护照', '下一趟仍可选用');
    });

  point('DOC-11', '停止使用与清理', '查看本次预填|选择停止原因|确认即时失效|重试旧入口与清理',
    '预填可见|等待范围确认|旧权限已失效|旧请求被拦截', '物理清理失败可重试，旧指南、下载链接和备份恢复均不能重新带回字段。', (s, ui) => {
      const { panel, row, choose, button, note } = controls(s, ui);
      const reasons = ['取消本次选用', '删除账号证件', '撤回代管', '被移出行程', '注销账号'];
      const reason = s.reason || reasons[0];
      const single = reason === reasons[0] || reason === reasons[3];
      if (s.off) return hero('本次预填已清空', reason) +
        panel('后续处理', row('账号资料', single ? '仍保留' : '已停止访问') + row('副本清理', s.clean ? '已完成' : '待重试') +
          note('已复制到系统或导出到外部的内容无法远程收回。') +
          actions(...['打开旧指南', '下载旧原件', '恢复旧备份'].map(label => button(label, {}, 3, '旧权限已失效，没有返回证件内容。', 'soft'))) +
          (s.clean ? '' : button('重试副本清理', { clean: true }, 2, '副本已清除，权限始终关闭。')));
      return panel('墨尔本假期 · 当前预填', row('受托护照', passport)) +
        panel('停止原因', choose('reason', reasons, reason) + note(single ? '只停止这趟访问，账号证件保留。' : '相关行程的旧引用与原件权限一起停止。') +
          button('确认停止访问', { off: true }, 2, '当前页已清空，旧链接立即失效。', 'danger'));
    });

  const privacy = {
    昵称: '用于团队称呼，展示给有权成员；修改或删除后停止展示。',
    头像: '用于成员辨识，展示给有权成员；更换或删除后停止使用。',
    手机号: '微信组件验证后交给账号服务用于绑定；解绑或目的结束时停止使用。',
    剪贴板: '仅在主动复制时写入系统剪贴板；由系统管理期限，可自行清空。',
    证件: '隔离证件库供本人及核验保管者预填；仅在授权有效且目的存续时保管，专用识别临时原件目标 24 小时内清理。',
    材料: '对话和转发件由行程服务及必要的受托推理服务整理；只共享可安全分离的内容，目的结束后按适用规则清理。不默认训练。',
    插件: '仅向你指定的客户端开放获准日程；到期、撤回或失去行程权限即停止访问，不含证件与私人地址。'
  };
  point('LEG-01', '隐私保护指引', '按数据类别阅读|核对用途和接收方|查看已有授权|撤回或拒绝新用途',
    '指引未展开|用途已展开|授权状态已核对|新用途未同意', '接收方变化需重新告知，拒绝后新接收方无权访问，不影响基本行程。', (s, ui) => {
      const { panel, choose, button, row, note } = controls(s, ui);
      const key = s.key || '昵称';
      return panel('我们如何使用资料', choose('key', Object.keys(privacy), key) + fine(privacy[key]) +
        fine('位置功能尚未开放，上线前将另行说明用途与范围。')) +
        panel('我的权利', fine('在账号中可查阅复制、更正、撤回、删除或注销。微信同意不替代证件、推理或可选训练授权。') +
          (s.manage ? row('WorkBuddy · 墨尔本只读', s.revoked ? '已撤回' : '已生效') +
            (s.revoked ? '' : button('撤回插件授权', { revoked: true }, 2, '已停止 WorkBuddy 读取。', 'danger')) +
            note('新申请：Codex 读取墨尔本日程，仅至本次授权结束。原同意不适用。') +
            button('拒绝新接收方', { refused: true }, 3, 'Codex 未获授权，基本行程可用。', 'soft') +
            (s.refused ? row('Codex', '已拒绝') : '') :
            button('查看授权记录', { manage: true }, 2, '按用途和范围展示现有授权。')));
    });

  point('LEG-03', '资料去向与权利申请', '阅读保存说明|选择申请人和诉求|核验后获取编号|查看处理反馈',
    '无需行程账号|申请待核验|工单已受理|待补充核验材料', '仅凭同名无法认领或查阅，核验不足会说明补充方式，不透露他人的资料。', (s, ui) => {
      const { panel, row, button, choose, note } = controls(s, ui);
      const who = s.who || '无账号本人';
      const type = s.type || '查阅复制';
      if (s.ticket) return hero('申请单 · RQ-071', s.done ? '已办结' : '已受理 · 处理中') +
        panel('仅向核验通过的申请人反馈', row('诉求', type) + row('反馈渠道', '隐私中心 → 凭编号复核查询') +
          (s.done ? note('结果已送达核验渠道，不公开其他同行者资料。') :
            button('查询处理进度', { done: true }, 2, '演示答复已送达。')));
      return panel('资料去了哪里？', fine('证件留在账号，仅本人或核验保管者可读。行程只引用，返程后满 30 天删除指南和引用；无返程日则从最后有效保存起满 180 天。') +
        fine('公共邮箱只处理转发件，不读收件箱。对话材料按需提取日程；证件仅由专用 OCR 临时识别，校对后只存确认字段，不送通用模型或训练。')) +
        panel('无需回到原行程', choose('who', ['无账号本人', '监护人', '账号本人'], who, { missing: false, type: '查阅复制' }) +
          choose('type', ['知情', '查阅复制', '更正', '撤回', '删除', ...(who === '账号本人' ? ['注销'] : [])], type) +
          (s.missing ? note(who === '监护人' ? '请通过专门渠道补充监护资格与身份核验。' : '请通过专门渠道补充本人身份证明。姓名不能用于认领。') : '') +
          button('模拟核验通过并提交', { ticket: true }, 2, '已受理，不会绑定或公开证件库。') +
          button('只提供同名信息', { missing: true }, 3, '核验资料不足，不能披露记录。', 'plain'));
    });
})();
