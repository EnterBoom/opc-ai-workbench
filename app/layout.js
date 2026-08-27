import "./styles/foundation.css";
import "./globals.css";
import "./styles/light-operating-system.css";
import "./styles/company-pilot.css";
import "./styles/work-os-ia-overrides.css";
import "./styles/v5/tokens.css";
import "./styles/v5/team-shell.css";
import "./styles/v5/team-today.css";
import "./styles/v5/team-projects.css";
import "./styles/v5/team-review.css";
import "./styles/v5/team-secondary.css";
import "./styles/v5/personal-shell.css";
import "./styles/v5/personal-today.css";
import "./styles/v5/personal-projects.css";
import "./styles/v5/personal-knowledge.css";
import "./styles/v5/personal-secondary.css";
import "./styles/v5/management.css";
import "./styles/v5/settings.css";
import "./styles/v5/task-overlay.css";

export const metadata = {
  title: "珠峰 AI Work OS",
  description: "用本地知识驱动内容运营、项目推进与 AI 辅助验收。"
};

export default function RootLayout({ children }) {
  const icpNumber = process.env.NEXT_PUBLIC_ICP_NUMBER?.trim();

  return (
    <html lang="zh-CN">
      <body>
        {children}
        {icpNumber ? <footer className="compliance-footer"><a href="https://beian.miit.gov.cn/" target="_blank" rel="noreferrer">{icpNumber}</a></footer> : null}
      </body>
    </html>
  );
}
