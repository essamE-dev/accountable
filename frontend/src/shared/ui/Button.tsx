import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "plain" | "danger";
  small?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  small = false,
  icon,
  className = "",
  children,
  type,
  ...rest
}: Props) {
  const classes = ["btn", variant === "primary" ? "" : variant, small ? "small" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type ?? "button"} className={classes} {...rest}>
      {icon}
      {children}
    </button>
  );
}
