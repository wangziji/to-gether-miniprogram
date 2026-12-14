// This offline fixture has no credentials, persistence, network, or platform calls.
const catalogue = {
  '01': ['账号与证件', '一期 · 基础', '用微信身份进入，管理本人或受托证件。拒绝证件处理仍可用普通行程。', '01-account-vault.md',
    '先拒绝授权，再以保管者保存演示证件；切到领队或亲友，比较证件值和待办。'],
  '02': ['团队与子行程', '一期 · 基础', '区分主行程、子行程和亲友观察权限。', '02-teams.md',
    '创建团队后切团员接受，再建子行程。切领队看隐私边界；退出后检查级联。'],
  '03': ['材料与逐条决定', '一期 · 变更', '同一次材料可以有多条改动；每一条独立生效、拒绝或冲突。', '03-ingestion-review.md',
    '团员导入两条 → 切领队只通过一条。切到 OAuth，试只读、允许修改和撤销。'],
  '04': ['地图、清单与提醒', '一期 · 查看', '切日期、试导航、勾清单；用离线和新版本检查降级。', '04-itinerary-readiness.md',
    'D1 目的地可导航；D2 无坐标仍可读。测试「先这样」与离线不写入。'],
  '05': ['行前与入境指南', '一期 · 行前', '选择一次入境，在模板或资料卡中查看有来源的字段。', '05-pretrip-entry.md',
    '切换出境、未知模板、仅中转；切不同身份，核对原件和复制权限。'],
  '06': ['行中与报平安', '二期 · 路上', '按当前目的地使用工具；主动报平安，位置仅分享给授权对象。', '06-ontrip-safety.md',
    '先选共享和定位授权，再模拟打开；撤销后切到亲友，确认旧快照不可见。'],
  '07': ['消费报表与回顾', '三期 · 归来', '记录实际消费，按全员或指定人员均摊，返程后确认当前版。', '07-expenses-recap.md',
    '选择部分人均摊 → 确认返程报表 → 编辑旧项验证待确认。回顾分享是独立入口。'],
};

const fixtures = {
  '01': { role: 'owner', tab: 'vault', consent: 'unset', proof: false, doc: false, selected: false, declined: false, email: false, phone: false, preference: false, expired: false, request: false },
  '02': { role: 'lead', target: 'main', created: false, child: false, joined: false, childJoined: false, observer: false, retired: false, full: false, name: '南岛周末', codeVersion: 0 },
  '03': { role: 'member', tab: 'chat', proposals: [], material: false, version: 3, mail: 'verified', conflict: false, oauth: 'none', foreign: false, consent: false },
  '04': { day: 'all', offline: false, coords: true, checked: false, hidden: false, fixed: false, item: false, remote: 4, local: 4, mapDialog: false, detail: false },
  '05': { case: 'foreign', role: 'owner', offline: false, selected: true, tab: 'guide', verified: true, attachment: false },
  '06': { tab: 'tools', role: 'self', share: 'off', permission: false, snapshot: false, subscribed: false, signed: false, ride: true, translated: false, directory: false },
  '07': { role: 'lead', tab: 'expenses', split: 'all', selected: [], version: 2, confirmed: 0, ended: false, recap: 'empty', channel: 'moments',
    draft: { title: '晚餐', amount: '100.00', currency: 'CNY' },
    costs: [{ title: '早餐', minor: 9000, currency: 'CNY', members: [0, 1, 2] }] },
};

const screen = document.querySelector('#screen');
const controls = document.querySelector('#controls');
const nav = document.querySelector('#module-nav');
const heading = document.querySelector('#module-header');
const resources = document.querySelector('#resources');
const result = document.querySelector('#result');
const state = structuredClone(fixtures);
const members = ['周澄', '夏青', '小闻'];
const seen = {};
let moduleId = '01';
let message = '';

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
const text = (value) => document.querySelector(`#${value}`)?.value ?? '';
const checked = (selector) => Boolean(document.querySelector(selector)?.checked);
const say = (value) => { message = value; };
const btn = (label, action, className = '', disabled = false, v = '') =>
  `<button type="button" class="btn ${className}" data-action="${action}" data-value="${v}"${disabled ? ' disabled' : ''}>${label}</button>`;
const choices = (key, selected, entries, label) =>
  `<div class="row switches" role="group" aria-label="${label}">${entries.map(([value, name]) =>
    `<button type="button" class="btn" aria-pressed="${selected === value}" data-key="${key}" data-value="${value}">${name}</button>`).join('')}</div>`;
