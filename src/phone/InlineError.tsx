// Why saving failed, inside the sheet or editor that stays open.
export function InlineError({ children, className = "" }: { children: string | null; className?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={`rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm break-words text-danger ${className}`}>
      {children}
    </p>
  );
}
