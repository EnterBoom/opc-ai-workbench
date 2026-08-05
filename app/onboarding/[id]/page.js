import { notFound } from "next/navigation";
import { chooseTargetAction } from "@/app/actions";
import { TopNav } from "@/components/TopNav";
import { TARGET_TASKS } from "@/lib/constants";
import { getWorkspaceBundle } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function OnboardingPage({ params }) {
  try {
    const { id } = await params;
    const bundle = await getWorkspaceBundle(id);
    const project = bundle.startProject || {};
    const isOnboarding = bundle.workspace.onboarding?.status !== "ready";
    return (
      <main className="page-shell">
        <TopNav currentPath={`/onboarding/${id}`} workspaceId={id} setupMode={isOnboarding} />
        <div className="shell shell-narrow onboarding-shell">
          <div className="onboarding-intro">
            <div className="eyebrow">{isOnboarding ? "首次设置 · 2 / 4" : "工作台设置 · 起始项目"}</div>
            <h1>{isOnboarding ? "拿一个真项目来启动。" : "修改初始项目资料。"}</h1>
            <p className="muted">{isOnboarding ? "工作台会围绕这个项目生成第一组任务，不做空泛的功能配置。" : "这里只修改初始资料，不会重新初始化，也不会重复生成项目与任务。"}</p>
          </div>
          <section className="card onboarding-card">
            <form action={chooseTargetAction} className="stack-form">
              <input type="hidden" name="id" value={id} />
              <label className="field-label">最希望 AI 先帮你做什么
                <select name="targetTask" defaultValue={bundle.workspace.targetTask || "diagnosis"}>
                  {TARGET_TASKS.map((task) => <option key={task.value} value={task.value}>{task.label}</option>)}
                </select>
              </label>
              <div className="grid-2 compact-grid">
                <label className="field-label">项目名称<input name="name" defaultValue={project.name} required /></label>
                <label className="field-label">当前阶段<input name="currentStage" defaultValue={project.currentStage} placeholder="例如：方案确认" required /></label>
              </div>
              <label className="field-label">目标结果<textarea name="goal" rows={3} defaultValue={project.goal} placeholder="这个项目最终要拿到什么结果" required /></label>
              <label className="field-label">期望完成物<textarea name="expectedOutput" rows={2} defaultValue={project.expectedOutput} placeholder="第一阶段要交付什么" required /></label>
              <div className="grid-2 compact-grid">
                <label className="field-label">当前阻塞<input name="blocker" defaultValue={project.blocker} placeholder="没有可留空" /></label>
                <label className="field-label">截止日期<input name="deadline" type="date" defaultValue={project.deadline} required /></label>
              </div>
              <button className="button" type="submit">{isOnboarding ? "下一步：完成一次知识蒸馏" : "保存起始项目资料"}</button>
            </form>
          </section>
        </div>
      </main>
    );
  } catch {
    notFound();
  }
}
