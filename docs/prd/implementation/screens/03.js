(() => {
  const trip = '墨尔本假期';
  const sub = '海岸一日游';
  const inbox = 'trip@example.test';
  const hero = (title, detail) => `<section class="hero"><h2>${title}</h2><p>${detail}</p></section>`;
  const actions = (...items) => `<div class="actions">${items.join('')}</div>`;
  const chat = (name, text) => `<div class="line"><span class="avatar">${name[0]}</span><div><div class="fine">${name}</div>${text}</div></div>`;
  const controls = (s, ui) => {
    const set = (changes, index, message) => {
      Object.assign(s, changes);
      ui.go(index, message);
    };
    const act = (label, changes, index, message, kind) =>
      ui.btn(label, () => set(changes, index, message), kind);
    const choose = (key, options, changes = {}) =>
      ui.pick(key, options, s[key] || options[0], value => set({ ...changes, [key]: value }, 1, `已选：${value}`));
    return { ...ui, set, act, choose };
  };

  point('D-06', '逐条决定', '打开夏青的提议|对照每条前后值|选择通过或退回|查看当天安排',
    '三条待决定|正在核对一条|本条已生效|退回并保留原安排',
    '退回删除晚餐的提议，已通过的接驳仍在，未处理的入住时间不变。', (s, ui) => {
      const { panel, row, act, tag } = controls(s, ui);
      const list = [['新增 · 机场接驳', '无', '11:30 大巴'], ['修改 · 河畔酒店', '14:00 入住', '15:00 入住'], ['删除 · 南岸晚餐', '18:30 晚餐', '无']];
      return hero(`待处理 · ${list.filter((_, i) => !s[i]).length}`, `${trip} · 周澄领队 · 1 月 12 日`) +
        list.map(([name, before, after], i) => panel(name,
          row('正式日程', s[i] === '已通过' ? after : before) +
          (s[i] ? tag(s[i]) : s.focus !== i ? act('查看提议', { focus: i }, 1, name, 'soft') :
            row('夏青 · 对话', `${before} → ${after}`) + actions(
              act('通过这条', { [i]: '已通过' }, 2, `${name} 已生效`),
              act('退回', { [i]: '已拒绝' }, 3, `仍为：${before}`, 'plain'))))).join('');
    });

  point('D-14', '邮件投递去向', '查看公共地址|选择主题中的行程码|从绑定邮箱转发|核对归档位置',
    '待转发确认单|正在核验归属|已挂到对应行程|无法确定唯一行程',
    '主题同时写两个有效码时，两个行程都不收件，回信提示只留一个码。', (s, ui) => {
      const { panel, row, choose, act, note } = controls(s, ui);
      const code = s.code || 'M7Q2XA';
      const ambiguous = code.includes('+');
      const target = code === 'B8R4HE' ? sub : trip;
      return panel('夏青 · 已验证邮箱', row('收件人', inbox) + row('主行程 / 子行程', 'M7Q2XA / B8R4HE') +
        choose('code', ['M7Q2XA', 'B8R4HE', '两个码 +'], { sent: false }) +
        row('主题', `转发：租车凭单 ${ambiguous ? 'M7Q2XA B8R4HE' : code}`)) +
        (s.sent ? ambiguous ? note('未归档。请在主题中只保留一个有效 CODE。') :
          panel('投递回执', row('材料夹', target) + row('租车凭单.pdf', '已归档') +
            row('新增取车', target === trip ? '待周澄决定' : '夏青为本次领队，已生效')) :
          act('转发这封邮件', { sent: true }, ambiguous ? 3 : 2, ambiguous ? '主题有歧义' : `已收到 · ${target}`)) +
        note('仅处理你转发的这封邮件，不连接收件箱。');
    });

  point('D-18', '改动从哪里来', '选择录入入口|查看接驳提议|以团员身份提交|进入行程待处理',
    '三个入口可用|单条预览中|领队已在行程通过|入口没有审批权',
    '从插件尝试通过自己的提议会被拦下，待处理中的记录仍可由周澄决定。', (s, ui) => {
      const { panel, row, act, choose, note } = controls(s, ui);
      const via = s.via || '聊行程';
      const source = { '聊行程': '小闻：加一趟机场大巴', '邮件': '转发：大巴电子票', 'WorkBuddy': '小闻授权 · 提交改动' };
      return hero(trip, '小闻 · 团员') +
        (s.sent ? row('来源', via) : choose('via', Object.keys(source))) +
        panel('1 月 12 日 · 新增', `<p>${source[via]}</p>` + row('无 → 11:30', '机场 → 南十字星站') +
          (!s.sent ? act(via === '邮件' ? '投递并提交明确条目' : '提交这条', { sent: true }, 1, '待周澄决定') :
            s.approved ? note('周澄已通过 · 大巴已列入当天日程') :
              s.queue ? act('周澄 · 通过接驳', { approved: true }, 2, '正式日程新增一项') :
                actions(act('切到周澄的待处理', { queue: true }, 1, '行程内单独决定'),
                  act('从插件直接通过', { denied: true }, 3, '插件不提供审批', 'plain')))) +
        (s.denied && !s.queue ? note('提交入口不能代领队决定。') : '');
    });

  point('D-19', '整理不等于训练', '查看训练开关|选择一种行程服务|完成本次整理|检查样本去向',
    '生产训练尚未开放|仅为行程处理|整理完成且零样本|不能沿用服务授权',
    '尝试沿用插件或上传授权开启训练时，开关保持关闭，仍能整理材料。', (s, ui) => {
      const { panel, row, act, choose, note } = controls(s, ui);
      const task = s.task || '图片';
      return hero('训练 · 尚未开放', '我的隐私设置 · 周澄') +
        panel('只用于墨尔本假期', choose('task', ['图片', '对话', '转发', '插件'], { done: false }) +
          row('本次用途', { 图片: '识别车票', 对话: '整理集合时间', 转发: '归档酒店邮件', 插件: '读取已授权日程' }[task]) +
          (s.done ? row('服务已完成', '新增训练样本 0 份') : act('继续使用', { done: true }, 2, '没有加入训练集'))) +
        panel('独立选择', note('推理服务商不得用输入或回答自行训练。') +
          (s.block ? row('服务授权', '不能代替单独同意') : act('沿用本次授权开启训练', { block: true }, 3, '训练仍关闭', 'plain')));
    });

  point('AI-01', '聊行程', '发文字或选择附件|发送到墨尔本假期|查看每份处理进度|继续整理或重试',
    '等待消息|接收并校验|助手已回复|部分中断或识别不可用',
    '模拟酒店图片传输中断，重试只补传图片；超过五份、20 MiB 或 PDF 共 30 页时不接收。', (s, ui) => {
      const { panel, note, row, field, btn, get, esc, set, choose, act } = controls(s, ui);
      const file = s.file || '文字';
      const pdf = file.includes('PDF');
      const image = file.includes('图片');
      const limit = '最多 5 份，共 20 MiB，PDF 合计 30 页。';
      return hero(trip, '夏青 · 材料仅供本次整理') +
        panel('今天 09:42', chat('行程助手', '发来确认单，我帮你理出安排。证件请到「我的证件」单独授权。') +
          (s.sent ? chat('夏青', esc(s.text || file)) +
            (pdf ? row('航班.pdf · 2 页', s.checked ? '已归档' : '接收中') : '') +
            (image ? row('酒店图片', s.failed ? '传输中断' : s.done ? '已归档' : '校验中') : '') +
            (s.done ? chat('行程助手', (pdf ? '票面显示 1 月 12 日到达墨尔本。' : '') +
              (image ? '酒店入住时间看不清，请补一张清晰照片。' : '') +
              (!pdf && !image ? '文字已收到。请指出要整理的项目和日期。' : '日程尚未更改。')) : '') : '')) +
        (!s.sent ? panel('发给助手', choose('file', ['文字', '图片', 'PDF', '图片 + PDF', '6 份附件']) +
          field('消息', 'msg', s.text ?? '帮我核对一下到达时间') + note(limit) +
          btn('发送', () => {
            const text = get('msg').trim();
            if (file === '6 份附件') return set({ text }, 3, limit);
            if (!text && file === '文字') return set({ text }, 3, '先写一句话吧');
            set({ text, sent: true }, 1, '已确认团员身份，正在接收');
          })) : s.done ? act('继续聊', { sent: false, text: '', file: '文字', checked: false, done: false }, 0, '新的消息', 'soft') :
          actions(act(s.failed ? '只重试酒店图片' : s.offline ? '恢复后重试识别' : '查看识别结果',
            { checked: true, failed: false, offline: false, done: true }, 2, '已整理本次消息'),
          image && !s.checked ? act('模拟图片中断', { checked: true, failed: true }, 3, '其余材料保留', 'soft') : '',
          !s.failed && !s.offline ? act('模型暂不可用', { offline: true }, 3, '识别暂不可用，未转发至其他地区', 'plain') : '')) +
        (s.offline ? note('请稍后重试。仍可处理已提交的项目。') : '');
    });

  point('AI-02', '对照票面补全', '打开两页确认单|逐项看 OCR 原文|补上模糊的入住时间|保存核对结果',
    '原件已归档|入住时间待补充|校对结果已保存|空白或时间无效',
    '留空保存会追问入住时间；重读原件不会覆盖已经提交的航班。', (s, ui) => {
      const { panel, row, tag, note, act, field, btn, get, set, esc } = controls(s, ui);
      return panel('联程确认单.pdf', row('固定归属', trip) + tag('OCR 原文 · 票面当地时间') +
        row('第 1 页 · 航班', '上海浦东 → 墨尔本') + row('起飞 / 到达', '1.11 20:00 / 1.12 09:30') +
        row('确认号 / 旅客', 'Q7H82 / 夏青') +
        (s.sent ? tag('航班待周澄决定') : act('只提交航班', { sent: true }, 1, '酒店仍可补充', 'soft'))) +
        panel('第 2 页 · 河畔酒店', row('入住日期', '1 月 12 日') + row('地址', '南岸示例路 8 号') +
          (s.saved ? row('本人补充', esc(s.time)) : s.edit ?
            field('几点可以入住？', 'time', '', 'time') + btn('保存时间', () => {
              const time = get('time');
              if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return set({ invalid: true }, 3, '请按票面补充有效时间');
              set({ time, saved: true, invalid: false }, 2, '酒店已可预览，未写入日程');
            }) : row('入住时间', '未识别') + act('对照原件补充', { edit: true }, 1, '请按酒店当地时间填写')) +
          (s.invalid ? note('没有读清，时间仍留空。') : '')) +
        act('重新识别未提交项', { saved: false, edit: true, invalid: false }, 1, '已提交记录保持原样', 'plain');
    });

  point('AI-03', '一张单里的两项', '上传接送机确认单|拆开到达和返程|分别发起改动|查看两项不同结果',
    '仅上传不改日程|已识别两趟接送|所选车次已写入|询问或拒绝未写入',
    '领队只问返程几点不视作修改；团员提交的两趟车可以一趟通过、一趟拒绝。', (s, ui) => {
      const { choose, act, row, panel, tag } = controls(s, ui);
      const lead = s.person === '周澄';
      return panel('接送机.pdf · 墨尔本假期', s.read ? row('上传人', s.person || '夏青') :
        choose('person', ['夏青', '周澄']) + act('上传并识别', { read: true }, 1, '共 2 项，尚未写入')) +
        (s.read ? ['1.12 接机 · 机场 → 南岸', '1.17 送机 · 南岸 → 机场'].map((title, i) =>
          panel(title, row('拟新增', `无 → ${i ? '07:00' : '10:30'}`) +
            (!s[i] ? act(lead ? '明确添加这趟车' : '请周澄决定', { [i]: lead ? '已生效' : '待决定' }, lead ? 2 : 1, title) :
              s[i] === '待决定' ? actions(act('周澄通过', { [i]: '已生效' }, 2, '仅本趟车已加入'),
                act('周澄拒绝', { [i]: '已拒绝' }, 3, '本趟车未加入', 'plain')) : tag(s[i])))).join('') +
          (s.ask ? chat('行程助手', '返程票上写的是 07:00。这里只查询，不更改安排。') :
            act('只问：返程几点？', { ask: true }, 3, '没有发起改动', 'soft')) : '');
    });

  point('AI-04', '谁能决定这条', '选择待处理所在行程|核对当前领队|以当前身份尝试决定|切到目标领队处理',
    '两份独立待处理|正在核对领队|对应领队已通过|不能跨行程代批',
    '周澄不能代夏青通过子行程，夏青也不能代周澄决定主行程，拒绝后不返回项目详情。', (s, ui) => {
      const { choose, row, act, note, panel } = controls(s, ui);
      const child = s.target === sub;
      const owner = child ? '夏青' : '周澄';
      const mine = (s.who || '周澄') === owner;
      const key = child ? 'coast' : 'main';
      return choose('who', ['周澄', '夏青'], { blocked: false }) +
        panel('待处理归属', choose('target', [trip, sub], { blocked: false }) + row('本次领队', owner) +
          (!mine ? s.blocked ? note('你不能在这里作决定。') + act(`切到${owner}`, { who: owner, blocked: false }, 1, '已打开对应待处理') :
            act('尝试代批', { blocked: true }, 3, '仅目标行程领队可操作', 'soft') :
            row('小闻 · 文字提议', child ? '集合 08:00 → 08:30' : '午餐 12:00 → 12:30') +
            (s[key] ? note(`${owner}已通过这条`) : act('通过时间修改', { [key]: true }, 2, '另一份待处理不变'))));
    });

  point('AI-05', '同单不同航段', '展开往返确认号|选一份新凭证|比对具体航段|仅提交有变化的一段',
    '往返两段已存在|比对票面差异|复用原项或提交修改|无法唯一匹配',
    '缺少航段标识时不按相近时间合并，补交带返程标识的改签单后才允许修改。', (s, ui) => {
      const { panel, row, choose, note, act, tag } = controls(s, ui);
      const doc = s.doc || '原确认单';
      return hero('Q7H82 · 往返', `${trip} · 正式日程始终保留两段`) +
        panel('现有航段', row('01 去程 · 上海 → 墨尔本', '1.11 20:00') + row('02 返程 · 墨尔本 → 上海', '1.17 11:00')) +
        panel('夏青 · 再次导入', choose('doc', ['原确认单', '返程改签', '残缺票根'], { matched: false }) +
          (!s.matched ? act('比对确认号与航段', { matched: true }, doc === '残缺票根' ? 3 : doc === '原确认单' ? 2 : 1, '已对照原订单') :
            doc === '原确认单' ? note('两段均一致，没有新增副本。') :
              doc === '残缺票根' ? note('待核对 · 只有时间，没有唯一航段依据。') +
                act('补交标有 02 的改签单', { doc: '返程改签' }, 1, '已定位返程') :
                row('只改 02', '11:00 → 12:15') + (s.sent ? tag('已提交 · 待周澄决定') :
                  act('提交返程修改', { sent: true }, 2, '去程保持不变'))));
    });

  point('AI-06', '改动有了新进展', '打开小闻的修改|核对最新送机时间|调整差异后再决定|让小闻查看回执',
    '原修改待决定|已按最新内容调整|单条结果已送达|目标变化需重看',
    '另一端先改时间后，旧提议不能覆盖；拒绝时可写说明，重复点击只取原结果。', (s, ui) => {
      const { panel, row, field, get, btn, set, act, esc, note } = controls(s, ui);
      const current = s.changed ? '07:20' : '07:00';
      if (s.result) return hero(s.result, '小闻 · 我的提交 · 墨尔本假期') +
        panel('送机 · 1 月 17 日', row('正式出发时间', s.result === '已通过' ? '07:45' : current) +
          (s.reason ? note(esc(s.reason)) : '') + act('再次获取决定', {}, 2, '仍是原结果，没有重复写入', 'soft'));
      return panel('周澄待处理 · 小闻的消息', row('送机提议', `${s.rebased ? current : '07:00'} → 07:45`) +
        row('最新日程', current) +
        (s.changed && !s.rebased ? note('有冲突，待调整。另一端已改为 07:20。') +
          act('按 07:20 重新提出 07:45', { rebased: true }, 1, '请重新决定') :
          field('退回说明（可选）', 'reason', '') + actions(
            act('通过本条', { result: '已通过' }, 2, '送机改到 07:45'),
            btn('拒绝并通知', () => set({ result: '已拒绝', reason: get('reason').trim() }, 2, '本条结束，时间不变'), 'plain')))) +
        (!s.changed ? act('另一端先改为 07:20', { changed: true }, 3, '旧版本不能直接通过', 'soft') : '');
    });

  point('AI-07', '票面日期在行程外', '核对出发和返程日|逐条查看越界项目|交给领队选择日期|确认新的行程范围',
    '范围为一月十二至十七日|待领队核对日期|选中边界已调整|团员不能直接改期',
    '只延长返程日不会改变出发日，较早的租车仍单独提示，票面记录不会自动写入。', (s, ui) => {
      const { panel, row, act, tag, note } = controls(s, ui);
      return hero(`1 月 ${s.start ? 11 : 12} 日 — ${s.end ? 18 : 17} 日`, `${trip} · ${s.lead ? '周澄领队' : '夏青提交的材料'}`) +
        [['start', '提车 · 1 月 11 日', '提前出发至 11 日'], ['end', '返程 · 1 月 18 日', '延后返程至 18 日']].map(([key, title, label]) =>
          panel(title, row('票面当地日期', s[key] ? '已在范围内' : '超出行程') +
            (s[key] ? tag('待单独提交项目') : s.lead ? act(label, { [key]: true }, 2, '仅调整所选日期') : ''))).join('') +
        (!s.lead ? actions(act('交给周澄核对', { lead: true }, 1, '周澄正在查看'),
          act('夏青直接改期', { denied: true }, 3, '只有领队可以改期', 'plain')) : '') +
        (s.denied && !s.lead ? note('日期没有改变。') : note('调整日期不会自动添加票面项目。'));
    });

  point('AI-08', '写一封转发邮件', '选主行程或子行程|带入公共邮箱|填写带 CODE 的主题|预览转发信封',
    '尚未选择目的地|已生成邮件主题|转发格式正确|主题遗漏或错填码',
    '删掉主题里的 CODE 再预览会提示补回；正文里写码不能替代主题。', (s, ui) => {
      const { row, panel, act, field, btn, get, set, esc, pick, note } = controls(s, ui);
      const code = s.where === sub ? 'B8R4HE' : 'M7Q2XA';
      return panel('邮件导入 · 同一个收件人', row('公共邮箱', inbox) +
        pick('where', [trip, sub], s.where || '', where => set({ where, preview: false, error: false }, 1, '已带入行程码'))) +
        (s.where ? panel(`转发至 ${s.where}`, row('发件人', '夏青的已绑定邮箱') +
          (s.preview ? row('主题', esc(s.subject)) + note('请在自己的邮箱中主动转发。此预览不会发信。') :
            field('主题', 'subject', `Fwd: ${code} 酒店确认`) + (s.error ? note(`请只填写目标码 ${code}`) : '') +
            btn('预览信封', () => {
              const subject = get('subject').trim();
              const codes = subject.toUpperCase().match(/\b[A-HJ-KM-NP-Z2-9]{6}\b/g) || [];
              const preview = codes.length === 1 && codes[0] === code;
              set({ subject, preview, error: !preview }, preview ? 2 : 3, preview ? '格式已核对' : '请核对主题中的行程码');
            }))) : act('使用主行程示例', { where: trip }, 1, '已生成主题', 'soft'));
    });

  point('AI-09', '发件身份核对', '选择一封转发件|核验当前发件域和绑定|复查 CODE 及成员资格|查看是否收到回信',
    '邮件到达网关|等待归档前复查|材料已收到并回信|拒收或静默丢弃',
    '即使正文来自票务公司，当前发件域未对齐也不回信；已验证者中途退出只收到不含行程信息的失败通知。', (s, ui) => {
      const { choose, panel, row, note, act } = controls(s, ui);
      const mode = s.mode || '绑定团员';
      const verified = !['域未对齐', '未绑定'].includes(mode);
      const valid = mode === '绑定团员';
      return choose('mode', ['绑定团员', '域未对齐', '未绑定', '仅亲友', '旧码', '途中退出'], { checked: false, done: false }) +
        panel('转发：机票确认', row('当前 From', mode === '未绑定' ? 'other@example.test' : 'sender@example.test') +
          row('正文原发件人', '票务公司 · 不作依据') + row('Reply-To', '不用于投递验证') +
          (!s.checked ? act('核对当前发件人', { checked: true }, verified ? 1 : 3, verified ? '已验证，等待复查' : '来源不可验证') :
            row('SPF 或 DKIM 对齐', mode === '域未对齐' ? '否' : '是') + row('已验证绑定', mode === '未绑定' ? '否' : '是') +
            (!verified ? note('不归档，不回信。') : !s.done ?
              act('归档前复查', { done: true }, valid ? 2 : 3, valid ? '材料已收到' : '投递未完成') :
              valid ? note('已归档一份 · 已向绑定邮箱回信：材料已收到，机票待决定。') :
                note('未归档。仅向绑定地址回复：请检查主题码和投递资格。'))));
    });

  point('AI-10', '转发后的材料夹', '打开领队转发件|核对正文与附件|查看明确更新或取消|重投验证原记录',
    '等待归档邮件|已挂载可共享材料|已核实项目生效|取消依据不足',
    '含“可取消”的条款不能删除酒店；重投相同正文和附件不新增材料、改动或回信。', (s, ui) => {
      const { panel, row, act, choose, note, tag } = controls(s, ui);
      const mode = s.mode || '改时确认';
      const unclear = mode === '可取消条款';
      const cancel = mode === '取消回执';
      return hero('河畔酒店 · H82', `${trip} · ${s.done && cancel ? '已移出日程' : s.done && !unclear ? '16:00 入住' : '14:00 入住'}`) +
        panel('周澄主动转发', s.received ? tag(mode) : choose('mode', ['改时确认', '可取消条款', '取消回执']) +
          act('投递酒店邮件', { received: true }, 1, '正文与附件已归档')) +
        (s.received ? panel('材料 1 封 · 共享版', row('正文', unclear ? '入住前可取消' : cancel ? 'H82 唯一房间已取消' : 'H82 入住改为 16:00') +
          row('附件 · 确认单', '已移除整段证件信息') +
          (!s.done ? act('查看处理结果', { done: true }, unclear ? 3 : 2, unclear ? '没有取消凭据' : '唯一项目已核实') :
            note(unclear ? '待核对，原住宿保留。' : cancel ? '已核实取消状态与对应房间，仅移除此项。' : '已更新入住时间，没有新增房间。') +
            act('重投相同邮件', { again: true }, unclear ? 3 : 2, '沿用原记录', 'soft') +
            (s.again ? row('重投新增', '材料 0 · 改动 0 · 回信 0') : ''))) : '');
    });

  point('AI-11', '只收你转发的信', '查看邮箱连接状态|选择一封示例邮件|主动转发这一封|查看小程序收件记录',
    '未连接收件箱|已选单封邮件|只收到转发件|不支持自动扫描',
    '请求自动找齐所有机票时不弹邮箱登录，未转发的信件也不会出现在材料夹。', (s, ui) => {
      const { panel, row, note, act, tag } = controls(s, ui);
      return hero('收件箱未连接', '无需邮箱密码 · 不读取历史邮件') +
        panel('夏青的邮箱操作示意', row('手动选择', '机场巴士电子票') +
          (s.sent ? tag('已转发') : s.chosen ? row('发送到', inbox) + act('仅转发这封 · M7Q2XA', { sent: true }, 2, '只收到巴士票') :
            act('在邮箱中选择巴士票', { chosen: true }, 1, '尚未发送'))) +
        panel('墨尔本假期 · 收件记录', row('已收到', s.sent ? '巴士票 · 1 封' : '0 封') +
          (s.block ? note('无法搜索你的邮箱。请自行找到机票并转发。') : act('帮我自动找齐机票', { block: true }, 3, '没有请求邮箱访问权', 'plain')));
    });

  point('AI-12', '空闲半天怎么过', '选择想找的类型|浏览同行偏好建议|采纳并核对单条|提交给周澄决定',
    '正式日程下午空闲|建议已采纳待预览|已提交尚未排入|未采纳或无库存信息',
    '询问余位只提示向商家确认；采纳后返回不提交，正式日程仍为空。', (s, ui) => {
      const { panel, row, tag, choose, act, note } = controls(s, ui);
      const kind = s.kind || '景点';
      const [title, why] = { 景点: ['维多利亚州立美术馆', '给午后留两小时看展'], 餐厅: ['南岸小馆', '沿河步行后吃顿简餐'], 住宿: ['含早餐的公寓式酒店', '适合隔天清早出门'] }[kind];
      return hero('1 月 14 日 · 下午待安排', `${trip} · 已确认日程`) +
        choose('kind', ['景点', '餐厅', '住宿'], { preview: false, info: false }) +
        panel(title, tag('AI 建议') + `<p>${why}</p>` + note('仅参考本次参与者偏好，未查询余位，也没有预订。') +
          (s[kind] ? tag('夏青已提交 · 待周澄决定') : s.preview ?
            row('新增计划 · 非预订', `无 → ${title}`) + actions(act('提交这一项', { [kind]: true }, 2, '等待领队决定'),
              act('暂不提交', { preview: false }, 3, '已保留建议', 'plain')) :
            actions(act('采纳并预览', { preview: true }, 1, '还未加入日程'),
              act('还有空位吗？', { info: true }, 3, '请向商家确认', 'soft'))) +
          (s.info ? chat('行程助手', '我没有实时库存，请直接向场馆或商家核实。') : ''));
    });

  point('INT-01', '连接外部应用', '从应用打开微信|确认账号和接收方|选择行程及范围|同意一次或拒绝',
    '等待已有微信会话|待单独授权|连接成功|取消或回调失效',
    '请求超时、回调不匹配或处理地未评估都不会发放授权，须主动重连。', (s, ui) => {
      const { panel, row, choose, act, note } = controls(s, ui);
      const app = s.app || 'Codex';
      const target = s.scope || trip;
      const rights = s.rights || '只读';
      if (s.stop) return panel('没有建立连接', note(s.stop) + act('主动重新连接', { stop: '', ready: false }, 0, '已发起新请求'));
      if (s.ok) return hero(`${app} 已连接`, `${target} · ${rights}`) +
        (s.replay ? note('回调已经使用，未新增授权。') : act('再次打开原回调', { replay: true }, 3, '一次性请求已失效', 'soft'));
      return panel('OAuth 二次授权 · 演示', s.ready ? row('微信账号', '夏青') + row('接收方', `${app} 示例服务`) +
        row('处理地区', '中国境内 · 示例已核准') + choose('scope', [trip, sub]) +
        choose('rights', ['只读', '读取并提交改动']) + note('仅提供所选行程日程，不授予审批权。') +
        actions(act('同意并返回应用', { ok: true }, 2, '本次回调已完成'),
          act('拒绝', { stop: '已拒绝，不影响小程序。' }, 3, '未授权', 'plain'),
          act('回调不匹配', { stop: '回调校验失败，请从原应用重连。' }, 3, '未发放授权', 'soft')) :
        choose('app', ['Codex', 'WorkBuddy']) + note('请进入微信小程序。使用已有微信身份，外部应用不能替你登录。') +
        actions(act('进入小程序继续', { ready: true }, 1, '已恢复本次请求'),
          act('请求已超时', { stop: '本次请求已过期。' }, 3, '未自动重试', 'soft'),
          act('处理地未经评估', { stop: '暂不支持此处理地区，未发送日程。' }, 3, '接收方不可用', 'plain')));
    });

  point('INT-02', '请插件调整日程', '列出已授权行程|读取集合安排|明确发出单条指令|核对实际角色结果',
    '仅读取日程|已选具体指令|按角色提交或生效|写入范围不足',
    '插件写入，包括领队自己的写入，都进入小程序确认队列，不直接改正式日程。', (s, ui) => {
      const { panel, row, act, pick, note } = controls(s, ui);
      const lead = s.user === '周澄';
      const cmd = s.cmd || '修改';
      const instruction = { 新增: '增加 10:30 早茶', 修改: '集合改到 09:15', 删除: '移除 09:00 集合' }[cmd];
      return panel('WorkBuddy · 已授权 1 个行程', row(trip, s.write ? '读取并提交' : '只读') +
        row('1 月 13 日', s.done && lead ? { 新增: '09:00 集合 · 10:30 早茶', 修改: '09:15 集合', 删除: '待安排' }[cmd] : '09:00 集合') +
        (!s.done ? pick('user', ['夏青', '周澄'], s.user || '夏青', user => {
          Object.assign(s, { user, write: false, blocked: false });
          ui.go(1, '此账号仅授权读取');
        }) + pick('cmd', ['新增', '修改', '删除'], cmd, value => { s.cmd = value; ui.go(1, '待发送指令'); }) : '')) +
        panel('对话', chat(s.user || '夏青', instruction) +
          (s.done ? note(lead ? '领队明确指令已生效。' : '已代夏青提交，待周澄决定。') :
            s.blocked ? act('在微信明确追加提交权限', { write: true, blocked: false }, 1, '可代为提交，不可审批') :
              act('发送这条指令', s.write ? { done: true } : { blocked: true }, s.write ? 2 : 3, s.write ? '已执行本条请求' : '只读授权不能写入')) +
          act('让插件审批', { denied: true }, 3, '请到小程序待处理页决定', 'plain') +
          (s.denied ? note('插件没有审批入口。') : ''));
    });

  point('INT-03', '已授权应用', '查看每个应用范围|展开授权详情|单独撤销连接|验证旧请求失效',
    '两项授权有效|查看可读内容|所选应用已撤销|旧请求被拒绝',
    '撤销后再读取或继续排队写入都不会返回缓存或改动日程，另一应用不受影响。', (s, ui) => {
      const { panel, row, act, note } = controls(s, ui);
      return hero('我的 · 夏青', `有效授权 ${2 - Number(!!s.Codex) - Number(!!s.WorkBuddy)} 项`) +
        ['Codex', 'WorkBuddy'].map((app, i) => panel(app, row(i ? sub : trip, s[app] ? '已撤销' : i ? '只读' : '读取并提交') +
          (s[app] ? act(i ? '尝试旧连接读取' : '继续旧读取与排队提交', { [app + 'old']: true }, 3, '授权已撤销，未返回缓存', 'soft') +
            (s[app + 'old'] ? note('访问被拒绝，未执行任何写入。') : '') :
            s.open === app ? note('仅日程。证件、保管身份、指南、原件、私人地址和位置快照均不提供。') +
              note('无法远程抹除第三方已复制的内容。') + act('撤销此项', { [app]: true }, 2, `${app} 已断开`, 'danger') :
              act('查看范围', { open: app }, 1, '已展开连接详情', 'soft')))).join('');
    });

  point('INT-04', '外部操作记录', '筛选调用结果|打开一条请求|核对应用与授权账号|按原因采取下一步',
    '最近操作列表|正在查看记录|已定位处理方式|错误详情已最小化',
    '查看未授权请求的目标时只显示不可见，记录不含令牌、原文和证件值。', (s, ui) => {
      const { panel, row, act, choose, note } = controls(s, ui);
      const advice = { 未授权: '从应用重新发起授权', 范围不足: '在微信选择提交权限', 已撤销: '如仍需使用，请主动重连', 提交冲突: '刷新日程后重新确认差异', 已受理: '到我的提交查看决定' };
      const result = s.filter || '未授权';
      const idx = Object.keys(advice).indexOf(result);
      return choose('filter', Object.keys(advice), { open: false, help: false, hidden: false }) +
        panel(`今天 10:0${idx} · ${idx % 2 ? 'WorkBuddy' : 'Codex'}`, row('结果', result) +
          (!s.open ? act('查看操作记录', { open: true }, 1, '仅展示必要信息') :
            row('授权账号', idx ? '夏青' : '未授权') + row('目标标识', idx === 0 || idx === 2 ? '不可见' : '行程 T-28') +
            act('如何处理', { help: true }, 2, advice[result], 'soft') +
            (s.help ? note(advice[result]) : '') +
            act('查看请求原文', { hidden: true }, 3, '没有保存敏感原文', 'plain') +
            (s.hidden ? note('记录中不含不可见行程详情、证件或令牌。') : '')));
    });

  point('LEG-04', '单独选择训练用途', '打开模拟告知书|核实样本和权利|单独同意或拒绝|撤回并查看批次处置',
    '真实训练尚未开放|演示未同意|演示已单独同意|已撤回或样本不合格',
    '即使同意，证件、可识别儿童或权利不明的材料也不入集；撤回后阻止再次训练。', (s, ui) => {
      const { panel, row, act, choose, note } = controls(s, ui);
      const allowed = !s.sample || s.sample === '本人原创短句';
      return hero('生产训练尚未开放', '以下为合成样本演示，不会产生真实授权。') +
        (!s.read ? act('查看独立告知示例', { read: true }, 1, '演示 · 未同意') :
          panel(`演示 · ${s.status || '未同意'}`, row('用途', '改善行程时间提取') + row('接收方 / 地区', '示例运营方 · 中国境内') +
            row('处理 / 保存', '清洗、人工标注、训练 · 30 天') +
            note('仅限本人原创行程短句。排除证件及原件、可识别未成年人、精确位置、私密联系方式、整单和整封邮件。同行人、监护人授权和著作权需另核实。') +
            note('撤回阻止新入库和再次训练。按批删除或隔离样本、标注与副本，评估检查点补救，不能保证从已训练模型中彻底抹除。') +
            (s.status === '已撤回' ? row('批次 07', '已隔离 · 停止复用') :
              s.status === '已同意' ? choose('sample', ['本人原创短句', '儿童资料', '证件照片', '权利不明'], { checked: false }) +
                act('复核样本与本批授权', { checked: true }, allowed ? 2 : 3, allowed ? '演示样本符合范围' : '不符合入集条件') +
                (s.checked ? note(allowed ? '本批可用，下一批重新核验。' : '已排除，不送标注或训练。') : '') +
                act('撤回本用途同意', { status: '已撤回' }, 3, '行程功能不变', 'danger') :
                actions(act('仅同意示例用途', { status: '已同意' }, 2, '变更用途需重新授权'),
                  act('拒绝并继续整理', { read: false }, 0, '未同意，行程照常使用', 'plain')))));
    });

  point('SRV-02', '材料可见范围', '选择访问身份|打开混合订单|核对共享版本|尝试读取派生内容',
    '正在选择访问方式|复查行程及字段权限|仅展示安全共享版|原件或派生内容不可见',
    '不可分离的证件图整份不共享；切换亲友或插件后连已看过的共享附件也不会显示。', (s, ui) => {
      const { panel, row, choose, note, act } = controls(s, ui);
      const role = s.role || '团员';
      const hasAccess = ['团员', '领队'].includes(role);
      const safe = hasAccess && s.file !== '混合照片';
      return choose('role', ['团员', '领队', '亲友', '只读插件', '未加入'], { open: false, derived: false }) +
        panel('材料访问 · 示例请求', choose('file', ['订单邮件', '混合照片'], { open: false, derived: false }) +
          (!s.open ? act('打开材料', { open: true }, safe ? 2 : 3, safe ? '仅提供共享副本' : '未提供材料') :
            safe ? row('共享订单', '机场大巴 · 11:30') + note('已整体移除证件文字、图像与机读区。') :
              note(hasAccess ? '不能可靠分离证件，整份不共享。' : '此身份不能访问行程材料。'))) +
        panel('其他访问方式', act('查找 OCR 片段与下载副本', { derived: true }, 3, '证件内容不可见', 'soft') +
          (s.derived ? note('无可用证件片段、遮挡值或原件链接。') : ''));
    });

  point('SRV-03', '两台设备同时决定', '核对项目版本|模拟另一端先操作|提交本机决定|查询或原样重试',
    '行程第十二版|等待确认结果|只更新一次|版本冲突或请求不同',
    '其他项目更新不拦截本条；目标被改或删时停止写入，超时原样重试不再次加版。', (s, ui) => {
      const { panel, row, act, choose, note } = controls(s, ui);
      const mode = s.mode || '改了午餐';
      const conflict = ['改了集合', '删除集合'].includes(mode);
      const first = mode === '先通过';
      const written = (s.other && first) || s.sent;
      const version = 12 + Number(!!s.other) + Number(!!s.sent);
      return hero(`墨尔本假期 · 第 ${version} 版`, '周澄 · 双端同步') +
        panel('集合 T8 · 拟改第 3 版', row('小闻提交', '09:00 → 09:30') +
          row('当前集合', written ? '09:30' : s.other && conflict ? (mode === '改了集合' ? '09:10' : '已删除') : '09:00') +
          (!s.other ? choose('mode', ['改了午餐', '改了集合', '删除集合', '先通过']) +
            act('另一端先操作', { other: true }, 1, '行程已到第 13 版') :
            conflict ? note('有冲突，待调整。本条没有写入，其他项目不受影响。') +
              act('尝试按旧版本通过', { blocked: true }, 3, '请基于最新项目重新提议', 'soft') :
              first ? act('本机同时拒绝', { lost: true }, 3, '另一端已通过，不可再次决定', 'soft') +
                (s.lost ? note('保留首个决定，行程版本不变。') : '') :
                !s.sent ? act('通过集合 · 模拟回执超时', { sent: true }, 1, '结果未确认，请查询或原样重试') :
                  (s.confirmed ? note('已通过一次 · 正式日程与更新事件各写入一次。') : note('本机回执超时，结果待确认。')) +
                  actions(act('查询结果', { confirmed: true }, 2, '集合已通过'),
                    act('原样重试', { confirmed: true }, 2, '返回原结果，版本不变', 'soft'),
                    act('同一请求改为拒绝', { mismatch: true }, 3, '请求内容不同，未执行', 'plain')) +
                  (s.mismatch ? note('不能复用原请求改变决定。') : '')));
    });
})();
