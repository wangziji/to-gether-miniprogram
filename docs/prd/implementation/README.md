# to-gather · 实施版 PRD

版本：2026-12-10。以[总需求](../2026-12-07-trip-planning-requirements.md)及[已确认交互](../2026-12-07-trip-planning-interaction.md)为范围来源；涉及中国大陆合规的设计以[法务审计意见](../../compliance/2026-12-10-privacy-ai-legal-audit.md)和上线时适用规则复核。本目录是实施与验收基线，不代表应用功能或法务手续已经完成。

打开[逐条评审工作台](./prototype.html)，在左栏展开模块或搜索编号，正文和两张图与右侧手机联动。点「重置」只恢复当前条目。点击图旁的「放大」可看大图；下方可展开当前模块实施细则、验收用例、性能要求和共同基线，不必另开 Markdown。手机窄屏点左上角目录，正文、手机与图按阅读顺序排列。

每条都有独立链接，如 [TEAM-01 创建团队](./prototype.html#TEAM-01)、[AI-03 拆成单条处理](./prototype.html#AI-03)、[TRIP-03 按天看地图](./prototype.html#TRIP-03) 和 [AFT-04 部分人员均摊](./prototype.html#AFT-04)。每条都是独立的演示情景，不共享输入资料；只使用虚构值，刷新页面即清空。只需分发 `prototype.html` 一个文件，不需要联网或本地服务器。模拟效果用于核对规则，不连接真实微信、模型、地图、邮箱、OAuth 或定位服务。

## 开发与验收顺序

1. **一期基础**：[01 账号、保管身份与隐私](./01-account-vault.md) → [02 团队、邀请与子行程](./02-teams.md)。先建立数据权利、撤销和目标行程权限。
2. **一期业务闭环**：[03 材料导入、逐条决定与 OAuth](./03-ingestion-review.md)与[04 地图、时间线、准备清单与提醒](./04-itinerary-readiness.md)可并行：03 按条发布版本，04 消费版本并维护自己独立的准备状态。随后 [05 行前确认单与入境指南](./05-pretrip-entry.md)组合证件、行程和模板。模型推理与训练分开；未经相应确认不调用境外接收方或启用真实用户数据训练，仍保留已合规的基础路径。
3. **二期**：[06 行中工具、报平安与位置](./06-ontrip-safety.md)，依赖 02 的亲友观察关系与 04/05 的地图及材料权限。基础导航仍在一期。
4. **三期**：[07 消费记录、报表与回顾分享](./07-expenses-recap.md)，沿用行程权限与材料边界。上线后任何行程阶段都能记录消费；返程后形成可编辑、可确认的报表，不做结算。

## 总需求归属

- **01**：D-08 至 D-13、ACC-01 至 ACC-06、DOC-01 至 DOC-11、LEG-01、LEG-03；微信隐私、委托、数据权利、证件持有权限与保存。
- **02**：D-01 至 D-05、D-07、TEAM-01 至 TEAM-12、TRIP-07 至 TRIP-12、SRV-01、SRV-06；团员权限、邀请 CODE 生命周期、亲友观察和子行程隔离。
- **03**：D-06、D-14、D-18、D-19、AI-01 至 AI-12、INT-01 至 INT-04、LEG-04、SRV-02 至 SRV-03；三种输入、材料与变更分离、逐条决定、训练与插件授权。
- **04**：TRIP-01 至 TRIP-06、GAP-01 至 GAP-06、CHK-01 至 CHK-02、SCN-01 至 SCN-03、SRV-04、SRV-07 至 SRV-11；地图和时区、提示、容量和离线。
- **05**：D-15、D-16、PRE-01 至 PRE-05、GDE-01 至 GDE-10、LEG-02、SRV-05；合格确认单、行前提醒、模板、入境指南。行中打车由 06 实现。
- **06**：D-17、WAY-01 至 WAY-10、SRV-12；地点、打车、订单、天气、翻译、紧急联系、报平安及位置共享。
- **07**：D-20、AFT-01 至 AFT-05；消费与分摊、版本确认、回顾发布。

## 全局约定

- 每份 PRD 均分为 `Functional` 和 `Non-functional`；各切片自带操作、状态、边界及验收用例。
- [共同验收基线](./acceptance-baseline.md)规定压测条件、SLO 统计口径、安全和数据合规证据。各 PRD 的更严格指标优先；指标是发布目标，不是当前原型的已测生产结果。
- 逐条评审页使用各编号单独定义的流程和状态图，源文件为 `screens/01.js` 至 `07.js`、`review.js`、`review.css`、`review.template.html`。改动任一来源或需求正文后，运行 `node docs/prd/implementation/build-review.mjs` 重建网页。旧版七章原型仅作为历史对照保留在 `chapter.html`。
- 模块级总览图由 Archify 生成，另作补充；[生成收据](./diagrams/receipts.json)包含模块图的 SHA-256。可用 `node docs/prd/implementation/build-diagrams.mjs --deliver` 重建总览。
- 运行 `node docs/prd/implementation/verify-deliverables.mjs` 核对 134 项归属、文档内链接、图的摘要和离线包同步性；增加 `--browser` 使用已安装的 Chrome（可设 `CHROME_BIN`）检查逐点交互与屏宽。原型测试不替代生产压测。
- 地点、地图、邮箱、模型、订阅通知及 OAuth 的厂商与真实真机能力是上线前外部验证项。原型中的状态用于验收讨论，不替代真实接入或隐私/法律复核。
