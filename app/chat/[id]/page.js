import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prepareOnboardingPreviewAction } from "@/app/actions";
import { ChatPanel } from "@/components/ChatPanel";
import { ExtractedInfoCard } from "@/components/ExtractedInfoCard";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";
import { TopNav } from "@/components/TopNav";
import {
  detectGaps,
  getOnboardingStarterQuestions,
  getTopQuestions
} from "@/lib/gapDetection";
import { getWorkspaceBundle } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ChatPage({ params }) {
  try {
    const { id } = await params;
    const bundle = await getWorkspaceBundle(id);
    if (!bundle.workspace.targetTask) redirect(`/onboarding/${id}`);
    const pendingItems = bundle.knowledgeItems.filter((item) => item.status === "draft");
    const isOnboarding = bundle.workspace.onboarding?.status !== "ready";
    const questions = isOnboarding
      ? getOnboardingStarterQuestions()
      : getTopQuestions(bundle, 3);
    const activeGaps = detectGaps(bundle);
    const distilledOnce = Boolean(bundle.workspace.onboarding?.distilledOnce);

    return (
      <main className="page-shell">
        <TopNav currentPath={`/chat/${id}`} workspaceId={id} setupMode={isOnboarding} />
        <div className="shell onboarding-shell">
          <div className="onboarding-intro split-intro">
            <div>
              <div className="eyebrow">{isOnboarding ? "首次设置 · 3 / 4" : "知识补充"}</div>
              <h1>{isOnboarding ? "建立第一版知识底座。" : "继续补充你的工作知识。"}</h1>
              <p className="muted">
                {isOnboarding
                  ? "用三个基础问题或一份真实素材，先建立工作台需要的最小知识框架；完成一次即可进入初始化预览。"
                  : "回答当前知识缺口或上传新素材；提取结果会进入珠峰 AI Work OS 待确认队列。"}
              </p>
            </div>
            {!isOnboarding ? (
              <Link className="button ghost" href={`/?workspace=${id}&view=knowledge`}>返回知识确认</Link>
            ) : bundle.taskProposals?.length === 3 ? (
              <Link className="button" href={`/workspace/${id}`}>查看初始化预览</Link>
            ) : distilledOnce ? (
              <form action={prepareOnboardingPreviewAction}>
                <input type="hidden" name="id" value={id} />
                <PendingSubmitButton pendingChildren="正在生成预览…">
                  生成初始化预览
                </PendingSubmitButton>
              </form>
            ) : <span className="status-pill status-planned">完成一次蒸馏后继续</span>}
          </div>
          <section className="interview-grid">
            <ChatPanel id={id} questions={questions} onboarding={isOnboarding} />
            <div className="stack-form right-rail">
              <ExtractedInfoCard items={pendingItems.slice(-8).reverse()} />
              <section className="card compact-note">
                <div className="eyebrow">当前优先缺口</div>
                <h3>{activeGaps[0]?.title || "基础框架已建立"}</h3>
                <p className="muted">{activeGaps[0]?.description || "可以进入预览，后续在珠峰 AI Work OS 中继续补充。"}</p>
              </section>
            </div>
          </section>
        </div>
      </main>
    );
  } catch (error) {
    if (String(error?.digest || "").startsWith("NEXT_REDIRECT")) throw error;
    notFound();
  }
}
