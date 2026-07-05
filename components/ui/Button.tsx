import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"
import { ButtonHTMLAttributes, forwardRef } from "react"

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { 
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'glass'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean 
}>(
  ({ className, variant = 'primary', size = 'md', isLoading, children, ...props }, ref) => (
    <button ref={ref} className={cn(
      "inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl",
      size === 'sm' && "px-3 py-1.5 text-xs gap-1.5",
      size === 'md' && "px-4 py-2.5 text-sm gap-2",
      size === 'lg' && "px-6 py-3 text-base gap-2.5",
      variant === 'primary' && "bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg focus:ring-blue-500",
      variant === 'secondary' && "bg-gray-800 text-white hover:bg-gray-900 focus:ring-gray-500",
      variant === 'outline' && "border-2 border-gray-300 bg-transparent hover:bg-gray-50 hover:border-gray-400 focus:ring-gray-500",
      variant === 'ghost' && "bg-transparent hover:bg-gray-100 focus:ring-gray-500",
      variant === 'glass' && "bg-white/20 backdrop-blur-md text-white hover:bg-white/30 border border-white/30",
      className
    )} disabled={isLoading || props.disabled} {...props}>
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
)
Button.displayName = "Button"