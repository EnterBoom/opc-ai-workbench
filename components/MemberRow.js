import {
  removeTeamMemberAction,
  updateTeamMemberOrgAction,
  updateTeamMemberBusinessRoleAction,
  updateTeamMemberRoleAction,
} from "@/app/actions";
import { FormDialog } from "@/components/FormDialog";
import { PendingSubmitButton } from "@/components/PendingSubmitButton";

const ROLE_LABELS = { owner: "负责人", admin: "管理员", member: "普通成员" };
const BUSINESS_ROLE_LABELS = { employee: "员工", boss: "业务 Boss" };

function memberName(members, id) {
  return members.find((member) => member.id === id)?.name || "未设置";
}

function departmentName(departments, id) {
  return (
    departments.find((department) => department.id === id)?.name || "未设置"
  );
}

export function MemberRow({
  state,
  member,
  canManage,
  returnTo = "integrations",
}) {
  const ownerProtected = member.role === "owner";
  const canEditOrg = canManage && !(state.role === "admin" && ownerProtected);
  const canChangeMembership = canManage && !ownerProtected;
  return (
    <article className="card account-member-row">
      <div className="member-detail-grid">
        <div>
          <span>姓名</span>
          <strong>
            {member.name}
            {member.id === state.userId ? "（我）" : ""}
          </strong>
        </div>
        <div>
          <span>邮箱</span>
          <strong>{member.email || "仅管理员可见"}</strong>
        </div>
        <div>
          <span>岗位</span>
          <strong>{member.positionTitle || "未设置"}</strong>
        </div>
        <div>
          <span>部门</span>
          <strong>
            {departmentName(state.departments, member.departmentId)}
          </strong>
        </div>
        <div>
          <span>直属负责人</span>
          <strong>{memberName(state.members, member.managerId)}</strong>
        </div>
        <div>
          <span>系统角色</span>
          <strong>{ROLE_LABELS[member.role] || "普通成员"}</strong>
        </div>
        <div>
          <span>业务身份</span>
          <strong>{BUSINESS_ROLE_LABELS[member.businessRole] || "员工"}</strong>
        </div>
        <div>
          <span>状态</span>
          <strong className="member-active-status">正常</strong>
        </div>
      </div>
      {canEditOrg || canChangeMembership ? (
        <div className="account-member-actions">
          {canChangeMembership ? (
            <form
              action={updateTeamMemberRoleAction}
              className="inline-setting-form"
            >
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="userId" value={member.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="field-label">
                角色
                <select name="role" defaultValue={member.role}>
                  <option value="member">普通成员</option>
                  <option value="admin">管理员</option>
                </select>
              </label>
              <PendingSubmitButton
                className="button ghost"
                pendingChildren="保存中…"
              >
                保存角色
              </PendingSubmitButton>
            </form>
          ) : null}
          {canEditOrg ? (
            <form
              action={updateTeamMemberBusinessRoleAction}
              className="inline-setting-form"
            >
              <input
                type="hidden"
                name="teamWorkspaceId"
                value={state.workspaceId}
              />
              <input type="hidden" name="userId" value={member.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="field-label">
                业务身份
                <select
                  name="businessRole"
                  defaultValue={member.businessRole || "employee"}
                >
                  <option value="employee">员工</option>
                  <option value="boss">业务 Boss</option>
                </select>
              </label>
              <PendingSubmitButton
                className="button ghost"
                pendingChildren="保存中…"
              >
                保存业务身份
              </PendingSubmitButton>
            </form>
          ) : null}
          {canEditOrg ? (
            <FormDialog
              label="配置组织"
              title={`组织配置：${member.name}`}
              secondary
            >
              <form action={updateTeamMemberOrgAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="userId" value={member.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <label className="field-label">
                  岗位
                  <input
                    name="positionTitle"
                    defaultValue={member.positionTitle || ""}
                    maxLength={120}
                  />
                </label>
                <label className="field-label">
                  部门
                  <select
                    name="departmentId"
                    defaultValue={member.departmentId || ""}
                  >
                    <option value="">未设置</option>
                    {state.departments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field-label">
                  直属负责人
                  <select
                    name="managerId"
                    defaultValue={member.managerId || ""}
                  >
                    <option value="">未设置</option>
                    {state.members
                      .filter((item) => item.id !== member.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                  </select>
                </label>
                <PendingSubmitButton
                  className="button"
                  pendingChildren="保存中…"
                >
                  保存组织关系
                </PendingSubmitButton>
              </form>
            </FormDialog>
          ) : null}
          {canChangeMembership ? (
            <details className="workspace-danger-zone">
              <summary>移出团队</summary>
              <form action={removeTeamMemberAction} className="stack-form">
                <input
                  type="hidden"
                  name="teamWorkspaceId"
                  value={state.workspaceId}
                />
                <input type="hidden" name="userId" value={member.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <p>
                  只移除当前团队成员关系，不删除账号、个人工作台或其他团队关系。
                </p>
                <PendingSubmitButton
                  className="button ghost danger"
                  pendingChildren="正在移除…"
                >
                  确认移出当前团队
                </PendingSubmitButton>
              </form>
            </details>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
