import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "rounded-full bg-primary text-primary-foreground shadow-md hover:bg-primary/90 hover:shadow-lg transition-all active:scale-[0.98]",
        cta: "rounded-full bg-primary text-primary-foreground font-bold shadow-[0_4px_20px_oklch(0.54_0.22_25/0.4)] hover:shadow-[0_8px_30px_oklch(0.54_0.22_25/0.55)] hover:scale-[1.01] active:scale-[0.98] transition-all",
        destructive: "rounded-full bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "rounded-full border border-border bg-card/80 text-foreground shadow-sm hover:bg-secondary hover:text-foreground hover:border-border/80 transition-all",
        secondary: "rounded-full bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "rounded-full hover:bg-secondary hover:text-foreground transition-all",
        link: "text-primary underline-offset-4 hover:underline",
        hero: "rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 shadow-[0_4px_20px_oklch(0.54_0.22_25/0.35)]",
        journey: "rounded-full bg-foreground text-background shadow-lg hover:bg-primary hover:text-primary-foreground transition-all",
        nav: "rounded-full bg-primary text-primary-foreground px-5 shadow-[0_2px_14px_oklch(0.54_0.22_25/0.3)] hover:bg-primary/90 hover:shadow-[0_4px_20px_oklch(0.54_0.22_25/0.45)] transition-all",
        navOutline: "rounded-full border border-nav-border bg-transparent text-nav-foreground hover:bg-nav-foreground/10 transition-all",
        navIcon: "rounded-full border border-nav-border bg-nav text-nav-foreground hover:bg-primary transition-all",
        segment: "rounded-full bg-transparent text-muted-foreground shadow-none hover:text-foreground transition-all",
        segmentActive: "rounded-full bg-primary text-primary-foreground font-bold shadow-[0_2px_12px_oklch(0.54_0.22_25/0.4)]",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9",
        xl: "h-12 rounded-full px-7 text-base",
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
