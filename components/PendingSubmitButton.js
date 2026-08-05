"use client";

import { useFormStatus } from "react-dom";

export function PendingSubmitButton({ children, pendingChildren, pendingHint = "", className = "button" }) {
  const { pending } = useFormStatus();
  return (
    <>
      <button className={className} type="submit" disabled={pending}>
        {pending ? pendingChildren : children}
      </button>
      {pending && pendingHint ? <span className="pending-submit-hint" role="status">{pendingHint}</span> : null}
    </>
  );
}
