import { Sparkles, Truck, Tag } from 'lucide-react';

export default function AnnouncementBar() {
  return (
    <div className="announcement-bar" role="region" aria-label="Special offers">
      <div className="announcement-inner">
        <span className="announcement-item">
          <Truck size={14} /> Free delivery on orders above <strong>₹999</strong>
        </span>
        <span className="announcement-dot" aria-hidden="true" />
        <span className="announcement-item">
          <Tag size={14} /> Save <strong>20%</strong> on your first order with code{' '}
          <strong>PAWLOVE20</strong>
        </span>
        <span className="announcement-dot" aria-hidden="true" />
        <span className="announcement-item">
          <Sparkles size={14} /> Vet-approved treats &amp; toys shipped across India
        </span>
      </div>
    </div>
  );
}
