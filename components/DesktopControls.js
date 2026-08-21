"use client";

import { useEffect, useState } from "react";

const NOTIFICATION_KEY = "opc-desktop-notifications";
const LAST_NOTIFICATION_KEY = "opc-desktop-last-notification";

function tauriInvoke() {
  return window.__TAURI__?.core?.invoke;
}

export function DesktopControls({ fullPath, notification }) {
  const [pinned, setPinned] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const enabled = localStorage.getItem(NOTIFICATION_KEY) === "on";
    setNotifications(enabled);
    const invoke = tauriInvoke();
    if (enabled && invoke && notification?.id && localStorage.getItem(LAST_NOTIFICATION_KEY) !== notification.id) {
      invoke("show_notification", { title: notification.title, body: notification.body || "打开珠峰 AI Work OS 查看详情" })
        .then(() => localStorage.setItem(LAST_NOTIFICATION_KEY, notification.id))
        .catch((error) => setMessage(String(error)));
    }
  }, [notification]);

  async function togglePinned() {
    const next = !pinned;
    try {
      const invoke = tauriInvoke();
      if (!invoke) throw new Error("请在珠峰 AI Work OS 桌面端中使用置顶");
      await invoke("set_always_on_top", { enabled: next });
      setPinned(next);
      setMessage(next ? "小窗已置顶" : "已取消置顶");
    } catch (error) {
      setMessage(String(error));
    }
  }

  async function toggleNotifications() {
    const next = !notifications;
    setNotifications(next);
    localStorage.setItem(NOTIFICATION_KEY, next ? "on" : "off");
    if (!next) {
      setMessage("本地通知已关闭");
      return;
    }
    try {
      const invoke = tauriInvoke();
      if (!invoke) throw new Error("请在珠峰 AI Work OS 桌面端中开启本地通知");
      await invoke("show_notification", {
        title: notification?.title || "珠峰 AI Work OS 本地通知已开启",
        body: notification?.body || "只在你开启后推送最近提醒"
      });
      if (notification?.id) localStorage.setItem(LAST_NOTIFICATION_KEY, notification.id);
      setMessage("本地通知已开启");
    } catch (error) {
      setNotifications(false);
      localStorage.setItem(NOTIFICATION_KEY, "off");
      setMessage(String(error));
    }
  }

  async function openFull() {
    const invoke = tauriInvoke();
    if (invoke) await invoke("open_full_workbench", { path: fullPath });
    else window.open(fullPath, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      <div className="desktop-controls">
        <button type="button" onClick={togglePinned} aria-pressed={pinned}>{pinned ? "取消置顶" : "窗口置顶"}</button>
        <button type="button" onClick={toggleNotifications} aria-pressed={notifications}>{notifications ? "关闭通知" : "开启通知"}</button>
        <button className="primary" type="button" onClick={openFull}>打开完整版</button>
      </div>
      {message ? <p className="desktop-status" role="status">{message}</p> : null}
    </>
  );
}