const field = (label, id, inner) => `<label class="field" for="${id}">${label}${inner}</label>`;
const input = (label, id, value, extra = '') => field(label, id, `<input id="${id}" value="${esc(value)}" ${extra}>`);
const select = (label, id, key, value, entries) => field(label, id, `<select id="${id}" ${key ? `data-key="${key}"` : ''}>${entries.map(([v, name]) => `<option value="${v}" ${String(value) === v ? 'selected' : ''}>${name}</option>`).join('')}</select>`);
const card = (title, inner) => `<section class="panel"><h3>${title}</h3>${inner}</section>`;
const note = (content, warning = false) => `<p class="notice${warning ? ' warn' : ''}">${content}</p>`;
const pill = (value, warning = false) => `<span class="pill${warning ? ' warn' : ''}">${value}</span>`;
const row = (...items) => `<div class="row">${items.join('')}</div>`;
const intro = (title, caption) => `<header class="screen-heading"><h2>${title}</h2><p>${caption}</p></header>`;
const list = (items) => `<ul class="data-list">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const selector = (label, key, current, options) => select(label, `case-${key}`, key, current, options);

function account(s) {
  const allowed = ['owner', 'keeper'].includes(s.role) && (!s.doc || s.holder === s.role);
  return intro('我的资料', '微信账号 · 周澄（示例）') +
    choices('tab', s.tab, [['vault', '我的证件'], ['account', '账号资料'], ['rights', '隐私与权利']], '账号页面') +
    (s.tab === 'account' ? card('可选资料', `${list([
      `邮箱：${s.email ? '演示邮箱已验证' : '未绑定'}`, `手机号：${s.phone ? '示例已验证' : '未绑定'}`,
      `偏好：${s.preference ? '高铁、含早餐' : '暂未填写'}`, '常用住址仅供有权者在相应表格取用',
    ])}${row(btn('验证演示邮箱', 'bindEmail'), btn('绑定演示手机号', 'bindPhone'), btn('保存演示偏好', 'preference'))}`) :
    s.tab === 'rights' ? card('可发起的权利请求', `<p>证件目录、访问理由、删除或撤回均独立于行程。</p>
      ${row(btn('请求查阅与复制', 'rights'), btn('撤销并删除演示证件', 'revokeDoc', 'danger', !allowed || !s.doc))}
      ${s.request ? note('已受理。只向核验过的请求人回复。') : ''}`) :
    !allowed ? card('行程授权视角', s.role === 'lead' && s.doc && s.selected && s.expired ?
      note('证件待更新：不显示有效期、号码或证件原件。', true) : note('当前角色没有证件读取权限。')) :
    card(s.role === 'keeper' ? '受托证件' : '本人证件',
      `${s.declined && !s.doc ? note('已跳过。可照常使用普通行程。') : ''}${!s.doc ?
        `<p class="fine">以下只使用演示资料。原图默认不留存，读出的字段由本人或保管者校对。</p>
        ${row(btn('阅读用途并单独同意', 'consentDoc', 'primary'), btn('暂不提供证件', 'declineDoc'))}
        ${s.role === 'keeper' ? row(btn('模拟核验本人／监护授权', 'proofDoc', '', s.consent !== 'yes')) : ''}
        ${row(btn('保存演示证件', 'saveDoc', 'primary', s.consent !== 'yes' || (s.role === 'keeper' && !s.proof)))}` :
        `${pill(s.expired ? '已过期' : '有效', s.expired)}${pill(s.selected ? '已选入本次行程' : '仅账号私有')}
        ${list(['证件值：SAMPLE-ONLY', '附件：未保留原图', '访问：本人或该证件授权保管人'])}
        ${row(btn(s.selected ? '取消本次选用' : '选入本次行程', 'linkDoc'), btn('模拟证件过期', 'expireDoc'),
          btn('撤销并删除', 'revokeDoc', 'danger'))}`}`));
}

function team(s) {
  const leader = s.role === 'lead';
  const friend = s.role === 'friend';
  const ownerChild = s.role === 'member' && s.joined;
  const inMain = leader || (s.role === 'member' && s.joined);
  const inChild = s.target === 'child' && s.child && (ownerChild || (s.role === 'external' && s.childJoined));
  const view = s.target === 'main' ? inMain : inChild;
  const code = s.target === 'child' ? 'BY7HZP' : s.codeVersion % 2 === 0 ? 'DM7JTX' : 'KD6R9W';
  return intro('同行团队', '独立的邀请、成员与观察权限') +
    choices('target', s.target, [['main', '主行程'], ['child', '子行程']], '行程范围') +
    (!s.created ? card('创建一个主行程', `${input('团队别名', 'team-name', s.name, 'maxlength="20"')}${row(btn('创建团队和主行程', 'createTeam', 'primary', !leader))}`) :
    friend ? card('亲友观察', s.observer && s.target === 'main' ? `<p>仅查看授权团员的个人时间线和地图。</p>${note('不展示团员名单、原件、证件或指南。')}` : note('没有该时间线的观察授权。', true)) :
    s.role === 'external' && s.target === 'main' ? card('未获主行程邀请', note('仅有子行程邀请，不显示主行程预览。')) :
    s.target === 'child' && !s.child ? card('子行程', `<p>由已有主行程团员发起，可以只自己参加。</p>${btn('创建子行程', 'createChild', 'primary', !ownerChild)}`) :
    !view && s.target === 'child' && leader ? card('子行程未受邀', note('主行程领队也无权读取此子行程的项目或地点。')) :
    card(view ? (s.target === 'child' ? '私有子行程' : esc(s.name)) : '邀请预览',
      `${view ? `<p>${s.target === 'child' ? '独立时间线 · 步行看海' : '主行程 · 海港与步道'}</p>${s.child && s.target === 'main' && !ownerChild ? note('夏青这段另有安排。') : ''}` :
        `<p>${s.target === 'child' ? '子行程 · 夏青发的邀请' : `${esc(s.name)} · 周澄发的邀请`}</p>`}
      ${row(pill(`演示 CODE ${code}`), s.full ? pill('容量已满', true) : '')}
      ${!view ? row(btn('接受邀请', 'join', 'primary'), btn('试已失效的旧邀请', 'oldInvite')) : ''}
      ${s.target === 'main' && leader ? row(btn('重置 CODE', 'rotate'), btn('撤销亲友观察', 'observeOff', '', !s.observer),
        btn('移出示例团员', 'quit', 'danger', !s.joined)) : ''}
      ${s.target === 'main' && ownerChild ? row(btn('邀请亲友观察', 'observeOn'), btn('撤销亲友观察', 'observeOff', '', !s.observer),
        btn('退出团队并撤销关联', 'quit', 'danger')) : ''}
      ${s.target === 'child' && ownerChild ? row(btn('删除子行程', 'deleteChild', 'danger')) : ''}`));
}

function reviewList(s) {
  const statusNames = { pending: '待领队决定', applied: '已生效', rejected: '已拒绝', conflict: '冲突待调整' };
  if (!s.proposals.length) return note('暂时没有改动；正式日程保持原版本。');
  return s.proposals.map((p, index) => card(`${p.type} · ${p.title}`,
    `${pill(statusNames[p.status], p.status === 'conflict')}
    ${p.status === 'pending' ? row(btn('通过这条', 'approve', 'primary', s.role !== 'lead', index), btn('拒绝这条', 'reject', '', s.role !== 'lead', index)) : ''}
    ${p.status === 'conflict' ? row(btn('按最新版本重新提交', 'retryChange', '', s.role === 'friend', index)) : ''}`)).join('');
}

function intake(s) {
  return intro('行程变更台', `已生效版本 v${s.version} · AI 识别结果仅作建议`) +
    choices('tab', s.tab, [['chat', 'App 对话'], ['mail', '邮件'], ['oauth', '插件'], ['training', '训练用途']], '材料入口') +
    (s.tab === 'chat' ? card('上传虚构材料', `<p>演示识别：一条新增接驳、一条取消游览。两条分别决定。</p>
      ${row(btn('识别并提交两条示例', 'propose', 'primary', s.role === 'friend'),
        btn('领队明确新增一条', 'direct', '', s.role !== 'lead'))}`) :
    s.tab === 'mail' ? card('转发给公共邮箱', `<p>主题带目标行程 CODE；核验发件人、绑定邮箱与当前成员资格。</p>
      ${row(btn('模拟邮件进入', 'mail', 'primary'), btn('重复投递同一封', 'mail'))}
      <p class="fine">${s.material ? '普通确认单已入库；未通过的改动仍待决定。' : '尚无导入。不会读取收件箱。'}</p>`) :
    s.tab === 'oauth' ? card('授权给外部插件', `<p>模拟 Codex / WorkBuddy；只选本次行程，不授权证件与位置。</p>
      ${pill(({ none: '未连接', read: '只读', write: '读写', revoked: '已撤销' })[s.oauth])}
      ${row(btn('授权只读', 'oauth-read'), btn('授权读写', 'oauth-write'), btn('撤销授权', 'oauth-revoke', 'danger'))}
      ${row(btn('插件读取日程', 'oauth-get'), btn('插件提交一项修改', 'oauth-change'))}`) :
    card('另行选择训练用途', `<p>推理照常；证件、原件和可识别未成年人材料不进训练集。</p>
      ${pill(s.consent ? '已模拟留存授权（训练仍未启用）' : '未授权训练')}
      ${row(btn('查看并模拟授权清洁样本', 'trainAgree'), btn('拒绝或撤回', 'trainRefuse'))}`)) +
    (s.role === 'friend' ? note('只有观察关系，不能查看材料或改动请求。', true) : reviewList(s));
}

const map = (day) => `<svg class="map" viewBox="0 0 336 156" role="img" aria-label="示意图，不是实时地图">
  <path fill="#c6dce7" d="M237 0C178 40 270 69 202 118c-12 9-25 24-37 38h171V0z"/>
  <path stroke="#b6cebf" stroke-width="1" fill="none" d="M0 64h336M0 97h336M60 0v156M134 0v156M295 0v156M0 142 336 22"/>
  <path class="route" d="M48 113Q89 37 151 71${day === 'all' ? 'T277 47' : ''}"/>
  <circle class="dot" cx="48" cy="113" r="6"/><circle class="dot" cx="151" cy="71" r="6"/>
  <text x="20" y="136">海港站</text><text x="158" y="90">海滨酒店</text>
  ${day === 'all' ? '<circle class="dot" cx="277" cy="47" r="6"/><text x="252" y="34">步道</text>' : ''}
