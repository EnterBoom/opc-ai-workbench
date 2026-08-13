"use client";

import { useState } from "react";

export function PasswordChangeForm() {
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") || "");
    if (password !== String(form.get("confirmation") || "")) {
      setMessage("两次输入的密码不一致。");
      return;
    }
    setMessage("正在更新密码…");
    const response = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password })
    });
    const result = await response.json();
    if (!response.ok) {
      setMessage(result.error || "密码更新失败");
      return;
    }
    window.location.href = result.redirectTo || (result.reloginRequired ? "/login?passwordChanged=1" : "/account/workspaces");
  };
  return <form className="stack-form auth-form" onSubmit={submit}><label className="field-label">新密码<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label><label className="field-label">再次输入<input name="confirmation" type="password" minLength={8} autoComplete="new-password" required /></label><button className="button" type="submit">保存新密码</button>{message ? <p role="status">{message}</p> : null}</form>;
}
