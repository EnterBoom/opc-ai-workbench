# OPC 桌面壳与本地部署

桌面小窗和完整网页连接同一个 Next.js 服务，读写同一份 JSON 或 Supabase 数据。Tauri 只负责窗口、托盘、置顶和本地通知，不包含第二套任务逻辑，也不做离线同步。

## 本机启动

要求：Node.js 20+、npm；构建桌面壳还需要 Rust stable 和 Tauri 的系统依赖。

```bash
npm install
npm test
npm run build
npm run serve
```

服务固定监听 `127.0.0.1:3002`。在另一个终端运行：

```bash
npm run health
npm run desktop:dev
```

桌面壳开发模式会自行启动 Next 开发服务，因此不要同时占用 3002 端口。生产桌面包用 `npm run desktop:build` 构建；安装后的桌面壳仍连接本机 3002 服务，先运行 `npm run serve` 再打开应用。关闭小窗会隐藏到托盘，托盘可重新显示、打开完整版或退出。

本阶段没有把 Node 服务塞进桌面安装包。这样网页、桌面和内网入口始终只有一个服务进程；需要“一键随系统启动”时，再为已经验收稳定的服务增加操作系统服务项。

## 内网中心服务

中心机器安装并构建一次：

```bash
npm install
npm test
npm run build
npm run serve:lan
```

员工浏览器访问 `http://<中心机器内网地址>:3002`。桌面壳 V1 只连接其所在机器的 `127.0.0.1:3002`，不把团队服务复制到每台员工电脑。跨机器访问真实账号、评论或团队数据时，应在受控反向代理后启用 HTTPS；不要通过明文 HTTP 传 bearer token。

防火墙只放行受信任内网网段到 3002，公网不要直接暴露该端口。团队模式按现有 `.env.example` 配置 Supabase；私人知识库路径和本机 Runner 仍只在授权机器上配置。

## 健康检查

```bash
npm run health
node scripts/health-check.mjs http://<中心机器内网地址>:3002/api/health
```

成功输出 `opc-ai-workbench: ok`。也可直接访问 `/api/health`；接口只返回服务名、状态和当前时间，不返回配置、路径或业务数据。

## 备份

先停止 Next 服务，避免复制到一半时文件变化。JSON 模式备份以下内容：

```text
data/opc/
data/workspaces/
```

如配置了外部 Markdown 知识库，应由知识库自己的备份流程单独处理。`.env.local` 含凭据，只能进入加密凭据备份，不能放进代码仓库或普通压缩包。Supabase 模式使用 Supabase 的数据库备份；本地 JSON 目录不是云端团队数据的完整备份。

示例（在仓库根目录执行，并把目标目录替换为受控备份盘）：

```bash
tar -czf /path/to/backup/opc-data-YYYYMMDD-HHMMSS.tar.gz data/opc data/workspaces
```

## 恢复

1. 在新机器取得相同版本的干净代码并运行 `npm install && npm run build`。
2. 保持服务停止，先把当前 `data/opc`、`data/workspaces` 移到临时保留目录。
3. 在仓库根目录解压备份，确认目录层级仍是 `data/opc` 与 `data/workspaces`。
4. 单独恢复受控的环境变量或 Supabase 连接，不从仓库恢复凭据。
5. 运行 `npm run serve`，再运行 `npm run health`，打开网页版和 `/desktop` 各核对一个项目、一个任务与一条提醒。
6. 确认无误后再处理临时保留目录；恢复失败时停服并把临时目录移回原位。

## 已知边界

- Tauri 不缓存业务数据；服务不可用时，小窗也不可用。
- V1 没有复杂离线冲突合并、自动系统服务或自动数据库迁移。
- 本地通知只有用户在小窗明确开启后才发送；关闭后不推送。
- 当前默认构建 macOS `.app`；DMG、签名、公证、Windows/Linux 安装包需在对应发布环境单独验收。
