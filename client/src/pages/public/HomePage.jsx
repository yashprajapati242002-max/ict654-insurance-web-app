import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const PARTNERS = ['Medibank Private', 'Bupa', 'HCF', 'nib', 'NRMA Insurance', 'AAMI', 'Allianz', 'QBE', 'Suncorp', 'Youi', 'TAL'];

const PRODUCTS = [
  { icon: '🏥', label: 'Private Health',    sub: 'Hospital & Extras',  to: '/products/health',   color: 'from-red-500 to-rose-600' },
  { icon: '🚗', label: 'Car Insurance',     sub: 'Comprehensive & CTP',  to: '/products/motor_4w', color: 'from-[#1a2d70] to-[#3b9bd5]' },
  { icon: '🏍️', label: 'Motorcycle',       sub: 'Bike & Scooter',       to: '/products/motor_2w', color: 'from-orange-500 to-orange-600' },
  { icon: '🛡️', label: 'Personal Accident',sub: 'Full Protection',       to: '/products/pa',       color: 'from-purple-500 to-purple-700' },
  { icon: '📋', label: 'Income Protection', sub: 'Cover Your Pay',     to: '/products/term',     color: 'from-teal-500 to-teal-700' },
  { icon: '💚', label: 'Life & Trauma',     sub: 'Protect Your Family',  to: '/products/life',     color: 'from-green-500 to-green-700' },
  { icon: '🚛', label: 'Truck & Commercial', sub: 'Business Vehicles',    to: '/products/gcv',      color: 'from-[#3b9bd5] to-[#1a6a99]' },
];

const WHY_US = [
  { icon: '🏆', title: '10+ Years Experience',  desc: 'Serving families and small businesses across New South Wales and beyond',    color: 'text-[#3b9bd5]' },
  { icon: '🤝', title: '11 Insurance Partners', desc: 'Compare cover from Australia\'s best-known health, car and life insurers',            color: 'text-[#1a2d70]' },
  { icon: '⚡', title: 'Quick Claim Support',   desc: 'Dedicated claim assistance team to guide you through every step',                  color: 'text-green-500' },
  { icon: '🔔', title: 'Smart Renewal Alerts',  desc: 'Never miss a renewal — automated reminders 30, 15 & 7 days before expiry',        color: 'text-purple-500' },
  { icon: '💰', title: 'Best Premium Rates',    desc: 'Competitive pricing with access to exclusive deals and discounts',                  color: 'text-red-500' },
  { icon: '📱', title: '24/7 WhatsApp Support', desc: 'Instant support via WhatsApp, phone and email — always available',                 color: 'text-teal-500' },
];

const STATS = [
  { value: '10,000+', label: 'Policies Issued',    icon: '📋' },
  { value: '11',      label: 'Insurance Partners', icon: '🤝' },
  { value: '98%',     label: 'Claim Success Rate', icon: '✅' },
  { value: '10+',     label: 'Years of Trust',     icon: '🏆' },
];

const TESTIMONIALS = [
  { name: 'Sarah Thompson', loc: 'Parramatta',    text: 'PolicyNest helped me get the best health cover for my entire family at the most affordable premium. Their renewal reminders are a lifesaver!', rating: 5, role: 'Business Owner' },
  { name: 'Daniel Nguyen', loc: 'Newcastle',     text: 'Got my car insurance renewed in just 10 minutes. Extremely professional team and very transparent about all terms and conditions.', rating: 5, role: 'IT Professional' },
  { name: 'Emma Wilson',   loc: 'Wollongong', text: 'Their claim support was exceptional. The team was available at every step and my claim was settled in record time. Highly recommend!', rating: 5, role: 'Entrepreneur' },
];

const MILESTONES = [
  { year: '2014', title: 'Founded',         desc: 'Started with a vision to make insurance simple for every household' },
  { year: '2016', title: '1,000 Customers', desc: 'Reached our first major milestone of happy customers' },
  { year: '2018', title: 'Multi-Product',   desc: 'Expanded to all major insurance categories' },
  { year: '2020', title: 'Digital Platform',desc: 'Launched fully digital policy management system' },
  { year: '2022', title: 'Life Cover',      desc: 'Added life, trauma and income protection' },
  { year: '2024', title: '10,000+ Policies',desc: 'Managing over 10,000 active policies across Australia' },
];

