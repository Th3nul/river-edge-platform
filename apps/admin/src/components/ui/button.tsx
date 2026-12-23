import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";

type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "outline" | "ghost";
  size?: "default" | "icon";
};

const variants = {
  primary: "bg-primary text-white enabled:hover:bg-primary-hover",
  outline: "border border-secondary bg-surface enabled:hover:bg-soft",
  ghost: "enabled:hover:bg-soft enabled:hover:text-primary",
};

export function Button({
  type = "button",
  variant = "primary",
  size = "default",
  className = "",
  ...props
}: ButtonProps) {
  const dimensions = size === "icon" ? "size-target shrink-0" : "min-h-target px-4";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-control text-sm font-medium enabled:active:opacity-80 disabled:cursor-not-allowed disabled:bg-disabled-surface disabled:text-disabled ${dimensions} ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

type IconButtonProps = Omit<ButtonProps, "children" | "aria-label" | "size"> & {
  label: string;
  icon: LucideIcon;
};

export function IconButton({ label, icon: Icon, ...props }: IconButtonProps) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} {...props}>
      <Icon size={20} aria-hidden />
    </Button>
  );
}
