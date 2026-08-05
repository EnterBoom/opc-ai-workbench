"use client";

import { useEffect, useState } from "react";

export function SidebarToggle() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const saved = window.localStorage.getItem("opc-sidebar-collapsed") === "1";
    setCollapsed(saved);
    document.documentElement.classList.toggle("sidebar-collapsed", saved);
    return () => document.documentElement.classList.remove("sidebar-collapsed");
  }, []);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.documentElement.classList.toggle("sidebar-collapsed", next);
    window.localStorage.setItem("opc-sidebar-collapsed", next ? "1" : "0");
  };
  return <button className="sidebar-toggle" type="button" aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"} aria-pressed={collapsed} onClick={toggle}><span aria-hidden="true">{collapsed ? "›" : "‹"}</span></button>;
}
