import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-terracotta text-terracotta-ink hover:bg-terracotta-hover active:opacity-95",
        ink: "bg-ink text-canvas hover:opacity-90 active:opacity-85",
        destructive: "bg-danger text-white hover:opacity-90",
        outline: "border border-border-strong/50 bg-surface text-ink hover:bg-recessed",
        secondary: "bg-recessed text-ink hover:bg-border-subtle/70",
        ghost: "text-ink hover:bg-recessed",
        trello: "bg-terracotta text-terracotta-ink hover:bg-terracotta-hover",
      },
      size: {
        default: "min-h-[40px] px-4 py-2",
        sm: "min-h-[34px] rounded-lg px-3 text-xs",
        lg: "min-h-[44px] rounded-lg px-6 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={cn(buttonVariants({ variant, size, className }))} {...props} />
  )
);
Button.displayName = "Button";
export { Button, buttonVariants };
