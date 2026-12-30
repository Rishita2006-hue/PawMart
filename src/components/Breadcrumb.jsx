import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function Breadcrumb({ items = [] }) {
  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {items.map((item, idx) => (
        <span key={item.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <ChevronRight size={14} aria-hidden="true" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to}>{item.label}</Link>
          ) : (
            <span style={{ fontWeight: 700, color: '#2B2118' }}>{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
