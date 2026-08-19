import "./globals.css";

export const metadata = {
  title: "珠峰 AI Work OS",
  description: "用本地知识驱动内容运营、项目推进与 AI 辅助验收。"
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
