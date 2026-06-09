import { useEffect, useRef, useState, type ElementType } from 'react'
import { MoreVertical } from 'lucide-react'

import { cn } from '@/lib/utils'

interface ActionItem {
  label: string
  icon?: ElementType
  onClick: () => void
  variant?: 'default' | 'danger' | 'success'
  disabled?: boolean
  dividerBefore?: boolean
}

interface ActionMenuProps {
  actions: ActionItem[]
  ariaLabel?: string
}

const variantClasses = {
  default: {
    item: 'text-foreground hover:bg-muted',
    icon: 'bg-muted text-muted-foreground',
  },
  success: {
    item: 'text-secondary hover:bg-[#ecfbf6]',
    icon: 'bg-[#ecfbf6] text-secondary',
  },
  danger: {
    item: 'text-primary hover:bg-[#fff1f3]',
    icon: 'bg-[#fff1f3] text-primary',
  },
}

export function ActionMenu({ actions, ariaLabel = 'Open actions' }: ActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const handleActionClick = (action: ActionItem) => {
    if (action.disabled) return

    action.onClick()
    setIsOpen(false)
  }

  return (
    <div ref={menuRef} className="relative inline-flex">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          setIsOpen((current) => !current)
        }}
        className={cn(
          'grid h-9 w-9 cursor-pointer place-items-center rounded-md border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          isOpen && 'bg-muted text-primary',
        )}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
      >
        <MoreVertical size={17} strokeWidth={1.75} />
      </button>

      {isOpen ? (
        <div
          onClick={(event) => event.stopPropagation()}
          className="absolute right-0 top-10 z-30 w-48 overflow-hidden rounded-md border bg-white py-1 shadow-lg"
        >
          {actions.map((action) => {
            const Icon = action.icon
            const variant = variantClasses[action.variant ?? 'default']

            return (
              <div key={action.label}>
                {action.dividerBefore ? <div className="my-1 border-t" /> : null}
                <button
                  type="button"
                  onClick={() => handleActionClick(action)}
                  disabled={action.disabled}
                  className={cn(
                    'flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45',
                    variant.item,
                  )}
                >
                  {Icon ? (
                    <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-md', variant.icon)}>
                      <Icon size={14} strokeWidth={1.75} />
                    </span>
                  ) : null}
                  <span className="truncate">{action.label}</span>
                </button>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
