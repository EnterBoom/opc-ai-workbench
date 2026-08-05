import Link from "next/link";
import { notFound } from "next/navigation";
import { ExportButton } from "@/components/ExportButton";
import { TopNav } from "@/components/TopNav";
import { EXPORT_TYPES } from "@/lib/constants";
import { getWorkspaceBundle } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ExportsPage({ params }) {
  try {
    const { id } = await params;
    const bundle = await getWorkspaceBundle(id);

    return (
      <main className="page-shell">
        <TopNav currentPath={`/exports/${id}`} workspaceId={id} />
        <div className="shell">
        <div className="toolbar">
          <Link className="button ghost" href="/">
            首页
          </Link>
          <Link className="button ghost" href={`/chat/${id}`}>
            继续问诊
          </Link>
          <Link className="button ghost" href={`/workspace/${id}`}>
            工作台
          </Link>
        </div>

        <section className="hero">
          <div className="hero-card">
            <h1>导出中心</h1>
            <p className="muted">
              MVP 只做 3 类 Markdown 投喂包，先验证“能不能被其他 AI 直接拿去用”。
            </p>
          </div>
          <div className="hero-card">
            <div className="eyebrow">导出状态</div>
            <p className="muted">当前已生成 {bundle.exportPackages.length} 份导出包。</p>
          </div>
        </section>

        <section className="grid-3">
          {EXPORT_TYPES.map((item) => {
            const current = bundle.exportPackages.find(
              (pkg) => pkg.packageType === item.value
            );
            return (
              <article className="card card-elevated export-card" key={item.value}>
                <div className="eyebrow">{item.fileName}</div>
                <h3>{item.label}</h3>
                <p className="muted">{item.description}</p>
                <div className="toolbar">
                  <ExportButton id={id} packageType={item.value} label={item.label} />
                </div>
                {current ? (
                  <pre className="code-block">{current.content}</pre>
                ) : (
                  <p className="muted">还没生成。点击上面的按钮即可生成并写到本地 Markdown 文件。</p>
                )}
              </article>
            );
          })}
        </section>
        </div>
      </main>
    );
  } catch {
    notFound();
  }
}
