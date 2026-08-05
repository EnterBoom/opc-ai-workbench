"use client";

import { useEffect, useRef } from "react";

export function WorkspaceSwitcher({ summary, children }) {
  const detailsRef = useRef(null);
  const closeTimerRef = useRef(null);
  const close = () => {
    if (detailsRef.current) detailsRef.current.open = false;
  };
  const cancelClose = () => clearTimeout(closeTimerRef.current);
  const queueClose = () => {
    cancelClose();
    closeTimerRef.current = setTimeout(close, 240);
  };

  useEffect(() => () => cancelClose(), []);

  return (
    <details
      ref={detailsRef}
      className="workspace-switcher"
      onMouseEnter={cancelClose}
      onMouseLeave={queueClose}
      onPointerEnter={cancelClose}
      onPointerLeave={queueClose}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <summary>{summary}<span aria-hidden="true">⌄</span></summary>
      <div className="workspace-menu">{children}</div>
    </details>
  );
}
