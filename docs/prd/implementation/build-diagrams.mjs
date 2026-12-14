import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('./diagrams/', import.meta.url));
const cli = join(process.env.ARCHIFY_HOME ?? join(homedir(), '.claude/skills/archify4workbuddy__skillhub'), 'bin/archify.mjs');
const env = { ...process.env, ARCHIFY_UPDATE_CHECK_DISABLED: '1' };
const meta = (title) => ({ title, locale: 'zh-CN', quality_profile: 'showcase' });

// Each lane is a semantic layer of the interaction, not an infrastructure hop.
// Node tuple: id, lane, column, semantic kind, title, explanation.
const workflows = {
  '02': ['团队与子行程交互流程', ['邀请操作', '权限与行程', '撤销与隔离'], [
    ['new', 0, 0, 'frontend', '创建或选中行程', '主行程 / 子行程'],
    ['send', 0, 1, 'frontend', '发送邀请', '指定目标行程'],
    ['accept', 1, 2, 'security', '核验后接受', '重复接受仍是一人'],
    ['see', 1, 3, 'backend', '显示目标时间线', '按当次身份读取'],
    ['leave', 1, 4, 'frontend', '退出或移出', '先显示影响范围'],
    ['revoke', 2, 4, 'security', '收回访问', '处理关联子行程'],
  ], [['new','send','生成 CODE'],['send','accept','打开邀请'],['accept','see','加入成功'],['see','leave','管理成员'],['leave','revoke','撤销授权']], ['new','send','accept','see','leave','revoke'],
  ['未受邀的子行程', '主行程只给冲突时的「另有安排」，不返回子行程链接或地点。']],
  '03': ['材料导入与逐条决定', ['提供材料', '改动判定', '例外处理'], [
    ['source', 0, 0, 'frontend', '提供材料', '对话 / 邮件 / 插件'],
    ['parse', 0, 1, 'backend', '识别并核验来源', '不确定需核对'],
    ['split', 1, 2, 'backend', '拆成单条改动', '新增 / 修改 / 删除'],
    ['judge', 1, 3, 'security', '目标领队决定', '按行程及角色校验'],
    ['apply', 1, 4, 'database', '单条生效', '其他改动保持原状'],
    ['retry', 2, 4, 'security', '冲突待调整', '保留已生效版本'],
  ], [['source','parse','验证来源'],['parse','split','准备改动'],['split','judge','提交一条'],['judge','apply','通过'],['judge','retry','版本不符']], ['source','parse','split','judge','apply'],
  ['领队直接改动', '领队明确发起的该条直接应用；仅上传材料、模型建议或读不清不写入。']],
  '04': ['地图、清单与提醒交互流程', ['行程页面', '日期与列表', '降级与隐私'], [
    ['enter', 0, 0, 'frontend', '打开行程', '有缓存先显示'],
    ['day', 0, 1, 'frontend', '切换全程或某天', '按当地日期'],
    ['list', 1, 2, 'frontend', '显示地图与列表', '缺坐标保留文字'],
    ['place', 1, 3, 'frontend', '点目的地导航', '只在坐标有效时'],
    ['wx', 1, 4, 'external', '微信地图选择', '按设备能力返回'],
    ['offline', 2, 2, 'security', '离线只读', '快照不含证件'],
  ], [['enter','day','查看安排'],['day','list','切换日期'],['list','place','选择地点'],['place','wx','打开导航'],['list','offline','断网']], ['enter','day','list','place','wx'],
  ['平行任务', '清单按人勾选；缺口「先这样」只影响自己。在线更新由用户点击。']],
  '05': ['行前与入境指南交互流程', ['行前安排', '指南校验', '无模板处理'], [
    ['day', 0, 0, 'frontend', '打开落地当天', '查看确认单与提示'],
    ['event', 0, 1, 'backend', '选择本次入境', '主行程 / 子行程'],
    ['template', 1, 2, 'database', '查目的地模板', '来源与核对时间'],
    ['access', 1, 3, 'security', '核验证件权限', '仅本人或保管者'],
    ['guide', 1, 4, 'frontend', '查看或复制字段', '只供对照，不提交'],
    ['general', 2, 2, 'frontend', '入境资料卡', '以官方办理方式为准'],
  ], [['day','event','选择入境'],['event','template','匹配地区'],['template','access','有模板'],['access','guide','受权取值'],['template','general','未维护']], ['day','event','template','access','guide'],
  ['无模板仍可用', '资料卡沿用同一字段权限与来源标注，不推断入境政策。']],
  '06': ['行中报平安与位置交互流程', ['主动操作', '授权检查', '送达方式'], [
    ['open', 0, 0, 'frontend', '打开行中工具', '查目的地或紧急联系'],
    ['pick', 0, 1, 'frontend', '选择收件人', '只选已授权的人'],
    ['validate', 1, 2, 'security', '复核接收权限', '不附带默认位置'],
    ['write', 1, 3, 'database', '生成应用内消息', '重复提交不重发'],
    ['notify', 1, 4, 'external', '按可用订阅通知', '没有订阅也能查看'],
    ['fallback', 2, 4, 'frontend', '应用内查看', '卡片仍校验收件人'],
  ], [['open','pick','主动选择'],['pick','validate','确认发送'],['validate','write','授权有效'],['write','notify','有订阅'],['notify','fallback','无订阅或失败']], ['open','pick','validate','write','notify'],
  ['位置是独立权限', '仅共享开启且前台打开时更新一份快照；撤销后旧位置不可读。']],
  '07': ['消费记录与回顾分享流程', ['团员共同记录', '生成归档内容', '分享检查'], [
    ['expense', 0, 0, 'frontend', '随时记一笔', '金额与币种'],
    ['split', 0, 1, 'frontend', '全员或指定均摊', '预览分摊人数'],
    ['report', 1, 2, 'database', '查看返程报表', '按币种和版本'],
    ['confirm', 1, 3, 'security', '确认当前版本', '更新后重新确认'],
    ['review', 1, 4, 'frontend', '预览行程回顾', '只含可见项目'],
    ['share', 2, 4, 'security', '预览后发出', '过滤证件与位置'],
  ], [['expense','split','录入消费'],['split','report','写入报表'],['report','confirm','编辑并确认'],['report','review','独立回顾'],['review','share','选分享渠道']], ['expense','split','report','confirm'],
  ['消费与回顾彼此独立', '确认报表不公开回顾，也不会产生付款、收款或结算。']],
};

