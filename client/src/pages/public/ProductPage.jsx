import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

const PRODUCT_DATA = {
  health: {
    icon: '🏥', title: 'Private Health Insurance', tagline: 'Hospital and extras cover that fits your family',
    accent: 'from-rose-500 to-red-600', accentLight: 'from-rose-50 to-red-50',
    accentBorder: 'border-rose-200', accentText: 'text-rose-600',
    description: 'Private health insurance helps with the cost of treatment as a private patient in hospital, and extras such as dental, optical and physio. Holding hospital cover can also help you avoid the Medicare Levy Surcharge and Lifetime Health Cover loading.',
    benefits: ['Hospital cover from Basic to Gold tiers','Extras for dental, optical and physio','Choice of doctor in hospital','Shorter waits for elective surgery','Can help avoid the Medicare Levy Surcharge','Australian Government rebate on premiums','Family and single parent policies','Ambulance cover included in most policies'],
    companies: ['Medibank Private','Bupa','HCF','nib','HBF','Australian Unity','ahm','GMHBA'],
    faqs: [
      { q: 'What are waiting periods?', a: 'Most policies have a 2 month general wait and a 12 month wait for pre-existing conditions and pregnancy.' },
      { q: 'Can I add my partner and children?', a: 'Yes. Couples, family and single parent policies cover everyone under one premium.' },
      { q: 'What is Lifetime Health Cover loading?', a: 'If you take out hospital cover after 1 July following your 31st birthday, a 2% loading applies for each year you were without cover.' },
    ],
  },
  motor_2w: {
    icon: '🏍️', title: 'Motorcycle Insurance', tagline: 'Ride safe, ride insured',
    accent: 'from-orange-500 to-amber-600', accentLight: 'from-orange-50 to-amber-50',
    accentBorder: 'border-orange-200', accentText: 'text-orange-600',
    description: 'Compulsory Third Party (CTP) insurance is required to register a motorcycle, but it only covers injury to other people. Comprehensive or third party property cover protects your bike and other people\'s property.',
    benefits: ['Comprehensive, third party fire and theft, or third party property','Accidental damage cover','Theft and attempted theft','Storm, flood and fire damage','Rider gear and helmet cover options','Agreed or market value options','Choice of repairer options','Lay-up cover when the bike is off the road'],
    companies: ['NRMA Insurance','AAMI','Allianz','QBE','Suncorp','Youi','RACV','Budget Direct'],
    faqs: [
      { q: 'Is CTP the same as comprehensive cover?', a: 'No. CTP covers injury to other people. Damage to your bike or someone else\'s property needs separate cover.' },
      { q: 'What is agreed value?', a: 'Agreed value is the amount you and the insurer agree the bike is worth, and is paid if it is written off.' },
      { q: 'Can learner riders be covered?', a: 'Yes, though a higher excess usually applies to inexperienced riders.' },
    ],
  },
  motor_4w: {
    icon: '🚗', title: 'Car Insurance', tagline: 'Drive worry-free with the right cover',
    accent: 'from-[#1a2d70] to-[#3b9bd5]', accentLight: 'from-[#e8f4fc] to-[#dbeeff]',
    accentBorder: 'border-[#3b9bd5]/30', accentText: 'text-[#1a2d70]',
    description: 'Comprehensive car insurance covers your own car and other people\'s property after an accident, theft, fire, storm or flood. We compare comprehensive, third party fire and theft, and third party property options for you.',
    benefits: ['Comprehensive accidental damage cover','Third party property damage up to $20M','Theft and fire cover','Storm, hail and flood damage','Hire car after an accident','New car replacement options','Windscreen and glass cover options','Roadside assistance add-ons'],
    companies: ['NRMA Insurance','AAMI','Allianz','QBE','Suncorp','Youi','GIO','Budget Direct'],
    faqs: [
      { q: 'What is the difference between agreed and market value?', a: 'Agreed value is fixed when the policy starts. Market value is what the car is worth at the time of the claim.' },
      { q: 'What is an excess?', a: 'The excess is the amount you pay towards a claim. A higher excess usually means a lower premium.' },
      { q: 'How long does a claim take?', a: 'Most simple claims are approved within a few working days once the insurer has the details and quotes.' },
    ],
  },
  gcv: {
    icon: '🚛', title: 'Truck & Commercial Vehicle Insurance', tagline: 'Protect the vehicles your business runs on',
    accent: 'from-yellow-500 to-yellow-700', accentLight: 'from-yellow-50 to-amber-50',
    accentBorder: 'border-yellow-200', accentText: 'text-yellow-700',
    description: 'Commercial vehicle insurance covers utes, vans, trucks and fleets used for business. It protects you against accidents, theft and third party claims, with options for goods in transit and downtime.',
    benefits: ['Comprehensive or third party cover','Single vehicles or whole fleets','Goods in transit options','Tools of trade cover','Towing and emergency costs','Storm, flood and fire damage','Signwriting and accessories','Business interruption options'],
    companies: ['NRMA Insurance','Allianz','QBE','Suncorp','Zurich','CGU','Vero','AAMI'],
    faqs: [
      { q: 'Do I need commercial cover for a ute?', a: 'If the vehicle is used mainly for business, tell the insurer. A private policy may not respond to business use.' },
      { q: 'Can I cover the goods I carry?', a: 'Yes, goods in transit cover can be added to most commercial vehicle policies.' },
      { q: 'How is the premium calculated?', a: 'Premium depends on the vehicle, its use, where it is garaged, the drivers and the claims history.' },
    ],
  },
  pa: {
    icon: '🛡️', title: 'Personal Accident Insurance', tagline: "Your shield against life's uncertainties",
    accent: 'from-purple-500 to-purple-700', accentLight: 'from-purple-50 to-violet-50',
    accentBorder: 'border-purple-200', accentText: 'text-purple-600',
    description: "Personal accident insurance pays a benefit if an accident causes death, serious injury or time off work. It helps cover bills when you can't work and is popular with sole traders and contractors.",
    benefits: ['Accidental death benefit','Permanent disability lump sum','Weekly benefit while you recover','Broken bones benefit','Hospital stay benefit','Cover at work and at home','Options for sole traders','Cover worldwide, 24 hours a day'],
    companies: ['Allianz','QBE','Zurich','AIA Australia','TAL','MLC Life Insurance','nib','Medibank Private'],
    faqs: [
      { q: 'What accidents are covered?', a: 'Most policies cover accidents at work, at home, on the road and while travelling, subject to the policy wording.' },
      { q: 'Is this the same as workers compensation?', a: 'No. Workers compensation only covers employees for work injuries. Personal accident cover can protect sole traders too.' },
      { q: 'What is not covered?', a: 'Common exclusions include self-inflicted injury, illness and injuries from some high-risk activities.' },
    ],
  },
  life: {
    icon: '💚', title: 'Life & Trauma Insurance', tagline: "Secure your family's financial future",
    accent: 'from-emerald-500 to-green-700', accentLight: 'from-emerald-50 to-green-50',
    accentBorder: 'border-emerald-200', accentText: 'text-emerald-600',
    description: "Life insurance pays a lump sum to your family if you pass away or become terminally ill. Trauma cover pays a lump sum if you suffer a serious illness such as cancer, heart attack or stroke.",
    benefits: ['Lump sum for your family','Terminal illness benefit','Trauma cover for serious illness','TPD cover options','Can be held inside your super','Cover for mortgage and debts','Funeral advancement benefit','Premiums fixed or stepped'],
    companies: ['TAL','AIA Australia','Zurich','MLC Life Insurance','Resolution Life','Clearview','MetLife','NobleOak'],
    faqs: [
      { q: 'How much cover do I need?', a: 'Many people start with enough to clear the mortgage and debts plus several years of family living costs.' },
      { q: 'Should I hold cover inside super?', a: 'Cover inside super can be cheaper on cash flow, but the amount and the type of cover may be limited.' },
      { q: 'Can I change my beneficiaries?', a: 'Yes. You can update beneficiaries or nominations during the policy.' },
    ],
  },
  term: {
    icon: '📋', title: 'Income Protection Insurance', tagline: 'Keep paying the bills if you cannot work',
    accent: 'from-teal-500 to-teal-700', accentLight: 'from-teal-50 to-cyan-50',
    accentBorder: 'border-teal-200', accentText: 'text-teal-600',
    description: 'Income protection pays a monthly benefit of up to 70% of your income if illness or injury stops you working. Premiums for cover held outside super are usually tax deductible.',
    benefits: ['Up to 70% of your income replaced','Waiting periods from 30 days','Benefit periods to age 65','Premiums usually tax deductible','Covers illness and injury','Partial benefit when you return part time','Cover for self-employed people','Rehabilitation support'],
    companies: ['TAL','AIA Australia','Zurich','MLC Life Insurance','Clearview','Resolution Life','MetLife','NobleOak'],
    faqs: [
      { q: 'How long is the waiting period?', a: 'You choose it when you apply. Common choices are 30, 60 or 90 days. A longer wait lowers the premium.' },
      { q: 'Is income protection tax deductible?', a: 'Premiums for cover held outside super are generally tax deductible. Check with your tax adviser.' },
      { q: 'What happens if I stop paying?', a: 'The policy lapses after the grace period. Some insurers let you reinstate it within a short time.' },
    ],
  },
};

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

