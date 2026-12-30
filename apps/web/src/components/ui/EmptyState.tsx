import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div
      className="blueprint-grid flex flex-col items-center justify-center rounded-xl px-6 py-12 text-center"
      style={{
        background: "var(--bg-1)",
        border: "1px dashed var(--border-2)",
      }}
    >
      {icon ? (
        <div
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl"
          style={{
            background: "var(--bg-2)",
            border: "1px solid var(--border)",
            color: "var(--text-2)",
          }}
        >
          {icon}
        </div>
      ) : null}
      <p
        className="text-sm font-semibold"
        style={{ color: "var(--text)", fontFamily: "var(--font-syne)" }}
      >
        {title}
      </p>
      <p className="mt-1 max-w-md text-[12px]" style={{ color: "var(--text-3)" }}>
        {description}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
