import React from 'react';

export interface ModuleSubTabItem<T extends string = string> {
  id: T;
  label: string;
  icon: React.ElementType;
  count?: number | string;
}

interface ModuleSubTabsBarProps<T extends string = string> {
  items: ModuleSubTabItem<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  actions?: React.ReactNode;
  className?: string;
}

export function ModuleSubTabsBar<T extends string = string>({
  items,
  activeId,
  onSelect,
  actions,
  className = ''
}: ModuleSubTabsBarProps<T>) {
  const gridColsClass =
    items.length <= 2
      ? 'grid-cols-2 sm:grid-cols-2'
      : items.length === 3
      ? 'grid-cols-2 sm:grid-cols-3'
      : items.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : items.length === 6 || items.length === 7
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
      : items.length >= 11
      ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
      : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';

  return (
    <div
      className={`p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl no-print ${className}`}
    >
      <div className={`grid ${gridColsClass} gap-2.5`}>
        {items.map(item => {
          const Icon = item.icon;
          const isActive = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`flex items-center gap-3 p-3 rounded-xl border text-start transition-colors min-w-0 ${
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50/70 dark:bg-slate-800/40 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-snug break-words">{item.label}</div>
                {item.count !== undefined && (
                  <div
                    className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                      isActive ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.count}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {actions && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
