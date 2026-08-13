import "./globals.css";

export const metadata = {
  title: "OPC 工作台",
  description: "连接个人推进、团队协作、项目结果、复盘与 AI 建议。"
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body><a className="skip-link" href="#main-content">跳到主要内容</a>{children}</body>
    </html>
  );
}