function FaqItem({ faq }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`bg-white rounded-2xl border transition-all duration-300 overflow-hidden ${open ? 'border-[#3b9bd5] shadow-lg shadow-[#3b9bd5]/10' : 'border-gray-100 shadow-sm hover:border-gray-200'}`}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-6 text-left gap-4">
        <span className={`font-semibold text-base transition-colors ${open ? 'text-[#1a2d70]' : 'text-gray-800'}`}>{faq.q}</span>
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${open ? 'bg-[#1a2d70] rotate-180' : 'bg-gray-100'}`}>
          <svg className={`w-4 h-4 ${open ? 'text-white' : 'text-gray-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      {open && (
        <div className="px-6 pb-6 text-gray-600 leading-relaxed border-t border-gray-50 pt-4 animate-fade-in">
          {faq.a}
        </div>
      )}
    </div>
  );
}

export default function ProductPage() {
  const { type } = useParams();
  const product = PRODUCT_DATA[type];

  if (!product) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="text-6xl mb-6">🔍</div>
        <h2 className="text-2xl font-heading font-bold text-[#1a2d70] mb-4">Product not found</h2>
        <Link to="/" className="btn-primary">← Go Home</Link>
      </div>
    </div>
  );

  return (
    <div>
      {/* Hero */}
      <section className="hero-gradient text-white pt-32 pb-20 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#3b9bd5] rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-4 py-2 text-sm font-medium text-[#3b9bd5] mb-6 backdrop-blur-sm">
            <span>Insurance Products</span>
            <span className="text-white/40">›</span>
            <span className="text-white">{product.title}</span>
          </div>
          <div className="text-7xl mb-6 animate-float inline-block">{product.icon}</div>
          <h1 className="font-heading font-black text-4xl md:text-5xl lg:text-6xl mb-4">{product.title}</h1>
          <p className="text-white/75 text-xl mb-10 max-w-xl mx-auto">{product.tagline}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/contact" className="btn-sky text-base px-8 py-4">Get Free Quote →</Link>
            <a href="https://wa.me/61491570156" target="_blank" rel="noopener noreferrer"
              className="bg-green-500 hover:bg-green-400 text-white px-8 py-4 rounded-xl font-semibold transition-all hover:scale-105 flex items-center justify-center gap-2">
              💬 WhatsApp Us
            </a>
          </div>
        </div>
      </section>

      {/* What is it */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <AnimSec>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-12 items-center">
              <div className="md:col-span-3">
                <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">Overview</div>
                <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70] mb-6">What is {product.title}?</h2>
                <p className="text-gray-600 text-lg leading-relaxed">{product.description}</p>
              </div>
              <div className="md:col-span-2">
                <div className={`bg-gradient-to-br ${product.accentLight} rounded-2xl p-8 border ${product.accentBorder} text-center`}>
                  <div className="text-6xl mb-4">{product.icon}</div>
                  <p className={`font-semibold ${product.accentText} text-lg`}>{product.title}</p>
                  <p className="text-gray-500 text-sm mt-2">Available from {product.companies.length} leading insurers</p>
                  <Link to="/contact" className="mt-6 block bg-[#1a2d70] text-white py-3 rounded-xl font-semibold hover:bg-[#3b9bd5] transition-colors text-sm">
                    Get Your Quote
                  </Link>
                </div>
              </div>
            </div>
          </AnimSec>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-12">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">Why Choose This Plan</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Key Benefits</h2>
            <p className="text-gray-500 mt-3 text-lg">Everything you get with this coverage</p>
          </AnimSec>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {product.benefits.map((b, i) => (
              <AnimSec key={b} delay={i * 60}>
                <div className="flex items-start gap-4 bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:border-[#3b9bd5]/30 hover:shadow-md transition-all group">
                  <div className="w-8 h-8 bg-gradient-to-br from-[#1a2d70] to-[#3b9bd5] rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-gray-700 font-medium pt-0.5">{b}</span>
                </div>
              </AnimSec>
            ))}
          </div>
        </div>
      </section>

      {/* Companies */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-12">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">Our Partners</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Available from These Insurers</h2>
            <p className="text-gray-500 mt-3">We compare plans across top insurers to get you the best deal</p>
          </AnimSec>
          <AnimSec>
            <div className="flex flex-wrap gap-3 justify-center">
              {product.companies.map(c => (
                <div key={c}
                  className="bg-gradient-to-br from-[#1a2d70]/5 to-[#3b9bd5]/10 border border-[#1a2d70]/15 text-[#1a2d70] px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#1a2d70] hover:text-white hover:border-[#1a2d70] transition-all duration-300 cursor-default">
                  {c}
                </div>
              ))}
            </div>
          </AnimSec>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <AnimSec className="text-center mb-12">
            <div className="inline-block bg-[#1a2d70]/10 text-[#1a2d70] text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">Got Questions?</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl text-[#1a2d70]">Frequently Asked Questions</h2>
          </AnimSec>
          <AnimSec>
            <div className="space-y-4">
              {product.faqs.map(faq => <FaqItem key={faq.q} faq={faq} />)}
            </div>
          </AnimSec>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 hero-gradient text-white text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#3b9bd5] rounded-full blur-3xl"></div>
        </div>
        <div className="max-w-2xl mx-auto px-4 relative z-10">
          <AnimSec>
            <div className="text-5xl mb-6">{product.icon}</div>
            <h2 className="font-heading font-bold text-3xl md:text-4xl mb-4">Ready to Get {product.title}?</h2>
            <p className="text-white/70 text-lg mb-10">Get an instant quote from our experts — no commitment required</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/contact" className="btn-sky text-base px-8 py-4">Get Your Free Quote →</Link>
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
