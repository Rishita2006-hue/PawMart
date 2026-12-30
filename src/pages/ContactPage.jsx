import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { submitContactApi } from '../services/api';
import Breadcrumb from '../components/Breadcrumb';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: 'Product Question',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please write at least 10 characters so we can help.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please complete the highlighted fields.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactApi({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm({ name: '', email: '', subject: 'Product Question', message: '' });
      showToast('Message saved! Our pack will reply shortly.');
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      showToast(err.message || 'Could not send message right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-header">
        <div className="container">
          <Breadcrumb items={[{ label: 'Contact Us' }]} />
          <h1>Contact PawMart</h1>
          <p>Got a question about kibble ingredients, harness sizes, or a demo order? Give us a bark!</p>
        </div>
      </section>

      <div className="container" style={{ paddingBottom: 72 }}>
        <div className="contact-grid">
          <div>
            <h2 className="mb-2">We’d Love to Hear From You</h2>
            <p className="text-secondary mb-3">
              Reach out anytime using the placeholder contact channels below or send a quick note
              using our demo contact form.
            </p>

            <div className="contact-info-card">
              <div className="stat-icon" style={{ background: 'var(--coral-soft)', color: 'var(--coral)' }}>
                <Mail size={22} />
              </div>
              <div>
                <h4 style={{ marginBottom: 3 }}>Email Us</h4>
                <p className="text-secondary">care@pawmart.demo</p>
                <p className="text-muted" style={{ fontSize: '0.82rem' }}>Replies within 1 business day (demo)</p>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="stat-icon" style={{ background: 'var(--mint-soft)', color: 'var(--mint-ink)' }}>
                <Phone size={22} />
              </div>
              <div>
                <h4 style={{ marginBottom: 3 }}>Call or WhatsApp</h4>
                <p className="text-secondary">+91 98765 43210</p>
                <p className="text-muted" style={{ fontSize: '0.82rem' }}>Placeholder customer care line</p>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="stat-icon" style={{ background: 'var(--sun-soft)', color: 'var(--sun-ink)' }}>
                <MapPin size={22} />
              </div>
              <div>
                <h4 style={{ marginBottom: 3 }}>PawMart Studio (Placeholder)</h4>
                <p className="text-secondary">
                  12th Main Road, Indiranagar<br />
                  Bengaluru, Karnataka — 560038, India
                </p>
              </div>
            </div>

            <div className="contact-info-card">
              <div className="stat-icon" style={{ background: '#FFEFE2', color: '#C2410C' }}>
                <Clock size={22} />
              </div>
              <div>
                <h4 style={{ marginBottom: 3 }}>Support Hours</h4>
                <p className="text-secondary">Monday – Saturday: 9:00 AM – 7:00 PM IST</p>
                <p className="text-muted" style={{ fontSize: '0.82rem' }}>Sundays reserved for belly rubs &amp; park fetch</p>
              </div>
            </div>
          </div>

          <div className="card card-padded">
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    background: 'var(--mint-soft)',
                    color: 'var(--mint)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                  }}
                >
                  <CheckCircle2 size={38} />
                </div>
                <h2 className="mb-1">Thank You for Reaching Out!</h2>
                <p className="text-secondary mb-3" style={{ maxWidth: 380, margin: '0 auto 24px' }}>
                  Your inquiry has been saved securely in PostgreSQL. Our PawMart support crew will get back to you soon.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSubmitted(false)}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <>
                <h2 className="mb-1">Send Us a Message</h2>
                <p className="text-muted mb-3">All fields marked with * are required.</p>

                <form onSubmit={handleSubmit} noValidate>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="contact-name">Your Name *</label>
                      <input
                        id="contact-name"
                        type="text"
                        className={`form-input${errors.name ? ' error' : ''}`}
                        value={form.name}
                        onChange={handleChange('name')}
                        placeholder="Rohan Deshmukh"
                      />
                      {errors.name && <span className="form-error">{errors.name}</span>}
                    </div>
                    <div className="form-group">
                      <label className="form-label" htmlFor="contact-email">Email Address *</label>
                      <input
                        id="contact-email"
                        type="email"
                        className={`form-input${errors.email ? ' error' : ''}`}
                        value={form.email}
                        onChange={handleChange('email')}
                        placeholder="rohan@example.com"
                      />
                      {errors.email && <span className="form-error">{errors.email}</span>}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="contact-subject">Topic</label>
                    <select
                      id="contact-subject"
                      className="form-select"
                      value={form.subject}
                      onChange={handleChange('subject')}
                    >
                      <option value="Product Question">Product &amp; Sizing Question</option>
                      <option value="Order Help">Order &amp; Delivery Help</option>
                      <option value="Nutrition">Puppy Food &amp; Treats Advice</option>
                      <option value="Partnership">Bulk / Shelter Partnership</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="contact-message">Message *</label>
                    <textarea
                      id="contact-message"
                      className={`form-textarea${errors.message ? ' error' : ''}`}
                      value={form.message}
                      onChange={handleChange('message')}
                      placeholder="Tell us how we can help you and your furry friend..."
                    />
                    {errors.message && <span className="form-error">{errors.message}</span>}
                  </div>

                  <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={submitting}>
                    <Send size={18} /> {submitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
