"use client";

import { useState } from "react";

export function ProvisionMemberForm({ workspaceId, departments, members, enabled }) {
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setMessage("正在创建或绑定成员…");
    setResult(null);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`/api/team/workspaces/${workspaceId}/members/provision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body)
    });
    const payload = await response.json();
    if (!response.ok) {
      if (payload.code === "PASSWORD_CHANGE_REQUIRED") window.location.href = "/account/password";
      setMessage(payload.error || "成员创建失败");
      return;
    }
    setResult(payload);
    setMessage(payload.mode === "created" ? "新账号已创建。临时密码只显示这一次。" : payload.mode === "attached" ? "已有账号已加入当前团队。" : "该账号已经是当前团队成员，原设置未被覆盖。");
  };
  const copy = async () => {
    await navigator.clipboard.writeText(`${result.email}\n${result.temporaryPassword || ""}`);
    setMessage("邮箱与临时密码已复制，请安全发送给本人。");
  };
  return <section className="card account-admin-card"><div className="subsection-heading"><div><h2>添加团队成员</h2><span>新邮箱创建账号，已有邮箱直接绑定</span></div></div><form className="stack-form" onSubmit={submit}><div className="grid-2 compact-grid"><label className="field-label">姓名<input name="displayName" maxLength={80} required /></label><label className="field-label">邮箱<input name="email" type="email" autoComplete="off" required /></label><label className="field-label">系统角色<select name="role" defaultValue="member"><option value="member">成员</option><option value="admin">管理员</option></select></label><label className="field-label">岗位<input name="positionTitle" maxLength={120} placeholder="如：内容运营负责人" /></label><label className="field-label">部门<select name="departmentId" defaultValue=""><option value="">未设置</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field-label">直属负责人<select name="managerId" defaultValue=""><option value="">未设置</option>{members.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div><button className="button" type="submit" disabled={!enabled}>{enabled ? "创建或绑定成员" : "未配置服务端账号密钥"}</button></form>{message ? <p className="notice" role="status">{message}</p> : null}{result?.mode === "created" ? <div className="temporary-password-card"><strong>一次性临时密码</strong><code>{result.temporaryPassword}</code><p>成员首次登录后必须修改密码。刷新页面后这里不会再次显示。</p><div className="dialog-actions"><button className="button ghost" type="button" onClick={copy}>复制账号信息</button><button className="button" type="button" onClick={() => window.location.reload()}>完成并刷新成员列表</button></div></div> : result ? <button className="button ghost" type="button" onClick={() => window.location.reload()}>刷新成员列表</button> : null}</section>;
}
