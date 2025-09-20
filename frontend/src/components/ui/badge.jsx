import React from "react"

const badgeVariants = {
  default: "bg-primary text-primary-foreground hover:bg-primary/80",
  secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/80",
  outline: "text-foreground",
  success: "bg-green-100 text-green-800 hover:bg-green-200",
  warning: "bg-yellow-300 text-yellow-800 hover:bg-yellow-400",
}

const Badge = ({ 
  children, 
  variant = "default", 
  className = "", 
  onClick,
  ...props 
}) => {
  const baseStyle = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
  
  const variantStyle = badgeVariants[variant] || badgeVariants.default
  const clickableStyle = onClick ? "cursor-pointer" : ""
  
  const combinedClassName = `${baseStyle} ${variantStyle} ${clickableStyle} ${className}`.trim()

  return (
    <div 
      className={combinedClassName}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  )
}

export { Badge }