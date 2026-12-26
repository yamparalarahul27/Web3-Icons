"use client";

import { Check, WarningCircle, CircleNotch } from "@phosphor-icons/react";
import { useEffect, useState, type ReactNode } from "react";

export function Action({
  label, children, run, className = "button", success = "Copied",
}: {
  label: string;
  children: ReactNode;
  run: () => Promise<void>;
  className?: string;
  success?: string;
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "failed">("idle");

  useEffect(() => {
    if (status !== "done" && status !== "failed") return;
    const timer = setTimeout(() => setStatus("idle"), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  async function perform() {
    if (status === "pending") return;
    setStatus("pending");
    try {
      await run();
      setStatus("done");
    } catch {
      setStatus("failed");
    }
  }

  const message = status === "pending" ? "Working…" : status === "done" ? success : "Failed";
  const StatusIcon = status === "pending" ? CircleNotch : status === "done" ? Check : WarningCircle;

  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      title={label}
      onClick={perform}
      aria-busy={status === "pending"}
      data-status={status}
    >
      {children}
      <span className="feedback" role="status">
        {status !== "idle" && (
          <>
            <StatusIcon aria-hidden size={16} weight="bold" />
            <span>{message}</span>
          </>
        )}
      </span>
    </button>
  );
}
