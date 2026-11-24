import React, { useState } from 'react';
import { CaretDown, type Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export interface NavItem {
  label: string;
  value: string;
  icon?: Icon;
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

interface SidebarNavProps {
  sections?: NavSection[];
  value: string;
  onNavigate?: (value: string) => void;
  defaultOpen?: string[];
}

export function SidebarNav({
  sections = [],
  value,
  onNavigate,
  defaultOpen,
}: SidebarNavProps) {
  const [openSections, setOpenSections] = useState<string[]>(() => {
    if (defaultOpen === undefined) {
      return sections.map((s) => s.label);
    }
    return defaultOpen;
  });

  function toggleSection(label: string) {
    setOpenSections((prev) =>
      prev.includes(label)
        ? prev.filter((l) => l !== label)
        : [...prev, label]
    );
  }

  return (
    <nav className="flex flex-col gap-1">
      {sections.map((section) => {
        const isOpen = openSections.includes(section.label);
        const hasActiveItem = section.items.some((item) => item.value === value);

        return (
          <div key={section.label} className="flex flex-col">
            {/* Section Header (clickable to collapse/expand) */}
            <button
              type="button"
              onClick={() => toggleSection(section.label)}
              className={cn(
                'flex items-center justify-between w-full px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] rounded-md transition-colors',
                'text-muted-foreground/70 hover:text-foreground hover:bg-accent/50',
                hasActiveItem && !isOpen && 'text-primary'
              )}
            >
              <span>{section.label}</span>
              <CaretDown
                className={cn(
                  'h-3 w-3 shrink-0 transition-transform duration-200',
                  isOpen ? 'rotate-0' : '-rotate-90'
                )}
                weight="bold"
              />
            </button>

            {/* Section Items (collapsible) */}
            <div
              className={cn(
                'flex flex-col gap-0.5 overflow-hidden transition-all duration-200',
                isOpen ? 'max-h-96 opacity-100 mt-0.5 mb-1' : 'max-h-0 opacity-0'
              )}
            >
              {section.items.map((item) => {
                const active = item.value === value;
                const IconComp = item.icon;

                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onNavigate?.(item.value)}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors tracking-[-0.006em]',
                      active
                        ? 'bg-primary text-primary-foreground font-semibold shadow-sm'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    {IconComp && <IconComp className="h-4 w-4 shrink-0" />}
                    <span>{item.label}</span>
                    {active && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
