"use client";

import { useState } from "react";

export function AuthForm({ enabled, disabledReason, allowSignup = false }) {
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setMessage("正在提交…");
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const result = await response.json();
    setMessage(response.ok ? (mode === "signup" && result.emailVerificationRequired ? "注册完成。请先在邮箱中完成验证，再回来登录。" : "登录成功，正在返回工作台。") : result.error || "操作失败");
    if (response.ok && (mode === "login" || !result.emailVerificationRequired)) {
      window.location.href = result.redirectTo || (result.mustChangePassword ? "/account/password" : "/account/workspaces");
    }
  };
  if (!enabled) return <p className="notice notice-warning">{disabledReason || "Supabase 未启用。"}</p>;
  return <form className="stack-form auth-form" onSubmit={submit}><label className="field-label">邮箱<input name="email" type="email" autoComplete="email" required /></label><label className="field-label">密码<input name="password" type="password" minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label><button className="button" type="submit">{mode === "login" ? "登录" : "注册并验证邮箱"}</button>{allowSignup ? <button className="text-button" type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setMessage(""); }}>{mode === "login" ? "还没有账号？注册" : "已有账号？登录"}</button> : null}{message ? <p role="status">{message}</p> : null}</form>;
}
