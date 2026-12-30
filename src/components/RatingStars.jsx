import { Star } from 'lucide-react';

export default function RatingStars({ rating = 5, count, size = 14 }) {
  const full = Math.round(rating);
  return (
    <span className="rating-row" aria-label={`Rated ${rating} out of 5`}>
      <span className="stars" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Star
            key={idx}
            size={size}
            fill={idx < full ? '#F59E0B' : 'none'}
            stroke={idx < full ? '#F59E0B' : '#D4C2AB'}
          />
        ))}
      </span>
      <span>{rating.toFixed(1)}</span>
      {typeof count === 'number' && <span className="text-muted">({count})</span>}
    </span>
  );
}
