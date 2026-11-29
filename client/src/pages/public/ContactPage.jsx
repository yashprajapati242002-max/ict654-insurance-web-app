import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const POLICY_TYPES = ['Private Health','Car','Motorcycle','Truck & Commercial','Personal Accident','Life & Trauma','Income Protection','Home & Contents','Not Sure'];

const CLAIM_STEPS = [
  { step: '01', icon: '📞', title: 'Intimate Us',          desc: 'Call or WhatsApp us immediately after the incident — available 24/7' },
  { step: '02', icon: '📄', title: 'Document Collection',  desc: 'We guide you through collecting all necessary documents hassle-free' },
  { step: '03', icon: '📋', title: 'Claim Filing',         desc: 'We file the claim with the insurer on your behalf — no paperwork stress' },
  { step: '04', icon: '✅', title: 'Follow Up & Settle',   desc: 'We track and follow up until your claim is fully settled' },
];

const CONTACT_INFO = [
  { icon: '📞', label: 'Phone',     value: '(02) 5550 1234',        href: 'tel:+61255501234',              bg: 'from-[#1a2d70] to-[#3b9bd5]' },
  { icon: '📧', label: 'Email',     value: 'hello@policynest.example', href: 'mailto:hello@policynest.example',   bg: 'from-[#1a2d70] to-[#3b9bd5]' },
  { icon: '💬', label: 'WhatsApp',  value: 'Chat with us now',      href: 'https://wa.me/61491570156',     bg: 'from-green-500 to-green-600' },
  { icon: '📍', label: 'Office',    value: 'Sydney NSW 2000 (demo)', href: null,                     bg: 'from-[#3b9bd5] to-[#2a85ba]' },
];

function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

function AnimSec({ children, className = '', delay = 0 }) {
  const [ref, visible] = useInView();
  return (
    <div ref={ref} style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'} ${className}`}>
      {children}
    </div>
  );
}

