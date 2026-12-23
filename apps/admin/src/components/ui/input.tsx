import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  error?: string;
};

export function Input({ id, label, error, className = "", ...props }: InputProps) {
  const description = [props["aria-describedby"], error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="grid gap-1.5 text-sm">
      <label htmlFor={id} className="font-medium">{label}</label>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={description || undefined}
        className={`min-h-target min-w-0 rounded-control border border-secondary bg-surface px-3 text-base placeholder:text-secondary disabled:bg-disabled-surface disabled:text-disabled aria-invalid:border-error ${className}`}
      />
      {error && <p id={`${id}-error`} className="text-error">{error}</p>}
    </div>
  );
}
