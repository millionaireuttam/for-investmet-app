"use client";

import { forwardRef, useEffect, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ArrowDown, ArrowUp, RefreshCw, X } from "lucide-react";
import { cn, formatPercent } from "@/lib/format";

/* ---------------- Card ---------------- */

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl border border-border bg-surface shadow-card transition-colors", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-5", className)}>
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold tracking-tight text-fg">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ---------------- Button ---------------- */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "soft" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        size === "sm" && "h-8 px-3.5 text-[13px]",
        size === "md" && "h-10 px-5 text-sm",
        size === "lg" && "h-11 px-6 text-[15px]",
        size === "icon" && "h-9 w-9",
        variant === "primary" && "bg-primary text-primary-fg shadow-[0_6px_16px_-6px_var(--primary)] hover:bg-primary-hover",
        variant === "outline" && "border border-border-strong bg-surface text-fg hover:bg-surface-2",
        variant === "ghost" && "text-fg-2 hover:bg-surface-3 hover:text-fg",
        variant === "soft" && "bg-primary-soft text-primary hover:brightness-95",
        variant === "danger" && "bg-down-soft text-down hover:brightness-95",
        className,
      )}
      {...rest}
    />
  );
});

/* ---------------- Inputs ---------------- */

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 text-sm text-fg outline-none transition placeholder:text-muted focus:border-primary focus:ring-4 focus:ring-[var(--ring)]",
        className,
      )}
      {...rest}
    />
  );
});

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-fg-2">
      {children}
    </label>
  );
}

/* ---------------- Change badge ---------------- */

export function ChangeBadge({ value, className, size = "md" }: { value: number | null | undefined; className?: string; size?: "sm" | "md" }) {
  const up = (value ?? 0) > 0;
  const down = (value ?? 0) < 0;
  return (
    <span
      className={cn(
        "tabular inline-flex items-center gap-0.5 rounded-md font-semibold",
        size === "md" ? "px-1.5 py-0.5 text-[12px]" : "px-1 py-px text-[11px]",
        up && "bg-up-soft text-up",
        down && "bg-down-soft text-down",
        !up && !down && "bg-surface-3 text-muted",
        className,
      )}
    >
      {up && <ArrowUp className="h-3 w-3" strokeWidth={2.5} />}
      {down && <ArrowDown className="h-3 w-3" strokeWidth={2.5} />}
      {formatPercent(value, false)}
    </span>
  );
}

export function ChangeText({ value, children, className }: { value: number | null | undefined; children: ReactNode; className?: string }) {
  return (
    <span className={cn("tabular", (value ?? 0) > 0 ? "text-up" : (value ?? 0) < 0 ? "text-down" : "text-muted", className)}>
      {children}
    </span>
  );
}

/* ---------------- Segmented tabs ---------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = "md",
}: {
  options: readonly { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="tablist" className={cn("scrollbar-none inline-flex max-w-full overflow-x-auto rounded-full bg-surface-3 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "shrink-0 rounded-full font-medium transition-all",
            size === "md" ? "px-3.5 py-1.5 text-[13px]" : "px-2.5 py-1 text-[12px]",
            o.value === value ? "bg-surface text-fg shadow-card" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Skeleton / states ---------------- */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center animate-fade-in", className)}>
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary-soft text-primary">{icon}</div>
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry, className, compact }: { message: string; onRetry?: () => void; className?: string; compact?: boolean }) {
  if (compact)
    return (
      <div className={cn("flex items-center gap-2 rounded-xl bg-down-soft px-3 py-2 text-[13px] text-down", className)}>
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1">{message}</span>
        {onRetry && (
          <button onClick={onRetry} className="font-semibold underline-offset-2 hover:underline">
            Retry
          </button>
        )}
      </div>
    );
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-down-soft text-down">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm font-medium text-fg">Couldn&apos;t load data</p>
      <p className="mt-1 max-w-sm text-[13px] text-muted">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" /> Try again
        </Button>
      )}
    </div>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open || !mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
      // React events bubble through portals; keep clicks inside the dialog from reaching parent links/rows.
      onClick={(e) => e.stopPropagation()}
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative w-full max-w-md rounded-t-3xl border border-border bg-surface p-6 shadow-pop animate-slide-up sm:rounded-3xl",
          className,
        )}
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-fg">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------------- Toggle ---------------- */

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-border-strong")}
    >
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}
