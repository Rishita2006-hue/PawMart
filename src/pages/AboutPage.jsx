import { Link } from 'react-router-dom';
import {
  Heart,
  ShieldCheck,
  Sparkles,
  Truck,
  Leaf,
  Award,
  ArrowRight,
  Target,
  Eye,
} from 'lucide-react';
import { BRAND_MEDIA } from '../data/products';
import Breadcrumb from '../components/Breadcrumb';

const WHY_PAWMART = [
  {
    icon: ShieldCheck,
    bg: '#E1F7F4',
    color: '#11625A',
    title: 'Vet-Checked Ingredients',
    desc: 'Every kibble, biscuit, and shampoo is screened for dog-safe, gentle, xylitol-free quality.',
  },
  {
    icon: Leaf,
    bg: '#E8F6EC',
    color: '#1F9D6B',
    title: 'Playful & Responsible',
    desc: 'Natural cotton tug ropes, BPA-free fetch rubber, and recyclable food packaging.',
  },
  {
    icon: Truck,
    bg: '#FFE8E8',
    color: '#FF6B6B',
    title: 'Speedy Pan-India Shipping',
    desc: 'Carefully packed boxes dispatched quickly with free delivery above ₹999.',
  },
  {
    icon: Heart,
    bg: '#FFF4D2',
    color: '#6B4A00',
    title: 'Built by Real Dog Parents',
    desc: 'We test fit, bounce, crunch, and nap-worthiness with our own rescue and indie pack.',
  },
  {
    icon: Award,
    bg: '#FFEFE2',
    color: '#C2410C',
    title: 'Fair Indian Pricing',
    desc: 'Premium pet-store comfort without confusing markups or hidden checkout fees.',
  },
  {
    icon: Sparkles,
    bg: '#DBEAFE',
    color: '#2563EB',
    title: 'Tail-Wag Support',
    desc: 'Unsure about harness sizing or puppy feeding? Our friendly crew is one message away.',
  },
];

export default function AboutPage() {
  return (
    <div>
      <section className="page-header">
        <div className="container">
          <Breadcrumb items={[{ label: 'About Us' }]} />
          <h1>About PawMart</h1>
          <p>Everything your furry friend loves — born from muddy paw prints, joyful zoomies, and honest care.</p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        {/* Story Split */}
        <section className="about-split mb-3">
          <div>
            <img
              src={BRAND_MEDIA.aboutStory}
              alt="Happy dog parent cuddling with a golden dog"
              className="about-img"
              style={{ maxHeight: 460 }}
            />
          </div>
          <div>
            <span className="eyebrow coral">Our Story</span>
            <h2 className="section-title mb-2">
              Started for One Very Spoiled Pup, Built for Every Dog in India
            </h2>
            <p className="text-secondary mb-2" style={{ lineHeight: 1.75 }}>
              PawMart began on a rainy Bengaluru Sunday when we struggled to find a single
              cheerful, trustworthy shop carrying nutritious puppy food, non-toxic squeaky toys,
              and a harness that actually stayed comfortable on long park walks.
            </p>
            <p className="text-secondary mb-3" style={{ lineHeight: 1.75 }}>
              Today, we curate everyday dog essentials that look bright in your home and feel
              gentle for your best friend — from oven-baked peanut butter biscuits to orthopedic
              shag beds designed for dreamy afternoon naps.
            </p>
            <div className="flex-gap">
              <Link to="/shop" className="btn btn-primary btn-lg">
                Explore the Shop <ArrowRight size={17} />
              </Link>
              <Link to="/contact" className="btn btn-outline btn-lg">
                Say Hello
              </Link>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="section-tight">
          <div className="form-row">
            <div className="card card-padded" style={{ background: 'var(--sun-soft)', borderColor: '#F6DA86' }}>
              <div className="flex-gap mb-2">
                <span className="stat-icon" style={{ background: '#FFFFFF', color: '#D97706' }}>
                  <Target size={26} />
                </span>
                <h2>Our Mission</h2>
              </div>
              <p className="text-secondary" style={{ lineHeight: 1.7 }}>
                To make caring for dogs joyful, simple, and worry-free by delivering wholesome
                nutrition, safe enrichment toys, and cozy everyday gear straight to pet parents’
                doorsteps across India.
              </p>
            </div>

            <div className="card card-padded" style={{ background: 'var(--mint-soft)', borderColor: '#A7E7DF' }}>
              <div className="flex-gap mb-2">
                <span className="stat-icon" style={{ background: '#FFFFFF', color: '#11625A' }}>
                  <Eye size={26} />
                </span>
                <h2>Our Vision</h2>
              </div>
              <p className="text-secondary" style={{ lineHeight: 1.7 }}>
                To become India’s warmest, most loved online destination for dog happiness —
                pairing thoughtful products with community guidance that celebrates every breed,
                rescue, and senior snuggler.
              </p>
            </div>
          </div>
        </section>

        {/* Why Choose PawMart */}
        <section className="section-tight">
          <div className="section-header centered">
            <span className="eyebrow mint">The PawMart Promise</span>
            <h2 className="section-title">Why Dog Lovers Choose Us</h2>
            <p className="section-subtitle">
              Six simple promises behind every colourful box we pack and ship.
            </p>
          </div>
          <div className="values-grid">
            {WHY_PAWMART.map((val) => {
              const Icon = val.icon;
              return (
                <div className="card card-padded" key={val.title}>
                  <div
                    className="stat-icon mb-2"
                    style={{ background: val.bg, color: val.color }}
                  >
                    <Icon size={24} />
                  </div>
                  <h3 className="mb-1">{val.title}</h3>
                  <p className="text-secondary" style={{ fontSize: '0.92rem' }}>
                    {val.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
