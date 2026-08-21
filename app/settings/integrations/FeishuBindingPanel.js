"use client";

import { useEffect, useState } from "react";

export function FeishuBindingPanel({ enabled }) {
  const [workspaces, setWorkspaces] = useState([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [binding, setBinding] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!enabled) return;
    fetch("/api/team/workspaces").then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "无法读取 Workspace");
      const rows = (result.workspaces || []).map((item) => item.workspaces).filter((workspace) => workspace?.kind === "team");
      setWorkspaces(rows);
      setWorkspaceId(rows[0]?.id || "");
    }).catch((error) => setMessage(error.message));
  }, [enabled]);

  const createCode = async () => {
    setMessage("正在生成…");
    setBinding(null);
    const response = await fetch(`/api/team/workspaces/${workspaceId}/feishu-binding-code`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    const result = await response.json();
    if (!response.ok) return setMessage(result.error || "生成失败");
    setBinding(result.binding);
    setMessage("");
  };

  if (!enabled) return <p className="notice notice-warning">团队绑定需启用 Supabase，并在服务端配置飞书凭据和 Service Role Key。</p>;
  return <div className="stack-form"><label className="field-label">绑定到团队 Workspace<select value={workspaceId} onChange={(event) => setWorkspaceId(event.target.value)}>{workspaces.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}</select></label><button className="button" type="button" disabled={!workspaceId} onClick={createCode}>生成一次性绑定码</button>{binding ? <p className="notice">请在 10 分钟内私聊机器人：<br /><code>绑定工作台 {binding.code}</code></p> : null}{message ? <p role="status">{message}</p> : null}</div>;
}
