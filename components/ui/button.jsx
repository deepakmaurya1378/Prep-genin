import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

/**
 * The app has two kinds of button:
 *   primary   – solid indigo, the main action of a screen
 *   secondary – soft indigo tint, every other action
 * `danger` is the primary button in red, only for deleting and for stopping a recording.
 * The colours are --primary and --secondary in globals.css.
 *
 * Links that look like buttons use className={buttonStyle({ variant, size, className })}.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl text-center font-semibold transition-[filter,background-color] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:brightness-90",
        secondary: "bg-secondary text-secondary-foreground hover:brightness-95 dark:hover:brightness-125",
        danger: "bg-red-600 text-white hover:brightness-90",
      },
      size: {
        sm: "min-h-9 px-3 text-sm",
        default: "min-h-11 px-4 sm:px-5",
        lg: "min-h-14 px-8",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

const buttonStyle = ({ className, ...options } = {}) => cn(buttonVariants(options), className)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return <Comp className={buttonStyle({ variant, size, className })} ref={ref} {...props} />
})
Button.displayName = "Button"

export { Button, buttonStyle }
