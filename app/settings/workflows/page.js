import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { saveTeamReportPolicyAction } from "@/app/actions";
import { TopNav } from "@/components/TopNav";
import {
  getAuthenticatedUser,
  listTeamWorkspaces,
  listWorkspaceFeishuBindingStatus,
  readManagementWorkspaceSnapshot,
} from "@/lib/backend/supabase.mjs";
import {
  normalizeTeamSnapshot,
  normalizeTeamWorkspace,
} from "@/lib/team-collaboration.mjs";

export const dynamic = "force-dynamic";

const TYPE_LABELS = {
  daily_plan: "今日计划",
  weekly: "周报",
  biweekly: "双周报",
};
const NOTICES = {
  "report-policy-saved": "工作协同规则已保存。",
  "permission-denied": "当前账号无权修改工作协同规则。",
  "team-action-failed": "规则未保存，原设置保持不变。",
};

function PolicyForm({ state, policy = null }) {
  const assigned = new Set(
    (state.reportPolicyMembers || [])
      .filter((item) => item.policyId === policy?.id)
      .map((item) => item.userId),
  );
  const viewers = new Set(
    (state.reportPolicyViewers || [])
      .filter((item) => item.policyId === policy?.id)
      .map((item) => item.userId),
  );
  const weekdays = policy?.activeWeekdays || [1, 2, 3, 4, 5, 6, 7];
  return (
    <form action={saveTeamReportPolicyAction} className="workflow-policy-form">
      <input type="hidden" name="teamWorkspaceId" value={state.workspaceId} />
      <input type="hidden" name="returnTo" value="workflows" />
      {policy ? <input type="hidden" name="policyId" value={policy.id} /> : null}
      <div className="workflow-policy-main">
        <label className="field-label">
          规则名称
          <input name="name" defaultValue={policy?.name || "全员晨间工作计划"} required />
        </label>
        <label className="field-label">
          类型
          <select name="reportType" defaultValue={policy?.reportType || "daily_plan"}>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option value={value} key={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="field-label">
          可见范围
          <select name="visibility" defaultValue={policy?.visibility || "workspace"}>
            <option value="workspace">团队全员</option>
            <option value="restricted">仅指定查看人</option>
          </select>
        </label>
      </div>
      <fieldset className="weekday-picker">
        <legend>执行日</legend>
        {["一", "二", "三", "四", "五", "六", "日"].map((label, index) => (
          <label key={label}>
            <input name="activeWeekdays" type="checkbox" value={index + 1} defaultChecked={weekdays.includes(index + 1)} />
            <span>周{label}</span>
          </label>
        ))}
      </fieldset>
      <div className="workflow-time-row">
        <label className="field-label">首次询问<input name="promptTime" type="time" defaultValue={(policy?.promptTime || "10:20").slice(0, 5)} /></label>
        <label className="field-label">再次提醒<input name="followupTime" type="time" defaultValue={(policy?.followupTime || "10:40").slice(0, 5)} /></label>
        <label className="field-label">截止时间<input name="dueTime" type="time" defaultValue={(policy?.dueTime || "11:00").slice(0, 5)} /></label>
        <label className="field-label">周报截止星期<select name="dueWeekday" defaultValue={policy?.dueWeekday || ""}><option value="">不指定</option>{[1,2,3,4,5,6,7].map((day) => <option value={day} key={day}>周{"一二三四五六日"[day - 1]}</option>)}</select></label>
      </div>
      <div className="workflow-audience-grid">
        <label className="field-label">
          适用成员
          <select name="memberIds" multiple size={Math.min(8, state.members.length)} defaultValue={policy ? [...assigned] : state.members.map((member) => member.id)} required>
            {state.members.map((member) => <option value={member.id} key={member.id}>{member.name}</option>)}
          </select>
        </label>
        <label className="field-label">
          汇总接收人
          <select name="viewerIds" multiple size={Math.min(8, state.members.length)} defaultValue={[...viewers]}>
            {state.members.map((member) => <option value={member.id} key={member.id}>{member.name}</option>)}
          </select>
        </label>
      </div>
      <button className="button" type="submit">{policy ? "保存这条规则" : "创建协同规则"}</button>
    </form>
  );
}

export default async function WorkflowSettingsPage({ searchParams }) {
  const params = await searchParams;
  const workspaceId = String(params?.team || "");
  const accessToken = (await cookies()).get("opc_access_token")?.value || "";
  if (!accessToken) redirect("/login");
  try {
    await getAuthenticatedUser(accessToken);
    const [snapshot, workspaceRows] = await Promise.all([
      readManagementWorkspaceSnapshot(accessToken, workspaceId),
      listTeamWorkspaces(accessToken),
    ]);
    const state = normalizeTeamSnapshot(snapshot);
    const canManage = ["owner", "admin"].includes(state.role) || state.managementScope?.businessRole === "boss";
    if (!canManage) redirect(`/?team=${workspaceId}&view=today&notice=permission-denied`);
    let bindings = [];
    let bindingStatusAvailable = true;
    try {
      bindings = await listWorkspaceFeishuBindingStatus(accessToken, workspaceId);
    } catch {
      bindingStatusAvailable = false;
    }
    const boundIds = new Set(bindings.filter((item) => item.bound).map((item) => item.userId));
    const workspaces = workspaceRows.map(normalizeTeamWorkspace).filter(Boolean);
    return (
      <main className="page-shell workspace-app settings-page">
        <TopNav currentPath="/settings/workflows" currentView="tools" teamWorkspaceId={workspaceId} teamWorkspace={state.workspace} teamWorkspaces={workspaces} canViewManagement sidebar />
        <div className="shell workspace-shell settings-workflow-shell">
          {NOTICES[params?.notice] ? <p className="action-feedback" role="status">{NOTICES[params.notice]}</p> : null}
          <div className="section-heading workspace-page-heading">
            <div><div className="eyebrow">系统设置</div><h1>工作协同规则</h1><p className="section-note">这里只配置飞书问询、提交节奏和汇总范围，不参与员工的每日执行页面。</p></div>
            <Link className="button ghost" href={`/?team=${workspaceId}&view=today`}>返回我的工作</Link>
          </div>
          <section className="workflow-status-strip">
            <div><small>现有规则</small><strong>{state.reportPolicies.length}</strong></div>
            <div><small>团队成员</small><strong>{state.members.length}</strong></div>
            <div><small>已绑定飞书</small><strong>{bindingStatusAvailable ? boundIds.size : "—"}</strong></div>
            <p>{bindingStatusAvailable ? "未绑定成员不会生成无效推送。" : "服务器暂时无法读取绑定状态，规则本身仍可编辑。"}</p>
          </section>
          <section className="workflow-rule-list">
            {state.reportPolicies.map((policy) => (
              <details className="workflow-rule" key={policy.id} open={state.reportPolicies.length === 1}>
                <summary><span><strong>{policy.name}</strong><small>{TYPE_LABELS[policy.reportType]} · {(policy.activeWeekdays || []).length} 天执行</small></span><span>{policy.promptTime?.slice(0, 5)} / {policy.followupTime?.slice(0, 5)} / {policy.dueTime?.slice(0, 5)}</span></summary>
                <PolicyForm state={state} policy={policy} />
              </details>
            ))}
            <details className="workflow-rule workflow-rule-new">
              <summary><span><strong>新建协同规则</strong><small>仅在确实需要不同节奏时增加</small></span><span>＋</span></summary>
              <PolicyForm state={state} />
            </details>
          </section>
          <section className="workflow-binding-list">
            <div className="subsection-heading"><h2>飞书绑定状态</h2><span>只显示能否推送，不暴露 Open ID 或会话 ID。</span></div>
            {state.members.map((member) => (
              <div key={member.id}><strong>{member.name}</strong><span className={`status-pill ${boundIds.has(member.id) ? "status-done" : "status-waiting"}`}>{boundIds.has(member.id) ? "已绑定" : bindingStatusAvailable ? "尚未绑定，无法推送" : "状态不可用"}</span></div>
            ))}
          </section>
        </div>
      </main>
    );
  } catch (error) {
    if (error?.code === "PASSWORD_CHANGE_REQUIRED") redirect("/account/password");
    if (error?.status === 401) redirect("/login");
    if (error?.status === 403) redirect(`/?team=${workspaceId}&view=today&notice=permission-denied`);
    throw error;
  }
}
