"use client";

import { useEffect, useId, useRef } from "react";

export function FormDialog({
  label,
  title,
  children,
  secondary = false,
  initiallyOpen = false
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (initiallyOpen && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [initiallyOpen]);

  return (
    <>
      <button
        className={`button${secondary ? " ghost" : ""}`}
        type="button"
        onClick={() => dialogRef.current?.showModal()}
      >
        {label}
      </button>
      <dialog
        ref={dialogRef}
        className="form-dialog"
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === dialogRef.current) dialogRef.current.close();
        }}
      >
        <div className="dialog-card">
          <div className="dialog-heading">
            <h3 id={titleId}>{title}</h3>
            <button
              className="dialog-close"
              type="button"
              aria-label={`关闭${title}`}
              onClick={() => dialogRef.current?.close()}
            >
              ×
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