</svg>`;

function itinerary(s) {
  const geo = s.coords && s.day !== 'd2';
  return intro('南岛周末', `当地时间 · 视图 v${s.local}`) +
    choices('day', s.day, [['all', '全程'], ['d1', '第 1 天'], ['d2', '第 2 天']], '切换日期') +
    (s.offline ? note('离线 · 显示最近版本。仅可读，证件和原件未缓存。', true) : s.remote > s.local ?
      note(`行程有更新。 ${btn('刷新到最新版本', 'refresh')}`) : '') +
    (geo ? map(s.day) : note('暂无地图坐标，文字行程仍可用。')) +
    card(s.day === 'd2' ? '10:00 · 步道（待安排）' : '14:20 · 抵达海港站',
      `<p class="fine">夜航到达、住宿入住和退房分别显示在对应当地日期。</p>
      ${row(btn('查看项目详情', 'tripDetail'), geo ? btn('↗ 发起导航', 'map', 'primary') : '')}${s.detail ? note('示例地点／地址来源：确认单 · 无实时地图数据。') : ''}`) +
    card('准备清单', `${pill(s.checked ? '3 人里 2 人已准备' : '3 人里 1 人已准备')}
      ${row(btn(s.checked ? '取消我的准备标记' : '勾选我的准备项', 'checklist', 'primary', s.offline),
        btn('新增换洗衣物', 'addChecklist', '', s.offline || s.item))}
      ${s.item ? '<p>换洗衣物 · 新增的个人准备项</p>' : ''}`) +
    card('缺口与场景照应', s.fixed ? note('接驳已补齐，缺口不再显示。') : s.hidden ?
      `<p>已对我隐藏接驳缺口，其他人仍能看到。</p>${btn('恢复提示', 'unhide', '', s.offline)}` :
      `<p>去酒店的接驳还未安排。</p>${row(btn('先这样', 'hide', '', s.offline), btn('模拟接驳已安排', 'fix', '', s.offline))}`) +
    (s.mapDialog ? `<dialog id="map-dialog" aria-label="微信地图应用选择演示"><p>微信地图应用选择 · 模拟</p>${list(['设备上的地图应用', '当前目的地：海港站'])}${btn('关闭', 'closeMap')}</dialog>` : '');
}

function entry(s) {
  const friend = s.role === 'friend';
  const owner = s.role === 'owner' || s.role === 'keeper';
  const privateData = owner && !s.offline && s.selected;
  const normal = s.case === 'foreign' || s.case === 'missing';
  return intro('行前与入境', '票据与填写对照，实际办理以官方为准') +
    choices('tab', s.tab, [['guide', '入境指南'], ['reservations', '已订确认'], ['notice', '天气和漫游']], '行前内容') +
    (s.tab === 'reservations' ? card('行前确认单', friend ? note('观察者无权查看原件或附件。', true) :
      `<p>示例机票 · 示例酒店 · 接驳与租车待定</p>${row(btn('打开可共享确认单', 'receipt', '', s.offline), btn('尝试混有证件的原件', 'mixed'))}
      ${s.attachment ? note('共享版本：已移除实际证件字段。无下单入口。') : ''}`) :
    s.tab === 'notice' ? card('行前提醒', `<p>${s.verified ? '虚构天气示例：当天可能有雨。实际数据源与更新时间在正式接入后显示。' : '天气暂不可用，不推断。'}</p>
      <p>漫游：出发前向运营商核对。签证、疫苗与申报按官方模板，不代办、不提交。</p>`) :
    friend ? card('指南不可见', note('亲友不能查看人员指南或证件。', true)) :
    !normal ? card('无入境指南', note(s.case === 'domestic' ? '境内行程，不显示入境指南或签证建议。' : '仅中转，目的地模板未指定过境手续。')) :
    card(s.case === 'missing' ? '入境资料卡' : '落地填写指南',
      `${note(s.case === 'missing' ? '没有已核对模板，请以官方办理方式为准。' : '本次入境 · 中文 / English。')}${list([
        '到达日：示例 5 月 2 日（来源：机票）', '目的地首晚住宿：还没有',
        ...(privateData ? ['护照值：SAMPLE-ONLY（来源：本人或代管证件库）'] : []),
      ])}${s.offline ? note('离线仅看一般说明，不提供任何证件字段。', true) : ''}
      ${row(btn('复制有权字段（模拟）', 'copyGuide', 'primary', !privateData),
        btn(s.selected ? '取消本次证件选用' : '选择演示证件', 'entrySelect', '', !owner || s.offline))}
      <p class="fine">这是对照填写的底稿，不会提交给海关或航空公司。</p>`));
}

function onTrip(s) {
  const own = s.role === 'self';
  const allowed = s.snapshot && (own || s.role === 'allowed' && s.share === 'specific' || s.role === 'member' && s.share === 'group');
  return intro('行中工具', '皇后镇 · 第 2 天（演示）') +
    choices('tab', s.tab, [['tools', '当地工具'], ['safety', '报平安'], ['position', '位置共享']], '行中页面') +
    (s.tab === 'tools' ?
      card('目的地资料', `<p>时差、货币、电压、使领馆和紧急电话来自维护资料；无来源就标缺失。</p>
        ${row(btn('查紧急联系', 'directory'), btn('选打车服务', 'ride'), btn('翻译示例菜单', 'translate'))}
        ${s.directory ? note('当地紧急联系 · 生产需核对官方来源。演示不会拨号。') : ''}
        ${s.translated ? note('AI 翻译示例：Pumpkin soup → 南瓜汤。保留原文；过敏原向餐厅核实。') : ''}`) +
      card('今天', `<p>天气：演示阵雨 · 更新于 08:00。问路卡支持中文、英文及已维护的当地语言。</p>
        ${row(btn('展示问路卡', 'askWay'), btn('查看订单', 'orders'))}`) :
    s.tab === 'safety' ? card(own ? '主动发一条报平安' : '报平安收件视图',
      own ? `<p>收件人：已授权的亲友林简。不会附带位置。</p>${row(btn('发送报平安', 'sendSafety', 'primary'), btn('检查未授权收件人', 'denySafety'))}
        ${s.signed ? note(s.subscribed ? '已保存应用内消息；演示微信订阅已送达。' : '已保存应用内消息；未订阅微信通知。') : ''}` :
      (s.signed && s.role === 'allowed' ? note('周澄：我已平安到达。') : note('当前账号未收到这条消息。'))) :
    card('只保留最新位置', own ?
      `${choices('share', s.share, [['off', '关闭'], ['specific', '指定亲友'], ['group', '全部团员']], '位置范围')}
      ${row(btn(s.permission ? '拒绝／撤回系统定位' : '授予定位（演示）', 'locationPermission'),
        btn('模拟再次打开', 'locationOpen', 'primary'), btn('撤销共享', 'locationRevoke', 'danger', s.share === 'off'))}
      ${allowed ? note('最近快照：演示海港站 · 前台打开时。') : note('当前没有共享位置。')}` :
      (allowed ? note('最近快照：演示海港站 · 前台打开时。') : note('无已授权的位置快照，不展示旧位置。', true))));
}

function minorUnits(amount) {
  const match = /^([0-9]{1,6})(?:\.([0-9]{1,2}))?$/.exec(amount.trim());
  if (!match) return null;
  const value = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return value > 0 ? value : null;
}
const money = (minor) => `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, '0')}`;
function parts(cost) {
  const normal = Math.floor(cost.minor / cost.members.length);
  const excess = cost.minor % cost.members.length;
  return cost.members.map((person, i) => `${members[person]} ${money(normal + (i < excess ? 1 : 0))}`).join(' · ');
}
function expenses(s) {
  const editable = s.role === 'lead' || s.role === 'member';
  const numbers = new Map();
  for (const cost of s.costs) numbers.set(cost.currency, (numbers.get(cost.currency) ?? 0) + cost.minor);
  return intro('同行消费与回顾', '记录、均摊与确认，不办理支付') +
    choices('tab', s.tab, [['expenses', '消费记录'], ['report', '报表'], ['recap', '回顾']], '行后页面') +
    (!editable ? note('观察者无权查看或编辑此行程的消费记录及私有回顾。', true) :
    s.tab === 'expenses' ? card('记一笔',
      `${input('消费名称', 'cost-title', s.draft.title, 'maxlength="80"')}
      ${input('实际金额', 'cost-amount', s.draft.amount, 'inputmode="decimal"')}
      ${select('币种', 'cost-currency', '', s.draft.currency, [['CNY', 'CNY 人民币'], ['AUD', 'AUD 澳元'], ['NZD', 'NZD 新西兰元']])}
      ${choices('split', s.split, [['all', '全员均摊'], ['some', '部分人均摊']], '分摊范围')}
      ${s.split === 'some' ? `<fieldset><legend>选择分摊人</legend>${members.map((person, i) =>
        `<label class="check"><input type="checkbox" class="payer" value="${i}" ${s.selected.includes(i) ? 'checked' : ''}>${person}</label>`).join('')}</fieldset>` : ''}
      ${row(btn('预览分摊', 'previewExpense'), btn('新增记录', 'expense', 'primary'), btn('按表单修改首笔', 'editExpense', '', !s.costs.length))}`) :
    s.tab === 'report' ? card(`报表版本 v${s.version}`, `${pill(s.ended ? s.confirmed === s.version ? '当前版已确认' : '当前版待确认' : '行程未结束')}
      ${list(s.costs.map((c) => `${esc(c.title)} · ${c.currency} ${money(c.minor)} · ${c.members.length} 人<br><span class="fine">${parts(c)}</span>`))}
      <p>分币种合计：${Array.from(numbers, ([c, n]) => `${c} ${money(n)}`).join(' / ')}</p>
      ${row(btn('模拟已返程', 'tripEnded', '', s.ended), btn('确认当前版本', 'confirmReport', 'primary', !s.ended || s.confirmed === s.version))}
      <p class="fine">仅消费记录和分摊报表，无支付、催款或结算入口。</p>`) :
    card('行程回顾', `${pill(({ empty: '未生成', preview: '待确认预览', saved: '已保存', shared: '已模拟分享' })[s.recap])}
      ${s.recap === 'empty' ? '' : '<p>第 1 天：抵达海港。第 2 天：沿海步道。只使用有权查看的项目。</p><p class="fine">未包含证件、邀请 CODE 或实时位置。</p>'}
      ${choices('channel', s.channel, [['friend', '微信好友'], ['group', '微信群'], ['moments', '朋友圈']], '回顾分享渠道')}
      ${row(btn('生成回顾预览', 'generateRecap'), btn('确认回顾', 'saveRecap', 'primary', s.recap !== 'preview'),
        btn('模拟分享到' + ({ friend: '好友', group: '微信群', moments: '朋友圈' })[s.channel], 'shareRecap', '', !['saved','shared'].includes(s.recap)))}`));
}

const screens = { '01': account, '02': team, '03': intake, '04': itinerary, '05': entry, '06': onTrip, '07': expenses };
const yesNo = (a, b) => [['true', a], ['false', b]];
const roleOptions = {
  '01': [['owner', '证件本人'], ['keeper', '保管者'], ['lead', '主行程领队'], ['friend', '亲友']],
  '02': [['lead', '主行程领队'], ['member', '拟加入的团员'], ['external', '仅受子行程邀请'], ['friend', '亲友观察者']],
  '03': [['member', '团员'], ['lead', '目标行程领队'], ['friend', '亲友']],
  '05': [['owner', '证件本人'], ['keeper', '授权保管人'], ['lead', '行程领队'], ['member', '其他团员'], ['friend', '亲友']],
  '06': [['self', '发起人'], ['allowed', '被指定的亲友'], ['member', '同团团员'], ['unallowed', '未授权的亲友']],
  '07': [['lead', '领队'], ['member', '团员'], ['friend', '亲友']],
};
function render() {
  const s = state[moduleId];
  const [title, phase, description, file, hint] = catalogue[moduleId];
  nav.innerHTML = Object.entries(catalogue).map(([id, entry]) =>
    `<a href="#${id}" ${id === moduleId ? 'aria-current="page"' : ''}><small>${id}</small>${entry[0]}</a>`).join('');
  heading.innerHTML = `<p class="eyebrow">${moduleId} / ${phase}</p><h1>${title}</h1><p>${description}</p>`;
  screen.innerHTML = screens[moduleId](s);
  let cases = s.role ? selector('模拟用户身份', 'role', s.role, roleOptions[moduleId]) : '';
  if (moduleId === '02') cases += selector('容量', 'full', s.full, yesNo('满员', '未满'));
  if (moduleId === '03') cases += selector('邮件来源', 'mail', s.mail, [['verified', '已核验成员'], ['unbound','未绑定'], ['outsider','非目标行程成员'], ['forged','发件验证失败']]) +
    selector('下一次决定', 'conflict', s.conflict, yesNo('模拟版本冲突', '正常')) + selector('插件串接', 'foreign', s.foreign, yesNo('境外链路未核定', '演示已允许的范围'));
  if (['04', '05'].includes(moduleId)) cases += selector('网络', 'offline', s.offline, yesNo('离线', '在线'));
  if (moduleId === '04') cases += selector('地图坐标', 'coords', s.coords, yesNo('含有效坐标', '没有有效坐标')) + row(btn('模拟服务端发新版', 'newVersion'));
  if (moduleId === '05') cases += selector('目的地情景', 'case', s.case, [['foreign','有模板且入境'],['missing','无模板'],['transit','仅中转'],['domestic','境内']]) +
    selector('提示来源', 'verified', s.verified, yesNo('有示例', '数据未维护'));
  if (moduleId === '06') cases += selector('通知订阅', 'subscribed', s.subscribed, yesNo('有一次可用订阅', '未订阅')) + selector('目的地跳转', 'ride', s.ride, yesNo('设备支持', '设备不支持'));
  controls.innerHTML = `<h2>试验条件</h2><p class="fine">${hint}</p>${cases}${row(btn('重置此切片', 'reset'))}`;
  resources.innerHTML = `<h2>随手查阅</h2><a href="./${file}">PRD 正文</a><a href="./diagrams/${moduleId}-workflow.html">交互流程图</a><a href="./diagrams/${moduleId}-lifecycle.html">状态转移图</a>`;
  result.textContent = message || '选择一个操作，查看状态变化。';
  if (s.mapDialog) screen.querySelector('dialog')?.showModal();
}

function nextAction(action, raw) {
  const s = state[moduleId];
  const n = Number(raw);
  const reviewer = s.role === 'lead';
  const contributor = ['lead', 'member'].includes(s.role);
  const selectedDocOwner = ['owner','keeper'].includes(s.role) && (!s.doc || s.holder === s.role);
  const proposed = (title, type, status = 'pending') => s.proposals.push({ title, type, status });
  const createTwo = () => {
    if (s.proposals.length) return say('同一份材料已识别，未重复创建提议。');
    proposed('到达后接驳', '新增');
    proposed('下午游览', '删除');
    say('已分别建立两条拟改动；当前正式版本未变化。');
  };
  switch (action) {
    case 'reset': state[moduleId] = structuredClone(fixtures[moduleId]); return say('本切片已恢复到初始演示状态。');
    case 'bindEmail': s.email = true; return say('模拟验证码验证成功；不发送真实邮件。');
    case 'bindPhone': s.phone = true; return say('模拟微信手机号验证；未上传任何真实号码。');
    case 'preference': s.preference = true; return say('已保存模拟偏好，仅用于个人选择及行程建议。');
    case 'consentDoc': s.consent = 'yes'; s.declined = false; return say('已记录本次证件用途的单独同意。');
    case 'declineDoc': s.consent = 'no'; s.declined = true; s.proof = false; return say('拒绝或跳过证件处理，普通行程仍可用。');
    case 'proofDoc': s.proof = true; return say('模拟核验了成年本人授权或儿童监护人资格。');
    case 'saveDoc':
      if (!selectedDocOwner || s.consent !== 'yes' || (s.role === 'keeper' && !s.proof)) return say('授权尚未完成。');
      Object.assign(s, { doc: true, holder: s.role, expired: false });
      return say('已保存在授权用户的私有库，未保留原图。');
    case 'linkDoc':
      if (!selectedDocOwner || !s.doc) return say('当前用户无权选用。');
      s.selected = !s.selected; return say(s.selected ? '已选入本次行程；没有加入团员名单。' : '本次引用已关闭，账号证件保留。');
    case 'expireDoc': s.expired = true; return say('证件现在显示已过期；仍可以选用。');
    case 'revokeDoc':
      if (!selectedDocOwner) return say('无法撤销其他用户的证件。');
      Object.assign(s, { doc: false, selected: false, proof: false, consent: 'unset', expired: false });
      return say('已关闭私人证件及行程引用访问；演示不做真实数据库清除。');
    case 'rights': s.request = true; return say('已模拟受理权利请求。');
    case 'createTeam': {
      const name = text('team-name').trim();
      if (!reviewer || !name) return say('请输入 1–20 字别名。');
      Object.assign(s, { name, created: true, target: 'main' });
      return say('团队、主行程和本次邀请同时创建。');
    }
    case 'rotate':
      s.codeVersion += 1; s.retired = false; return say('旧邀请码已失效；在队用户仍保留资格。');
    case 'join':
      if (s.full) return say('行程人数已满；未写入成员。');
      if (s.target === 'main' && s.role === 'member' && !s.retired) { s.joined = true; return say('已加入主行程；重复操作不会增加人数。'); }
      if (s.target === 'child' && s.role === 'external' && s.child) { s.childJoined = true; return say('已加入子行程；没有获得主行程访问权。'); }
      return say('没有当前目标行程的有效邀请。');
    case 'oldInvite': return say('这个邀请已失效；不返回日程或材料。');
    case 'createChild':
      if (!s.joined || s.role !== 'member') return say('只有本团队团员能发起。');
      s.child = true; return say('子行程已建，未受邀的人不见内容。');
    case 'deleteChild': s.child = false; s.childJoined = false; return say('子行程访问已取消；参与者可获退出通知。');
    case 'quit':
      Object.assign(s, { joined: false, child: false, childJoined: false, retired: true, observer: false });
      return say('已撤回团员、其发起子行程和相关观察访问；账号证件不受影响。');
    case 'observeOn': s.observer = true; return say('亲友可观察该团员自己的时间线，不会获得位置或附件权限。');
    case 'observeOff': s.observer = false; return say('亲友的观察权限已撤销。');
    case 'propose': if (contributor) return createTwo(); return say('没有提交权限。');
    case 'direct':
      if (!reviewer) return say('只有当前行程领队能明确直接写入。');
      proposed('领队指定的午餐', '新增', 'applied'); s.version += 1; return say(`只写入明确指令的这一条，版本 v${s.version}。`);
    case 'approve':
    case 'reject': {
      const proposal = s.proposals[n];
      if (!reviewer || !proposal || proposal.status !== 'pending') return say('这条不处于可决定状态。');
      if (action === 'reject') { proposal.status = 'rejected'; return say('已拒绝这条；不改变正式行程。'); }
      if (s.conflict) { proposal.status = 'conflict'; return say('这一条与最新版本冲突，其余条目仍保持原状。'); }
      proposal.status = 'applied'; s.version += 1;
      return say(`只通过这一条，正式行程版本 v${s.version}。`);
    }
    case 'retryChange':
      if (contributor && s.proposals[n]?.status === 'conflict') { s.proposals[n].status = 'pending'; s.conflict = false; }
      return say('审核项重新以最新版本为基准，原已生效项不变。');
    case 'mail':
      if (s.mail !== 'verified' || !contributor) return say('无法核验发件人、绑定关系或目标行程成员资格，未挂材料。');
      if (s.material) return say('识别到重复投递，未重复挂材料或安排。');
      s.material = true;
      if (reviewer) { proposed('邮件确认的返程接驳', '新增', 'applied'); s.version += 1; return say('该行程领队的明确订单已单条导入。'); }
      proposed('邮件确认的返程接驳', '新增'); return say('材料已收到，日程改动待领队决定。');
    case 'oauth-read':
    case 'oauth-write':
      if (!contributor || s.foreign) return say('未授权：无当前行程资格或该境外路径尚未核定。');
      s.oauth = action === 'oauth-read' ? 'read' : 'write';
      return say('已模拟用户二次授权；范围只含指定行程项目。');
    case 'oauth-revoke': s.oauth = 'revoked'; return say('插件的后续读取和写入已撤销。');
    case 'oauth-get':
    case 'oauth-change':
      if (!contributor || s.foreign || ['none','revoked'].includes(s.oauth)) return say('插件请求被拒绝：无有效授权或该地域不允许。');
      if (action === 'oauth-get') return say('插件只收到日程摘要和项目，不含证件、附件或位置。');
      if (s.oauth !== 'write') return say('只读授权不能提交修改。');
      proposed('插件明确提交的接驳时间', '修改', reviewer ? 'applied' : 'pending');
      if (reviewer) s.version += 1;
      return say(reviewer ? '代表领队的明确改动已单条生效。' : '改动已代团员提交，待当前领队逐条决定。');
    case 'trainAgree': s.consent = true; return say('仅演示授权记录。没有训练流水线，不会上传材料。');
    case 'trainRefuse': s.consent = false; return say('训练未授权；对话、导入和正式行程照常使用。');
    case 'refresh': if (!s.offline) s.local = s.remote; return say('已按版本刷新，保留当前日期与清单状态。');
    case 'newVersion': s.remote += 1; return say('服务端出现新版；当前视图保持，用户可自行刷新。');
    case 'checklist': if (!s.offline) s.checked = !s.checked; return say(s.offline ? '离线不受理' : '只变更自己的准备状态。');
    case 'addChecklist': if (!s.offline) s.item = true; return say('添加了一项；不会重置别人的勾选。');
    case 'hide': s.hidden = true; return say('该提示只对我收起。');
    case 'unhide': s.hidden = false; return say('恢复本人的提示。');
    case 'fix': s.fixed = true; s.local = ++s.remote; return say('接驳已补齐，过时提示已收起。');
    case 'tripDetail': s.detail = !s.detail; return say('项目文字不依赖地图服务。');
    case 'map': s.mapDialog = true; return say('演示微信内置地图选择；没有实际调用设备。');
    case 'closeMap': s.mapDialog = false; return say('导航未改动行程。');
    case 'entrySelect':
      s.selected = !s.selected; return say(s.selected ? '证件仅供此次入境的授权指南取值。' : '取消选用后，本次指南不再返回证件字段。');
    case 'copyGuide': return say('模拟复制当前授权字段，不写入真实剪贴板。');
    case 'receipt': s.attachment = !s.attachment; return say('只打开可共享版本，没有读取证件原件。');
    case 'mixed': return say('原件混有证件且未能安全拆分，禁止共享。');
    case 'directory': s.directory = !s.directory; return say('联系资料以维护来源为准，演示不拨号。');
    case 'ride': return say(s.ride ? '模拟打开设备支持的打车服务；没有下单。' : '设备不支持跳转，显示地址可供手动查找。');
    case 'translate': s.translated = !s.translated; return say('AI 翻译和原文并排，不能代为判断过敏安全。');
    case 'askWay': return say('示例：请问怎么去海港站？ / How do I get to the harbour station?');
    case 'orders': return say('按材料权限集中查看确认单；没有下单入口。');
    case 'denySafety': return say('未授权的收件人不会收到应用内消息或微信通知。');
    case 'sendSafety':
      if (s.signed) return say('已存在相同报平安记录，未重复发通知。');
      s.signed = true; return say('已模拟一次报平安，位置没有附加。');
    case 'locationPermission':
      s.permission = !s.permission;
      if (!s.permission) s.snapshot = false;
      return say(s.permission ? '已授权；只在再次打开且开启共享时尝试采集。' : '定位授权已撤回，旧快照不可见。');
    case 'locationOpen':
      s.snapshot = s.permission && s.share !== 'off';
      return say(s.snapshot ? '仅保存当前这一份最新快照。' : '没有开启共享或定位权限，不采集、不猜测。');
    case 'locationRevoke':
      s.share = 'off'; s.snapshot = false; return say('关闭共享后，原查看者立即读不到旧快照。');
    case 'expense':
    case 'editExpense':
    case 'previewExpense': {
      if (!contributor) return say('当前账号不能编辑消费。');
      const title = text('cost-title').trim();
      const amount = minorUnits(text('cost-amount'));
      const currency = text('cost-currency');
      const people = s.split === 'all' ? [0,1,2] : [...screen.querySelectorAll('.payer:checked')].map((e) => Number(e.value));
      s.selected = people;
      if (!title || !amount || !people.length || !['CNY','AUD','NZD'].includes(currency)) return say('需要消费名称、正金额、币种和至少一位分摊人。');
      const expense = { title, currency, minor: amount, members: people };
      if (action === 'previewExpense') return say(`${currency} ${money(amount)}，${people.length} 人：${parts(expense)}。`);
      if (action === 'editExpense') s.costs[0] = expense;
      else s.costs.push(expense);
      s.version += 1;
      return say(`已保存到 v${s.version}。修改后旧版本确认不会沿用。`);
    }
    case 'tripEnded': s.ended = true; return say('现在可确认当前版本的消费报表。');
    case 'confirmReport': if (s.ended && contributor) s.confirmed = s.version; return say('已记录本次确认，不产生转账或收款。');
    case 'generateRecap': s.recap = 'preview'; return say('预览只来自可见日程，已过滤敏感字段。');
    case 'saveRecap': s.recap = 'saved'; return say('回顾已保存为私有；没有自动发布。');
    case 'shareRecap':
      s.recap = 'shared';
      return say(`仅演示向${({ friend: '好友', group: '微信群', moments: '朋友圈' })[s.channel]}分享；无邀请 CODE、证件或位置共享数据。`);
    default: return say('没有匹配的操作。');
  }
}

function setCase(key, value) {
  const s = state[moduleId];
  if (typeof s[key] === 'boolean') s[key] = value === 'true';
  else s[key] = value;
  if (moduleId === '01' && key === 'role' && !s.doc) { s.consent = 'unset'; s.proof = false; s.declined = false; }
  if (moduleId === '04' && key === 'offline') s.mapDialog = false;
  if (moduleId === '05' && ['role','tab','offline'].includes(key)) s.attachment = false;
  if (moduleId === '06' && key === 'share') s.snapshot = false;
  if (moduleId === '07' && key === 'channel' && s.recap !== 'empty') {
    s.recap = 'preview';
    return say('分享渠道改变，按新渠道预览并再次确认。');
  }
  say('已切换试验条件。');
}

function focusEquivalent(kind, key, value) {
  const candidates = [...document.querySelectorAll(`[data-${kind}]`)];
  candidates.find((candidate) => candidate.dataset[kind] === key &&
    (candidate.tagName === 'SELECT' || candidate.dataset.value === value) && !candidate.disabled)?.focus({ preventScroll: true });
}
document.addEventListener('click', (event) => {
  const target = event.target.closest('button');
  if (!target || target.disabled) return;
  const { action, key, value } = target.dataset;
  if (!action && !key) return;
  if (action) nextAction(action, value);
  else setCase(key, value);
  render();
  if (!state[moduleId].mapDialog) focusEquivalent(action ? 'action' : 'key', action || key, value);
});
document.addEventListener('change', (event) => {
  const target = event.target;
  if (target.id === 'cost-currency') state['07'].draft.currency = target.value;
  if (target.matches('.payer')) {
    state['07'].selected = [...screen.querySelectorAll('.payer:checked')].map((e) => Number(e.value));
    return;
  }
  if (target.tagName !== 'SELECT' || !target.dataset.key) return;
  const { key } = target.dataset;
  setCase(key, target.value);
  render();
  focusEquivalent('key', key);
});
document.addEventListener('input', ({ target }) => {
  if (target.id === 'cost-title') state['07'].draft.title = target.value;
  if (target.id === 'cost-amount') state['07'].draft.amount = target.value;
});
document.addEventListener('cancel', (event) => {
  if (event.target.id !== 'map-dialog') return;
  event.preventDefault();
  nextAction('closeMap');
  render();
  focusEquivalent('action', 'map', '');
}, true);
function route() {
  const candidate = location.hash.slice(1);
  if (Object.hasOwn(catalogue, candidate)) {
    seen[moduleId] = message;
    moduleId = candidate;
    message = seen[candidate] ?? '';
  }
  render();
}
window.addEventListener('hashchange', route);
route();
