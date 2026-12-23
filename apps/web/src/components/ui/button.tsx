import type { ComponentPropsWithoutRef } from "react";

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "secondary";
}

const styles = {
  primary:
    "border-primary bg-primary text-primary-foreground enabled:hover:bg-secondary enabled:active:bg-foreground",
  secondary:
    "border-secondary bg-surface text-secondary enabled:hover:bg-secondary enabled:hover:text-secondary-foreground enabled:active:bg-primary",
};

export function Button({
  type = "button",
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`action disabled:border-border disabled:bg-muted disabled:text-foreground ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
