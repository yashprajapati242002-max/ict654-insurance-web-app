import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const TEAM = [
  { name: 'Yash Natvarbhai Prajapati', role: 'Manager',         initial: 'Y', desc: 'Runs the office and the renewal desk', color: 'from-[#1a2d70] to-[#3b9bd5]' },
  { name: 'Mohammed Ashraf Ali',      role: 'Renewals & Claims', initial: 'M', desc: 'Keeps every customer covered on time', color: 'from-purple-500 to-purple-700' },
  { name: 'Abdul Sami Md',            role: 'Renewals & Sales',  initial: 'A', desc: 'Finds the right cover for each family', color: 'from-teal-500 to-teal-700' },
];

const VALUES = [
  { icon: '🎯', title: 'Transparency', desc: 'No hidden charges or jargon — clear communication always',           color: 'from-blue-500 to-blue-600' },
  { icon: '🤝', title: 'Trust',        desc: 'Building long-term relationships with every customer',              color: 'from-[#1a2d70] to-[#3b9bd5]' },
  { icon: '⚡', title: 'Speed',        desc: 'Fast policy issuance and quick claim settlements',                   color: 'from-[#3b9bd5] to-[#2a85ba]' },
  { icon: '💡', title: 'Expertise',    desc: 'A decade of knowledge guiding you to the right policy',             color: 'from-emerald-500 to-green-600' },
];

const MILESTONES = [
  { year: '2014', event: 'Founded in Sydney with a mission to simplify insurance' },
  { year: '2016', event: 'Expanded to Motor & Life insurance products' },
  { year: '2018', event: 'Crossed 1,000 active policies under management' },
  { year: '2020', event: 'Launched digital renewal reminders & online support' },
  { year: '2023', event: "Partnered with 11 of Australia's best-known insurers" },
  { year: '2024', event: '10,000+ policies managed with 98% claim success rate' },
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

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="hero-gradient text-white pt-36 pb-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-20 w-96 h-96 bg-[#3b9bd5] rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm font-medium text-[#3b9bd5] mb-6">
            Trusted Since 2014
          </div>
          <h1 className="font-heading font-black text-5xl md:text-6xl mb-6 leading-tight">
            About <span className="text-[#3b9bd5]">PolicyNest</span>
          </h1>
          <p className="text-white/75 text-xl max-w-2xl mx-auto leading-relaxed">
            Your local insurance partner, helping Australian families and small businesses find the right cover from leading insurers.
          </p>
          <div className="flex flex-wrap gap-8 justify-center mt-12">
            {[['2014','Year Founded'],['10,000+','Active Policies'],['11','Insurer Partners'],['98%','Claim Success']].map(([val, label]) => (
              <div key={label} className="text-center">
                <div className="text-3xl font-heading font-black text-[#3b9bd5]">{val}</div>
                <div className="text-white/60 text-sm mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <AnimSec>
              <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-5">Our Story</div>
              <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70] mb-6">Built on Trust, Driven by Purpose</h2>
              <div className="space-y-4 text-gray-600 leading-relaxed">
                <p>PolicyNest was founded in 2014 with a simple mission: to make insurance accessible, understandable, and trustworthy for every Australian family and business.</p>
                <p>We saw how confusing and overwhelming insurance could be, and decided to change that — one policy at a time. Starting with private health and car insurance in Sydney, we've grown to offer 7 comprehensive insurance products.</p>
                <p>Today, PolicyNest manages over 10,000 active policies, with a 98% claim success rate and a dedicated team committed to ensuring you always get the support you need, when you need it most.</p>
              </div>
              <div className="mt-8">
                <Link to="/contact" className="btn-primary inline-flex items-center gap-2">Talk to Our Experts →</Link>
              </div>
            </AnimSec>

            {/* Timeline */}
            <AnimSec delay={150}>
              <div className="relative">
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-[#1a2d70] to-[#3b9bd5]"></div>
                <div className="space-y-6">
                  {MILESTONES.map((m) => (
                    <div key={m.year} className="flex gap-6 pl-3">
                      <div className="relative">
                        <div className="w-6 h-6 bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] rounded-full flex-shrink-0 flex items-center justify-center ring-4 ring-white relative z-10">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      </div>
                      <div className="pb-2">
                        <div className="text-[#3b9bd5] font-bold text-sm">{m.year}</div>
                        <div className="text-gray-600 text-sm leading-relaxed mt-0.5">{m.event}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </AnimSec>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-14">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">What We Stand For</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Our Core Values</h2>
            <p className="text-gray-500 mt-3 text-lg">The principles that guide everything we do</p>
          </AnimSec>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((v, i) => (
              <AnimSec key={v.title} delay={i * 80}>
                <div className="bg-white rounded-2xl p-7 border border-gray-100 shadow-sm hover-lift text-center group">
                  <div className={`w-16 h-16 bg-gradient-to-br ${v.color} rounded-2xl flex items-center justify-center text-3xl mx-auto mb-5 group-hover:scale-110 transition-transform duration-300`}>
                    {v.icon}
                  </div>
                  <h3 className="font-heading font-bold text-[#1a2d70] text-lg mb-2">{v.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{v.desc}</p>
                </div>
              </AnimSec>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-14">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">The People Behind PolicyNest</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Meet Our Team</h2>
            <p className="text-gray-500 mt-3 text-lg">Dedicated professionals committed to your protection</p>
          </AnimSec>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {TEAM.map((m, i) => (
              <AnimSec key={m.name} delay={i * 80}>
                <div className="bg-white rounded-2xl p-7 border border-gray-100 shadow-sm hover-lift text-center group">
                  <div className={`w-20 h-20 bg-gradient-to-br ${m.color} rounded-2xl flex items-center justify-center text-white font-black text-2xl mx-auto mb-5 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                    {m.initial}
                  </div>
                  <h3 className="font-heading font-bold text-[#1a2d70] text-base">{m.name}</h3>
                  <p className="text-[#3b9bd5] font-semibold text-sm my-1">{m.role}</p>
                  <p className="text-gray-400 text-xs">{m.desc}</p>
                </div>
              </AnimSec>
            ))}
          </div>
        </div>
      </section>

      {/* Partners Banner */}
      <section className="py-16 bg-[#0d1a4f]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <AnimSec>
            <p className="text-[#3b9bd5] text-xs font-bold uppercase tracking-widest mb-4">Our Insurance Partners</p>
            <div className="flex flex-wrap gap-3 justify-center">
              {['Medibank Private', 'Bupa', 'HCF', 'nib', 'NRMA Insurance', 'AAMI', 'Allianz', 'QBE', 'Suncorp', 'Youi', 'TAL'].map(p => (
                <span key={p} className="bg-white/10 text-white/70 border border-white/10 px-4 py-2 rounded-xl text-sm font-medium hover:bg-white/20 hover:text-white transition-all">
                  {p}
                </span>
              ))}
            </div>
          </AnimSec>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 hero-gradient text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-[#3b9bd5] rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-2xl mx-auto px-4 text-center relative z-10">
          <AnimSec>
            <h2 className="font-heading font-bold text-3xl md:text-4xl mb-4">Let's Protect What Matters Most</h2>
            <p className="text-white/70 text-lg mb-10">Talk to our experts today — free consultation, no obligations</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/contact" className="btn-sky text-base px-8 py-4">Contact Us Today →</Link>
              <a href="tel:+61255501234" className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-8 py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2">
                📞 Call Us Now
              </a>
            </div>
          </AnimSec>
        </div>
      </section>
    </div>
  );
}