// Lifecycle renderers draw the ordered upper rail; transitions below it are explicit.
const lifecycles = {
  '01': ['证件使用状态', [['empty','未录入','没有必要信息'],['consent','待授权','确认本人或代管资格'],['private','已保存','私有且可跨行程复用'],['linked','本次已选用','仅限目标行程'],['closed','已撤销或清理','关闭受影响的访问']],
    ['expired','已过期','仍可选用并提醒更新','neutral',0],
    [['private','expired','检测到期']],
    ['过期不是删除', '取消本次选用只断开本次引用；注销或撤回按数据保留政策处理。']],
  '02': ['邀请与成员状态', [['created','行程已创建','主行程与团队同时建'],['open','邀请有效','待对方打开'],['participant','正在验证邀请','核对当前 CODE'],['changing','已加入','退出前显示级联影响'],['removed','访问已撤销','关联授权失效']],
    ['bad','邀请失效','重置、满员或行程删除','failure',0],
    [['participant','bad','校验失败']],
    ['两种状态独立', '重置 CODE 使原邀请失效，不移出已有成员；退出才撤销成员资格。']],
  '03': ['单条日程改动状态', [['ingested','已接收','来源可追溯'],['ready','可提交','必要字段已核对'],['pending','待决定','当前行程领队'],['checked','校验写入','再查权限和版本'],['applied','已生效','写入一项并增版本']],
    [['rejected','已拒绝','当前条结束，不写日程','failure',0], ['conflict','冲突待调整','仅更新这一条的依据','waiting',1]],
    [['pending','rejected','领队拒绝'],['checked','conflict','版本不符'],['conflict','pending','重新提交']],
    ['逐项独立', '拒绝保持原日程；冲突只重审本条。明确的领队操作可直接应用。']],
  '04': ['行程读取与缓存状态', [['entry','准备进入','判定账号和缓存'],['loading','正在取数','不阻塞可读缓存'],['loaded','显示当前版本','地图与列表同步'],['dirty','新版本可用','等待用户刷新'],['refreshed','已刷新','保留日期与选择']],
    ['offline','离线只读','展示时间和缓存边界','neutral',0],
    [['loaded','offline','网络断开']],
    ['重连', '在线重新校验权限后可取更新；证件不进入任何离线态。']],
  '05': ['一次入境指南状态', [['planned','暂无入境事件','只展示行前信息'],['known','识别实际入境','经停需单独判定'],['matched','模板或资料卡就绪','字段有来源'],['ready','按权限阅读','受权用户才见证件值'],['closed','已归档清理','删除指南引用']],
    ['partial','字段待补充','仍可读，允许稍后更新','waiting',0],
    [['matched','partial','字段缺失']],
    ['独立归档', '返程后清理本趟指南和证件引用，不删除账号证件库。']],
  '06': ['位置快照共享状态', [['off','共享关闭','没有采集与读取'],['configured','已选共享范围','等授权或打开'],['waiting','等待前台定位','不猜测位置'],['current','最新快照可用','仅授权人能读'],['closed','已撤销','旧快照不可读']],
    ['noFix','没有有效位置','系统拒绝或信号不足','failure',0],
    [['waiting','noFix','无有效定位'],['noFix','configured','再次打开']],
    ['最小记录', '重新打开且仍授权才更新。仅留最新快照，不保存轨迹。']],
  '07': ['消费报表状态', [['draft','记录消费','行程成员可录入'],['live','当前报表','按币种查看'],['returned','返程待确认','展示当前版本'],['ready','确认当前版','记录确认版本'],['confirmed','已确认','不产生结算']],
    ['modified','修改后待确认','回到最新版本','waiting',1],
    [['ready','modified','同时有修改']],
    ['历史确认', '新版本不能继承旧确认；行后回顾分享是独立流程。']],
};

