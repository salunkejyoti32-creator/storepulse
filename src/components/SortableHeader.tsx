import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

interface SortableHeaderProps {
  label: string;
  field: string;
  currentSortBy: string;
  currentSortOrder: 'ASC' | 'DESC';
  onSort: (field: string) => void;
  align?: 'left' | 'right';
}

export function SortableHeader({
  label,
  field,
  currentSortBy,
  currentSortOrder,
  onSort,
  align = 'left',
}: SortableHeaderProps) {
  const isActive = currentSortBy === field;

  return (
    <th
      scope="col"
      className={`px-4 py-3 text-xs font-semibold text-slate-600 border-b border-slate-200 bg-slate-50/70 select-none ${
        align === 'right' ? 'text-right' : 'text-left'
      }`}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded ${
          align === 'right' ? 'flex-row-reverse' : ''
        }`}
      >
        <span>{label}</span>
        {isActive ? (
          currentSortOrder === 'ASC' ? (
            <ArrowUp className="h-3.5 w-3.5 text-slate-900" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-slate-900" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
        )}
      </button>
    </th>
  );
}
