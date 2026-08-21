"use client";

import { useRef, useState } from "react";

export function ProvisionMemberForm({ workspaceId, departments, members, enabled }) {
  const formRef = useRef(null);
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
    setResult({ ...payload, displayName: body.displayName });
    setMessage(payload.mode === "created" ? "新账号已创建。临时密码只显示这一次。" : payload.mode === "attached" ? "已有账号已加入当前团队。" : "该账号已经是当前团队成员，原设置未被覆盖。");
  };
  const copy = async () => {
    await navigator.clipboard.writeText(`珠峰 AI Work OS 账号\n\n登录邮箱：${result.email}\n临时密码：${result.temporaryPassword || ""}\n\n首次登录后请先修改密码。`);
    setMessage("邮箱与临时密码已复制，请安全发送给本人。");
  };
  const continueAdding = () => {
    formRef.current?.reset();
    setResult(null);
    setMessage("");
    formRef.current?.querySelector("input")?.focus();
  };
  return <section className="account-admin-card"><form ref={formRef} className="stack-form" onSubmit={submit}><div className="grid-2 compact-grid"><label className="field-label">姓名 *<input name="displayName" maxLength={80} required /></label><label className="field-label">邮箱 *<input name="email" type="email" autoComplete="off" required /></label><label className="field-label">系统角色<select name="role" defaultValue="member"><option value="member">普通成员</option><option value="admin">管理员</option></select></label><label className="field-label">岗位<input name="positionTitle" maxLength={120} placeholder="如：内容运营" /></label><label className="field-label">部门<select name="departmentId" defaultValue=""><option value="">未设置</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="field-label">直属负责人<select name="managerId" defaultValue=""><option value="">未设置</option>{members.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div><button className="button" type="submit" disabled={!enabled}>{enabled ? "创建员工账号" : "未配置服务端账号创建能力"}</button></form>{message ? <p className="notice" role="status">{message}</p> : null}{result?.mode === "created" ? <div className="temporary-password-card"><h3>员工账号已创建</h3><dl><div><dt>姓名</dt><dd>{result.displayName}</dd></div><div><dt>登录账号</dt><dd>{result.email}</dd></div><div><dt>临时密码</dt><dd><code>{result.temporaryPassword}</code></dd></div></dl><p>首次登录后需要修改密码。临时密码刷新后不能再次查看。</p><div className="dialog-actions"><button className="button ghost" type="button" onClick={copy}>复制账号信息</button><button className="button ghost" type="button" onClick={continueAdding}>继续添加成员</button><button className="button" type="button" onClick={() => window.location.reload()}>完成</button></div></div> : result ? <div className="dialog-actions"><button className="button ghost" type="button" onClick={continueAdding}>继续添加成员</button><button className="button" type="button" onClick={() => window.location.reload()}>完成</button></div> : null}</section>;
}
