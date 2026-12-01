import { Mail, MapPin, Phone } from 'lucide-react';
import { useState } from 'react';
import { Btn } from '../components/ui';
import { CONTACT_INFO } from '../utils/constants';

const ContactPage = () => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-warm-ivory min-h-screen">
      <div className="border-b border-soft-sand bg-soft-sand/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-mocha mb-2">Get in touch</p>
          <h1 className="font-display text-4xl text-deep-chocolate">Contact Us</h1>
          <p className="mt-3 text-sm text-muted-mocha max-w-md mx-auto">
            We'd love to hear from you. Reach out for styling queries, order support, or wholesale enquiries.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Contact Info */}
          <div>
            <h2 className="font-display text-2xl text-deep-chocolate mb-7">Get in Touch</h2>
            <div className="space-y-6">
              {[
                { Icon: Mail, label: 'Email', value: CONTACT_INFO.email },
                { Icon: Phone, label: 'Phone', value: CONTACT_INFO.phone },
                { Icon: MapPin, label: 'Address', value: CONTACT_INFO.address },
              ].map(({ Icon, label, value }) => (
                <div key={label} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-soft-sand flex items-center justify-center flex-shrink-0">
                    <Icon size={16} className="text-muted-mocha" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-muted-mocha">{label}</p>
                    <p className="mt-1 text-sm text-deep-chocolate">{value}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 p-5 rounded-2xl bg-soft-sand/40 border border-soft-sand">
              <p className="text-xs text-muted-mocha">
                <span className="font-medium text-deep-chocolate">Working Hours: </span>
                {CONTACT_INFO.hours}
              </p>
            </div>
          </div>

          {/* Form */}
          <div>
            {submitted ? (
              <div className="text-center py-16">
                <div className="w-14 h-14 rounded-full bg-soft-sand mx-auto flex items-center justify-center mb-4">
                  <span className="text-xl text-champagne-beige">◇</span>
                </div>
                <h3 className="font-display text-xl text-deep-chocolate">Thank you!</h3>
                <p className="text-sm text-muted-mocha mt-2">We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {[
                  { key: 'name', label: 'Full Name', type: 'text', placeholder: 'Your name' },
                  { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
                  { key: 'subject', label: 'Subject', type: 'text', placeholder: 'How can we help?' },
                ].map(({ key, label, type, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">{label}</label>
                    <input
                      type={type}
                      required
                      value={form[key]}
                      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-champagne-beige transition-colors"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">Message</label>
                  <textarea
                    required
                    rows={5}
                    value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    placeholder="Tell us more…"
                    className="w-full border border-soft-sand rounded-xl px-4 py-3 text-sm bg-white outline-none focus:border-champagne-beige transition-colors resize-none"
                  />
                </div>
                <Btn type="submit" className="w-full">Send Message</Btn>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