const workflowTypes = ['person', 'service', 'exception'];
function workflow(id, [title, laneNames, nodes, edges, mainPath, card]) {
  return {
    schema_version: 2, diagram_type: 'workflow', meta: meta(`${id} · ${title}`),
    lanes: laneNames.map((label, index) => ({ id: workflowTypes[index], label, ...(index === 2 ? { variant: 'exception' } : {}) })),
    mainPath,
    nodes: nodes.map(([nodeId, lane, col, type, label, sublabel]) => ({ id: nodeId, lane: workflowTypes[lane], col, type, label, sublabel })),
    edges: edges.map(([from, to, label]) => {
      const onMain = mainPath[mainPath.indexOf(from) + 1] === to && mainPath.includes(from);
      return { from, to, label, role: onMain ? 'main' : 'branch', ...(onMain ? {} : { variant: 'dashed' }) };
    }),
    cards: [{ dot: 'emerald', title: card[0], items: [card[1]] }],
  };
}
function lifecycle(id, [title, main, exception, transitions, card]) {
  const exceptions = Array.isArray(exception[0]) ? exception : [exception];
  return {
    schema_version: 1, diagram_type: 'lifecycle', meta: { ...meta(`${id} · ${title}`), viewBox: [980, 566] },
    lanes: [{ id: 'main', label: '主要状态' }, { id: 'events', label: '边界状态' }],
    states: [
      ...main.map(([stateId, stateLabel, stateSubLabel], index) => ({
        id: stateId, type: ['start', 'active', 'decision', 'active', 'success'][index], label: stateLabel,
        sublabel: stateSubLabel, lane: 'main', col: index, step: `0${index + 1}`,
      })),
      ...exceptions.map(([exceptionId, label, sublabel, type, col]) => ({ id: exceptionId, type, label, sublabel, lane: 'events', col })),
    ],
    transitions: transitions.map(([from, to, transitionLabel]) => ({ from, to, label: transitionLabel, labelDy: 27, variant: 'security' })),
    cards: [{ dot: 'amber', title: card[0], items: [card[1]] }],
  };
}

const specs = [
  ['01', 'workflow', null],
  ...Object.entries(workflows).map(([id, spec]) => [id, 'workflow', workflow(id, spec)]),
  ...Object.entries(lifecycles).map(([id, spec]) => [id, 'lifecycle', lifecycle(id, spec)]),
];
const plan = specs.map(([id, type, spec]) => {
  const stem = `${id}-${type}`;
  if (spec) {
    const destination = join(dir, `${stem}.json`);
    const text = `${JSON.stringify(spec, null, 2)}\n`;
    let existing;
    try { existing = readFileSync(destination, 'utf8'); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (existing !== text) writeFileSync(destination, text);
  }
  return { stem, type };
});

function run(args) {
  const execution = spawnSync(process.execPath, [cli, ...args, '--quality', 'showcase', '--json'], { env, encoding: 'utf8' });
  let receipt;
  try { receipt = JSON.parse(execution.stdout); } catch { receipt = {}; }
  const composition = receipt.composition?.summary ?? receipt.validation;
  const acceptedChecks = receipt.checks?.filter((item) => item.ok).length ?? receipt.validation?.checksPassed;
  const requiredChecks = receipt.checks?.length ?? receipt.validation?.checkCount;
  if (execution.status !== 0 || !receipt.ok || acceptedChecks !== 9 || requiredChecks !== 9 ||
      composition?.errors !== 0 || composition?.warnings !== 0) {
    console.error(execution.error ?? execution.stderr, execution.stdout);
    return null;
  }
  return receipt;
}

const accepted = plan.map(({ stem, type }) => {
  const receipt = run(['validate', type, join(dir, `${stem}.json`)]);
  if (receipt) console.log(`${stem}: 9/9 showcase, 0 errors, 0 warnings`);
  else console.error(`${stem}: validation failed`);
  return Boolean(receipt);
});
if (accepted.includes(false)) process.exit(1);
if (process.argv.includes('--deliver')) {
  const summary = plan.map(({ stem, type }) => {
    const receipt = run(['deliver', type, join(dir, `${stem}.json`), join(dir, `${stem}.html`)]);
    if (!receipt) return null;
    const pair = { type, spec: `${stem}.json`, html: `${stem}.html`,
      specification: { sha256: receipt.specification?.sha256, bytes: receipt.specification?.bytes },
      artifact: { sha256: receipt.artifact?.sha256, bytes: receipt.artifact?.bytes },
      validation: '9/9 showcase, 0 errors, 0 warnings' };
    if (!pair.specification.sha256 || !pair.artifact.sha256) {
      console.error(`Missing integrity receipt for ${stem}:`, receipt);
      return null;
    }
    console.log(`${stem}: delivered ${pair.artifact.sha256}`);
    return pair;
  });
  if (summary.includes(null)) process.exit(1);
  writeFileSync(join(dir, 'receipts.json'), `${JSON.stringify(summary, null, 2)}\n`);
}
