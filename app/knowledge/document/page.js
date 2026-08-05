import Link from "next/link";
import { notFound } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { getKnowledgeDocument } from "@/lib/opc.mjs";

export const dynamic = "force-dynamic";

export default async function KnowledgeDocumentPage({ searchParams }) {
  const params = await searchParams;
  const relativePath = String(params?.path || "");
  let document;
  try {
    document = await getKnowledgeDocument(relativePath);
  } catch {
    notFound();
  }
  return (
    <main className="page-shell">
      <TopNav currentPath="/knowledge/document" currentView="knowledge" />
      <div className="shell shell-narrow document-shell">
        <div className="document-heading">
          <div>
            <div className="eyebrow">只读知识文档</div>
            <h1>{document.title}</h1>
            <p className="path-line">{document.relativePath}</p>
          </div>
          <Link className="button ghost" href="/?view=knowledge&review=documents">返回待复核文档</Link>
        </div>
        <section className="card document-reader">
          <pre>{document.content}</pre>
        </section>
      </div>
    </main>
  );
}
