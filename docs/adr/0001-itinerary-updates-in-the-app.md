# 行程在 App 内由大模型更新

脑图里的 OCR、邮件和对话仍全部保留。用户可以在 App 内连接大模型更新行程，后台按用户和目标行程的角色处理每一条日程改动。后续确定的 [OAuth 插件接入](./0006-delegate-itinerary-access-with-oauth.md) 复用同一套权限和逐条决定规则。

## Considered Options

- 用共享领队密钥让任意 Agent 写入。已取消。用户委托必须绑定个人账号，可按插件和行程撤销。
