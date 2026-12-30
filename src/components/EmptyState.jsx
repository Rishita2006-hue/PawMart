import { PawPrint } from 'lucide-react';

export default function EmptyState({ icon: Icon = PawPrint, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        <Icon size={32} />
      </div>
      <h3>{title}</h3>
      <p className="text-secondary" style={{ maxWidth: 420 }}>
        {description}
      </p>
      {action}
    </div>
  );
}
