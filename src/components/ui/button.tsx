import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * PelviSaathi buttons (SPEC §2.3, §2.4, §2.5): 14px radius, ≥48px tall,
 * 150ms colour/scale feedback, teal focus ring from the global :focus-visible rule.
 */
const buttonVariants = cva(
  "press inline-flex items-center justify-center gap-2 rounded-button font-bold cursor-pointer text-center disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
  {
    variants: {
      variant: {
        default: "bg-rose-button text-white shadow-soft hover:bg-rose-deep",
        secondary: "bg-forest text-white shadow-soft hover:bg-leaf-ink",
        outline: "border-2 border-teal bg-card text-teal hover:bg-blush/40",
        ghost: "text-ink hover:bg-blush/50",
        link: "text-rose-deep underline-offset-4 hover:underline",
        destructive: "border-2 border-rust bg-card text-ink hover:bg-blush/40 [&_svg]:text-rust",
      },
      size: {
        default: "min-h-12 px-5 py-2 text-body",
        sm: "min-h-12 px-4 py-1.5 text-small",
        lg: "min-h-14 px-6 py-3 text-lead",
        icon: "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