function useInView(threshold = 0.1) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, inView];
}

function AnimatedSection({ children, className = '', delay = 0 }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} className={className}
      style={{ opacity: inView ? 1 : 0, transform: inView ? 'translateY(0)' : 'translateY(40px)', transition: `all 0.7s ease ${delay}ms` }}>
      {children}
    </div>
  );
}

function StatCard({ value, label, icon, delay }) {
  const [ref, inView] = useInView();
  return (
    <div ref={ref} className="text-center"
      style={{ opacity: inView ? 1 : 0, transform: inView ? 'scale(1)' : 'scale(0.8)', transition: `all 0.6s ease ${delay}ms` }}>
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-4xl font-heading font-black text-white stat-number">{value}</div>
      <div className="text-[#3b9bd5]/80 text-sm mt-1 font-medium">{label}</div>
    </div>
  );
}

export default function HomePage() {
  const [activePartner, setActivePartner] = useState(0);
  const [heroWord, setHeroWord] = useState(0);
  const words = ['Family', 'Future', 'Business', 'Health', 'Dreams'];

  useEffect(() => {
    const i = setInterval(() => setActivePartner(p => (p + 1) % PARTNERS.length), 2000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    const i = setInterval(() => setHeroWord(w => (w + 1) % words.length), 3000);
    return () => clearInterval(i);
  }, []);

  return (
    <div>
      {/* ── HERO ── */}
      <section className="relative hero-gradient min-h-screen flex items-center overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-96 h-96 bg-[#3b9bd5]/10 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#3b9bd5]/10 rounded-full blur-3xl animate-float" style={{animationDelay:'1.5s'}}></div>
          <div className="absolute inset-0 opacity-5" style={{backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '40px 40px'}}></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 mb-8 animate-fade-in">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-white/90 text-sm font-medium">Your local insurance partner</span>
              </div>

              <h1 className="font-heading font-black text-5xl md:text-6xl lg:text-7xl text-white leading-tight mb-6 animate-slide-left">
                Protect Your
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3b9bd5] to-[#7bcae0] inline-block min-h-[1.2em] transition-all duration-500">
                  {words[heroWord]}
                </span>
              </h1>

              <p className="text-white/70 text-xl leading-relaxed mb-10 animate-slide-left delay-200 max-w-lg">
                Health, car, home and life cover from Australia's leading insurers, with reminders so you never miss a renewal.
              </p>

              <div className="flex flex-wrap gap-3 mb-10 animate-fade-in delay-300">
                {PRODUCTS.slice(0, 4).map(p => (
                  <Link key={p.to} to={p.to}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-[#3b9bd5]/60 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 hover:scale-105">
                    <span className="text-base">{p.icon}</span> {p.label}
                  </Link>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 animate-fade-in delay-400">
                <Link to="/contact"
                  className="bg-[#3b9bd5] hover:bg-[#2a85ba] text-white px-8 py-4 rounded-xl font-bold text-base transition-all hover:scale-105 shadow-2xl shadow-[#3b9bd5]/30 text-center">
                  Get Free Quote →
                </Link>
                <a href="https://wa.me/61491570156" target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl font-semibold text-base transition-all hover:scale-105 shadow-2xl shadow-green-500/30">
                  <span>💬</span> WhatsApp Us
                </a>
              </div>
            </div>

            {/* Floating cards */}
            <div className="hidden lg:block relative h-[500px] animate-fade-in delay-300">
              <div className="absolute top-0 right-0 w-72 bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5 animate-float">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center text-white font-bold text-lg">✓</div>
                  <div>
                    <div className="text-white font-semibold text-sm">Claim Approved!</div>
                    <div className="text-white/60 text-xs">Health Insurance</div>
                  </div>
                </div>
                <div className="text-2xl font-heading font-bold text-white">$2,50,000</div>
                <div className="text-green-400 text-xs mt-1">Settled in 7 days</div>
              </div>

              <div className="absolute top-32 left-0 w-64 bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5 animate-float" style={{animationDelay:'1s'}}>
                <div className="text-white/60 text-xs mb-2">Renewal Due</div>
                <div className="text-white font-semibold mb-3">Motor Insurance</div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                  <span className="text-red-400 text-sm font-medium">5 days remaining</span>
                </div>
                <div className="mt-3 bg-white/10 rounded-lg p-2 text-center text-xs text-white/70">Tap to Renew Now</div>
              </div>

              <div className="absolute bottom-0 right-10 w-72 bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-5 animate-float" style={{animationDelay:'2s'}}>
                <div className="text-white/60 text-xs mb-3">Portfolio Overview</div>
                <div className="grid grid-cols-2 gap-3">
                  {[['Health','✅'],['Motor','✅'],['Term','✅'],['PA','🔔']].map(([label, icon]) => (
                    <div key={label} className="bg-white/10 rounded-lg p-2 text-center">
                      <div className="text-lg">{icon}</div>
                      <div className="text-white text-xs mt-1">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none">
            <path d="M0 80L1440 80L1440 40C1200 80 960 0 720 40C480 80 240 0 0 40L0 80Z" fill="#f9fafb"/>
          </svg>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="bg-gradient-to-r from-[#0d1a4f] to-[#1a2d70] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((s, i) => <StatCard key={s.label} {...s} delay={i * 100} />)}
          </div>
        </div>
      </section>

      {/* ── PRODUCTS ── */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <AnimatedSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-[#e8f4fc] text-[#1a2d70] rounded-full px-4 py-2 text-sm font-semibold mb-4">
              🛡️ Our Insurance Products
            </div>
            <h2 className="section-title">Comprehensive Coverage for Every Need</h2>
            <p className="section-sub">Choose from our wide range of insurance products tailored for you</p>
          </AnimatedSection>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {PRODUCTS.map((p, i) => (
              <AnimatedSection key={p.to} delay={i * 80}>
                <Link to={p.to} className="group block card hover-lift text-center cursor-pointer border-0 shadow-sm hover:shadow-xl">
                  <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${p.color} flex items-center justify-center text-3xl shadow-lg group-hover:scale-110 transition-all duration-300`}>
                    {p.icon}
                  </div>
                  <h3 className="font-heading font-bold text-[#1a2d70] text-sm mb-1">{p.label}</h3>
                  <p className="text-gray-400 text-xs">{p.sub}</p>
                  <div className="mt-3 text-[#3b9bd5] text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all">Get Quote →</div>
                </Link>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHY US ── */}
      <section className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <AnimatedSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-[#e8f4fc] text-[#3b9bd5] rounded-full px-4 py-2 text-sm font-semibold mb-4">
              ⭐ Why Choose PolicyNest
            </div>
            <h2 className="section-title">Your Insurance Partner for Life</h2>
            <p className="section-sub">We go beyond selling policies — we build lasting relationships</p>
          </AnimatedSection>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_US.map((item, i) => (
              <AnimatedSection key={item.title} delay={i * 100}>
                <div className="group p-6 rounded-2xl border border-gray-100 hover:border-[#3b9bd5]/30 hover:bg-[#e8f4fc]/50 transition-all duration-300 hover-lift">
                  <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">{item.icon}</div>
                  <h3 className={`font-heading font-bold text-lg ${item.color} mb-2`}>{item.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── PARTNERS ── */}
      <section className="py-16 bg-gray-50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <AnimatedSection className="text-center mb-10">
            <h2 className="section-title text-2xl md:text-3xl">Our Trusted Insurance Partners</h2>
            <p className="section-sub text-base">11 leading insurers — one trusted advisor</p>
          </AnimatedSection>
          <div className="flex flex-wrap justify-center gap-3">
            {PARTNERS.map((p, i) => (
              <div key={p}
                className={`px-5 py-3 rounded-xl font-semibold text-sm transition-all duration-500 cursor-default ${
                  activePartner === i
                    ? 'bg-[#1a2d70] text-white shadow-lg shadow-[#1a2d70]/20 scale-105'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-[#3b9bd5]/40'
                }`}>
                {p}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── JOURNEY ── */}
      <section className="py-24 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <AnimatedSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-[#e8f4fc] text-[#3b9bd5] rounded-full px-4 py-2 text-sm font-semibold mb-4">
              🚀 Our Journey
            </div>
            <h2 className="section-title">A Decade of Trust & Excellence</h2>
          </AnimatedSection>

          <div className="relative">
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#3b9bd5]/30 via-[#3b9bd5] to-[#3b9bd5]/30 hidden md:block"></div>
            <div className="space-y-10">
              {MILESTONES.map((m, i) => (
                <AnimatedSection key={m.year} delay={i * 100}>
                  <div className={`flex flex-col md:flex-row items-center gap-8 ${i % 2 === 1 ? 'md:flex-row-reverse' : ''}`}>
                    <div className={`flex-1 ${i % 2 === 0 ? 'md:text-right' : ''}`}>
                      <div className="inline-block card hover-lift">
                        <div className="text-[#3b9bd5] font-heading font-bold text-xl mb-1">{m.year}</div>
                        <div className="font-heading font-bold text-[#1a2d70] text-lg mb-1">{m.title}</div>
                        <div className="text-gray-500 text-sm">{m.desc}</div>
                      </div>
                    </div>
                    <div className="relative z-10 w-12 h-12 bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] rounded-full flex items-center justify-center text-white font-bold shadow-lg flex-shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 hidden md:block"></div>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="py-24 bg-gradient-to-br from-gray-50 to-[#e8f4fc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <AnimatedSection className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-green-50 text-green-700 rounded-full px-4 py-2 text-sm font-semibold mb-4">
              💬 Customer Testimonials
            </div>
            <h2 className="section-title">What Our Clients Say</h2>
            <p className="section-sub">Real experiences from real customers</p>
          </AnimatedSection>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <AnimatedSection key={t.name} delay={i * 150}>
                <div className="card hover-lift h-full flex flex-col border-0 shadow-md">
                  <div className="flex text-[#3b9bd5] mb-4 text-lg">{'★'.repeat(t.rating)}</div>
                  <p className="text-gray-600 italic text-sm leading-relaxed flex-1 mb-6">"{t.text}"</p>
                  <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
                    <div className="w-11 h-11 bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] rounded-full flex items-center justify-center text-white font-bold shadow-md">
                      {t.name[0]}
                    </div>
                    <div>
                      <div className="font-heading font-semibold text-[#1a2d70] text-sm">{t.name}</div>
                      <div className="text-gray-400 text-xs">{t.role} · {t.loc}</div>
                    </div>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-20 hero-gradient relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px'}}></div>
        <AnimatedSection className="relative max-w-4xl mx-auto px-4 text-center">
          <h2 className="font-heading font-black text-4xl md:text-5xl text-white mb-4">Ready to Get Protected?</h2>
          <p className="text-white/70 text-xl mb-10 max-w-2xl mx-auto">
            Get a free consultation with our experts. No hidden charges, no jargon — just the right coverage for you.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact"
              className="bg-[#3b9bd5] hover:bg-[#2a85ba] text-white px-10 py-4 rounded-xl font-bold hover:shadow-2xl hover:shadow-[#3b9bd5]/40 transition-all hover:scale-105 text-lg">
              Get Free Quote →
            </Link>
            <a href="https://wa.me/61491570156" target="_blank" rel="noopener noreferrer"
              className="bg-green-500 hover:bg-green-600 text-white px-10 py-4 rounded-xl font-bold transition-all hover:scale-105 text-lg flex items-center justify-center gap-2">
              💬 WhatsApp Us
            </a>
          </div>
        </AnimatedSection>
      </section>
    </div>
  );
}
