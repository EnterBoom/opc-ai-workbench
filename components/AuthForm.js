"use client";

import { useState } from "react";

export function AuthForm({ enabled, disabledReason, allowSignup = false }) {
  const [mode, setMode] = useState("login");
  const [otpRequested, setOtpRequested] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setMessage("正在提交…");
    const form = new FormData(event.currentTarget);
    const apiMode = mode === "otp" ? (otpRequested ? "email-otp-verify" : "email-otp") : mode;
    const response = await fetch(`/api/auth/${apiMode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const result = await response.json();
    if (mode === "otp" && response.ok && !otpRequested) {
      setOtpRequested(true);
      setMessage("验证码已发送，请查看邮箱。");
      return;
    }
    setMessage(response.ok ? (mode === "signup" && result.emailVerificationRequired ? "注册完成。请先在邮箱中完成验证，再回来登录。" : "登录成功，正在返回工作台。") : result.error || "操作失败");
    if (response.ok && (mode === "login" || mode === "otp" || !result.emailVerificationRequired)) {
      window.location.href = result.redirectTo || (result.mustChangePassword ? "/account/password" : "/account/workspaces");
    }
  };
  if (!enabled) return <p className="notice notice-warning">{disabledReason || "Supabase 未启用。"}</p>;
  return <form className="stack-form auth-form" onSubmit={submit}><a className="button feishu-login-button" href="/api/auth/feishu-start">使用飞书账号进入</a><div className="auth-divider"><span>备用登录</span></div><label className="field-label">邮箱<input name="email" type="email" autoComplete="email" required /></label>{mode === "otp" ? (otpRequested ? <label className="field-label">邮箱验证码<input name="token" inputMode="numeric" pattern="[0-9]{6,8}" required /></label> : null) : <label className="field-label">密码<input name="password" type="password" minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} required /></label>}<button className="button ghost" type="submit">{mode === "login" ? "邮箱密码登录" : mode === "otp" ? (otpRequested ? "验证并登录" : "发送邮箱验证码") : "注册并验证邮箱"}</button><button className="text-button" type="button" onClick={() => { setMode(mode === "otp" ? "login" : "otp"); setOtpRequested(false); setMessage(""); }}>{mode === "otp" ? "改用邮箱密码" : "改用邮箱验证码"}</button>{allowSignup ? <button className="text-button" type="button" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setOtpRequested(false); setMessage(""); }}>{mode === "signup" ? "已有账号？登录" : "还没有账号？注册"}</button> : null}{message ? <p role="status">{message}</p> : null}</form>;
}
