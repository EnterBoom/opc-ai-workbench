"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export function WorkspaceTools({ children, items, notifications, workspaceId, markReadAction, newLinks = [], showNewMenu = true }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  useEffect(() => {
    const shortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return items.slice(0, 8);
    return items.filter((item) => `${item.title} ${item.subtitle || ""}`.toLowerCase().includes(needle)).slice(0, 20);
  }, [items, query]);
  return (
    <div className="workspace-tools">
      <button className="tool-button search-trigger" type="button" onClick={() => setOpen(true)}><span>搜索</span><kbd>⌘K</kbd></button>
      {showNewMenu ? <details className="tool-menu"><summary className="tool-button">＋ 新建</summary><div className="tool-menu-popover">{newLinks.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</div></details> : null}
      {children}
      <details className="tool-menu"><summary className="tool-button notification-trigger" aria-label={`${notifications.length} 条未读通知`}>通知{notifications.length ? <b>{notifications.length}</b> : null}</summary><div className="tool-menu-popover notification-popover"><strong>站内通知</strong>{notifications.length ? notifications.slice(0, 8).map((item) => <Link key={item.id} href={item.href || "#"}><span>{item.title}</span><small>{item.body}</small></Link>) : <p>没有未读通知。</p>}{notifications.length ? <form action={markReadAction}><input type="hidden" name="workspaceId" value={workspaceId} /><input type="hidden" name="view" value="today" /><button className="text-button">全部标为已读</button></form> : null}</div></details>
      {open ? <div className="command-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}><section className="command-palette" role="dialog" aria-modal="true" aria-label="搜索当前工作台"><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索项目、任务、团队知识和 Codex 记录" /><div>{results.length ? results.map((item) => <Link key={`${item.type}:${item.id}`} href={item.href} onClick={() => setOpen(false)}><span>{item.type}</span><div><strong>{item.title}</strong><small>{item.subtitle}</small></div></Link>) : <p>当前工作台没有匹配结果。</p>}</div></section></div> : null}
    </div>
  );
}