export default function ContactPage() {
  const [form, setForm]     = useState({ name: '', phone: '', email: '', policyType: '', message: '', marketingConsent: false });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.message) return toast.error('Please fill all required fields');
    setLoading(true);
    try {
      await api.post('/contact', form);
      toast.success('Message sent! We will contact you within 24 hours.');
      setForm({ name: '', phone: '', email: '', policyType: '', message: '', marketingConsent: false });
    } catch {
      toast.error('Failed to send. Please call us directly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero-gradient text-white pt-36 pb-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-20 w-96 h-96 bg-[#3b9bd5] rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm font-medium text-[#3b9bd5] mb-6">
            We're Here for You
          </div>
          <h1 className="font-heading font-black text-5xl md:text-6xl mb-6">
            Get in <span className="text-[#3b9bd5]">Touch</span>
          </h1>
          <p className="text-white/75 text-xl max-w-xl mx-auto">
            Have a question or need a quote? Our insurance experts are ready to help you make the right choice.
          </p>
        </div>
      </section>

      {/* Contact Grid */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">

            {/* Left: Contact Info */}
            <div>
              <AnimSec>
                <h2 className="font-heading font-bold text-2xl text-[#1a2d70] mb-8">How to Reach Us</h2>
              </AnimSec>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {CONTACT_INFO.map((item, i) => (
                  <AnimSec key={item.label} delay={i * 70}>
                    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover-lift group">
                      <div className={`w-12 h-12 bg-gradient-to-br ${item.bg} rounded-xl flex items-center justify-center text-2xl mb-4 group-hover:scale-110 transition-transform`}>
                        {item.icon}
                      </div>
                      <div className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">{item.label}</div>
                      {item.href ? (
                        <a href={item.href} target={item.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer"
                          className="text-[#1a2d70] font-semibold text-sm hover:text-[#3b9bd5] transition-colors">
                          {item.value}
                        </a>
                      ) : (
                        <div className="text-[#1a2d70] font-semibold text-sm">{item.value}</div>
                      )}
                    </div>
                  </AnimSec>
                ))}
              </div>

              <AnimSec delay={300}>
                <a href="https://wa.me/61491570156?text=Hi, I want to know more about insurance policies"
                  target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 bg-green-500 hover:bg-green-600 text-white py-4 px-6 rounded-2xl font-bold transition-all hover:scale-105 shadow-lg shadow-green-500/30 text-base mb-6">
                  <span className="text-xl">💬</span>
                  Chat on WhatsApp — Get Instant Response
                </a>
              </AnimSec>

              <AnimSec delay={360}>
                <div className="bg-gradient-to-br from-[#0d1a4f] to-[#1a2d70] rounded-2xl p-6 text-white">
                  <p className="text-[#3b9bd5] font-bold text-xs uppercase tracking-widest mb-3">Office Hours</p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-white/60">Monday – Friday</span><span className="font-semibold">9:00 AM – 7:00 PM</span></div>
                    <div className="flex justify-between"><span className="text-white/60">Saturday</span><span className="font-semibold">10:00 AM – 5:00 PM</span></div>
                    <div className="flex justify-between"><span className="text-white/60">Sunday</span><span className="text-white/40">Closed (WhatsApp available)</span></div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-white/50 text-xs">📍 Sydney NSW 2000. Demo details for a student project.</p>
                  </div>
                </div>
              </AnimSec>
            </div>

            {/* Right: Form */}
            <AnimSec delay={100}>
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
                <div className="mb-7">
                  <h2 className="font-heading font-bold text-2xl text-[#1a2d70]">Send Us a Message</h2>
                  <p className="text-gray-400 text-sm mt-1">We'll respond within 24 hours</p>
                </div>
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Full Name *</label>
                      <input type="text" className="input-field" placeholder="Your full name"
                        value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                    </div>
                    <div>
                      <label className="label">Phone Number *</label>
                      <input type="tel" className="input-field" placeholder="+91 98765 43210"
                        value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} required />
                    </div>
                  </div>
                  <div>
                    <label className="label">Email Address</label>
                    <input type="email" className="input-field" placeholder="your@email.com"
                      value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                  </div>
                  <div>
                    <label className="label">Policy Type of Interest</label>
                    <select className="input-field" value={form.policyType} onChange={e => setForm({...form, policyType: e.target.value})}>
                      <option value="">Select policy type...</option>
                      {POLICY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Message *</label>
                    <textarea className="input-field resize-none" rows={4} placeholder="Tell us how we can help you..."
                      value={form.message} onChange={e => setForm({...form, message: e.target.value})} required></textarea>
                  </div>
                  <label className="flex items-start gap-2 text-sm text-gray-500">
                    <input type="checkbox" className="mt-1" checked={form.marketingConsent}
                      onChange={e => setForm({...form, marketingConsent: e.target.checked})} />
                    <span>I agree to receive renewal reminders and offers from PolicyNest. You can opt out at any time. We only use your details to answer this enquiry otherwise.</span>
                  </label>
                  <button type="submit"
                    className="w-full bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] text-white py-4 rounded-xl font-bold text-base hover:shadow-lg hover:shadow-[#3b9bd5]/30 transition-all active:scale-95 disabled:opacity-60"
                    disabled={loading}>
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
                        </svg>
                        Sending...
                      </span>
                    ) : 'Send Message →'}
                  </button>
                </form>
              </div>
            </AnimSec>
          </div>
        </div>
      </section>

      {/* Claim Process */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-16">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">Claims Made Simple</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Claim Support Process</h2>
            <p className="text-gray-500 mt-3 text-lg">We hold your hand through every step of the claim</p>
          </AnimSec>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CLAIM_STEPS.map((step, i) => (
              <AnimSec key={step.step} delay={i * 80}>
                <div className="bg-white rounded-2xl p-7 border border-gray-100 shadow-sm hover-lift text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#3b9bd5]/20">
                    <span className="text-2xl">{step.icon}</span>
                  </div>
                  <div className="text-[#3b9bd5] font-black text-sm mb-2">{step.step}</div>
                  <h3 className="font-heading font-bold text-[#1a2d70] mb-2">{step.title}</h3>
                  <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </AnimSec>
            ))}
          </div>
          <AnimSec className="text-center mt-12">
            <a href="tel:+61255501234"
              className="inline-flex items-center gap-3 bg-gradient-to-r from-[#1a2d70] to-[#3b9bd5] text-white px-10 py-4 rounded-2xl font-bold text-base hover:shadow-xl hover:shadow-[#3b9bd5]/30 transition-all hover:scale-105">
              📞 Call for Claim Assistance
            </a>
          </AnimSec>
        </div>
      </section>
    </div>
  );
}
