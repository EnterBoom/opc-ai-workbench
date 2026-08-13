# OPC 公司临时公网测试

## 启动

在项目目录运行：

```bash
npm run company-test
```

命令会检查 `cloudflared`、构建并启动 OPC，等待本机服务就绪，然后创建 Cloudflare Quick Tunnel。默认本机地址是 `http://127.0.0.1:3002`。

如果提示缺少 `cloudflared`，先运行：

```bash
brew install cloudflared
```

## 员工访问

把终端输出的临时 HTTPS 地址发送给员工，例如：

```text
https://xxxxx.trycloudflare.com
```

员工只需使用浏览器访问，不需要安装软件、连接同一个 Wi-Fi、配置 VPN 或局域网 IP。

## 停止

在运行测试环境的 Terminal 中按：

```text
Ctrl + C
```

OPC 和本次 Quick Tunnel 会一起停止。

## 注意

这是临时测试环境，不是正式生产部署：

- Mac 必须保持开机；
- Terminal 不能退出；
- OPC 和 `cloudflared` 进程必须保持运行；
- Quick Tunnel URL 每次启动可能变化；
- 不要把 `.env.local`、Supabase 密钥、Demo 密码或访问令牌发给员工；
- 不要将该方式作为正式生产部署使用。
