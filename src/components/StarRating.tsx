import { Star } from 'lucide-react';

interface StarRatingDisplayProps {
  value: number;
  count?: number;
  size?: 'sm' | 'md';
}

export function StarRatingDisplay({ value, count, size = 'sm' }: StarRatingDisplayProps) {
  const starSize = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';
  const rounded = Math.round(value);

  return (
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex items-center gap-0.5" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rounded ? 'fill-amber-500 text-amber-500' : 'fill-slate-100 text-slate-300'
            }`}
          />
        ))}
      </div>
      <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
        {value > 0 ? value.toFixed(2) : '0.00'}
      </span>
      {typeof count === 'number' && (
        <span className="text-xs text-slate-500 tabular-nums">
          ({count} {count === 1 ? 'review' : 'reviews'})
        </span>
      )}
    </div>
  );
}

interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}

export function StarRatingInput({ value, onChange, disabled = false }: StarRatingInputProps) {
  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select rating from 1 to 5">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
            aria-checked={value === star}
            role="radio"
            className="p-1.5 rounded-md hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 transition-colors disabled:opacity-50"
          >
            <Star
              className={`h-6 w-6 transition-colors ${
                active ? 'fill-amber-500 text-amber-500' : 'fill-slate-100 text-slate-300 hover:text-amber-400'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}
