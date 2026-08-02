import { useState } from 'react';
import { Tag, Sparkles, Copy, Check, Gift } from 'lucide-react';
import { useToast } from './ui/Toast';
import { useTheme } from '../context/ThemeContext';

const OFFERS = [
  {
    id: 1,
    title: 'Flat ₹1,500 Off on 1st AI Trip',
    code: 'FIRSTTRIP',
    desc: 'Valid on all AI-generated travel itineraries above ₹10,000.',
    gradient: 'from-emerald-600 to-teal-700',
    tag: 'NEW USER',
  },
  {
    id: 2,
    title: '10% Instant Off with UPI / GPay',
    code: 'SMARTTRIP10',
    desc: 'Instant discount applied at checkout when paying via UPI.',
    gradient: 'from-blue-600 to-indigo-700',
    tag: 'BANK OFFER',
  },
  {
    id: 3,
    title: 'Monsoon Special — Flat 20% Off Goa & Kerala Stays',
    code: 'MONSOON20',
    desc: 'Get eco-resort upgrades + 100% free carbon offset guarantee.',
    gradient: 'from-purple-600 to-pink-700',
    tag: 'LIMITED TIME',
  },
];

export default function OffersBanner() {
  const toast = useToast();
  const { isDark } = useTheme();
  const [copiedCode, setCopiedCode] = useState('');

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Copied code: ${code}! Use it at checkout.`);
    setTimeout(() => setCopiedCode(''), 3000);
  };

  return (
    <section className="py-10 px-4 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5 mb-1">
            <Gift className="w-4 h-4" /> Exclusive Deals & Discounts
          </span>
          <h2 className={`text-xl sm:text-2xl font-extrabold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Offers You Can't Miss
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {OFFERS.map((offer) => (
          <div
            key={offer.id}
            className={`rounded-2xl p-5 bg-gradient-to-br ${offer.gradient} text-white shadow-xl relative overflow-hidden group hover:scale-[1.02] transition-all duration-300`}
          >
            {/* Background Orb */}
            <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-white/10 rounded-full blur-xl group-hover:scale-150 transition-transform" />

            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
                {offer.tag}
              </span>
              <Sparkles className="w-4 h-4 text-white/70" />
            </div>

            <h3 className="text-base font-bold mb-1 leading-snug">{offer.title}</h3>
            <p className="text-xs text-white/80 mb-4 leading-relaxed">{offer.desc}</p>

            <div className="flex items-center justify-between pt-2 border-t border-white/20">
              <span className="font-mono text-xs font-bold tracking-wider bg-black/30 px-3 py-1.5 rounded-lg">
                {offer.code}
              </span>
              <button
                onClick={() => handleCopyCode(offer.code)}
                className="flex items-center gap-1.5 text-xs font-bold bg-white text-slate-900 px-3 py-1.5 rounded-lg shadow-md hover:bg-slate-100 transition-colors"
              >
                {copiedCode === offer.code ? (
                  <><Check className="w-3.5 h-3.5 text-emerald-600" /> Copied</>
                ) : (
                  <><Copy className="w-3.5 h-3.5" /> Copy Code</>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
