import type { ReactNode } from "react";
import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-hairline bg-navy-800/40 px-6 py-12 text-center",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="grid h-14 w-14 place-items-center rounded-full border border-hairline bg-navy-700/70 text-accent"
      >
        {icon ?? <ShoppingBag className="h-6 w-6" />}
      </span>

      <div className="space-y-1.5">
        <h3 className="font-display text-lg font-extrabold uppercase tracking-tight text-white">
          {title}
        </h3>
        {description ? (
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </div>

      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
