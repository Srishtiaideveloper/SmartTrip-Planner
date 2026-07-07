import { Link } from 'react-router-dom';
import { ArrowRight, Play, MapPin, Shield, Leaf, Mountain, Palmtree, Compass } from 'lucide-react';

/* ─── Floating Destination Badges ─── */
const destinations = [
  { name: 'Manali', emoji: '🏔️', delay: '' },
  { name: 'Goa', emoji: '🏖️', delay: 'animate-delay-200' },
  { name: 'Kerala', emoji: '🌴', delay: 'animate-delay-500' },
  { name: 'Jaipur', emoji: '🏰', delay: 'animate-delay-300' },
  { name: 'Ladakh', emoji: '🏔️', delay: 'animate-delay-700' },
  { name: 'Varanasi', emoji: '🛕', delay: 'animate-delay-400' },
];

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-hero-gradient" />
      <div className="absolute inset-0 bg-grid opacity-40" />

      {/* Floating Orbs */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-[100px] animate-float" />
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-teal-500/8 rounded-full blur-[120px] animate-float animate-delay-300" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[150px] animate-pulse-slow" />
      {/* Extra warm orb for India theme */}
      <div className="absolute top-40 right-20 w-64 h-64 bg-amber-500/8 rounded-full blur-[100px] animate-float animate-delay-500" />

      {/* Floating Destination Badges */}
      <div className="absolute top-28 right-[12%] hidden lg:block">
        <div className="w-auto px-4 py-2 rounded-2xl glass rotate-6 animate-float flex items-center gap-2">
          <span className="text-xl">🏔️</span>
          <span className="text-sm font-semibold text-emerald-400">Manali</span>
        </div>
      </div>
      <div className="absolute bottom-36 left-[10%] hidden lg:block">
        <div className="w-auto px-4 py-2 rounded-2xl glass -rotate-6 animate-float animate-delay-500 flex items-center gap-2">
          <span className="text-xl">🌴</span>
          <span className="text-sm font-semibold text-teal-400">Kerala</span>
        </div>
      </div>
      <div className="absolute top-[42%] right-[6%] hidden lg:block">
        <div className="w-auto px-4 py-2 rounded-2xl glass rotate-3 animate-float animate-delay-700 flex items-center gap-2">
          <span className="text-xl">🏖️</span>
          <span className="text-sm font-semibold text-cyan-400">Goa</span>
        </div>
      </div>
      <div className="absolute top-[55%] left-[8%] hidden lg:block">
        <div className="w-auto px-4 py-2 rounded-2xl glass -rotate-3 animate-float animate-delay-300 flex items-center gap-2">
          <span className="text-xl">🏰</span>
          <span className="text-sm font-semibold text-amber-400">Jaipur</span>
        </div>
      </div>
      <div className="absolute top-24 left-[30%] hidden lg:block">
        <div className="w-auto px-3 py-1.5 rounded-xl glass rotate-12 animate-float animate-delay-200 flex items-center gap-1.5">
          <span className="text-lg">🛕</span>
          <span className="text-xs font-semibold text-orange-400">Varanasi</span>
        </div>
      </div>
      <div className="absolute bottom-28 right-[25%] hidden lg:block">
        <div className="w-auto px-3 py-1.5 rounded-xl glass -rotate-12 animate-float animate-delay-400 flex items-center gap-1.5">
          <span className="text-lg">🏔️</span>
          <span className="text-xs font-semibold text-blue-400">Ladakh</span>
        </div>
      </div>

      {/* Content */}
      <div className="container-custom relative z-10 pt-24 sm:pt-32 pb-16">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <div className="animate-fade-in-down inline-flex items-center gap-2 px-4 py-2 rounded-full glass border-emerald-500/20 mb-8">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs sm:text-sm font-medium text-slate-300">
              🇮🇳 AI-Powered India Travel Planning
            </span>
          </div>

          {/* Headline */}
          <h1 className="animate-fade-in-up text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
            Explore{' '}
            <span className="gradient-text">Incredible India.</span>{' '}
            <span className="text-slate-300">Travel Sustainably.</span>
          </h1>

          {/* Sub-headline */}
          <p className="animate-fade-in-up animate-delay-200 text-base sm:text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed text-balance">
            Plan eco-friendly trips across India — from the Himalayas to Kerala backwaters. 
            Our AI creates personalized itineraries that balance adventure with sustainability.
          </p>

          {/* CTA Buttons */}
          <div className="animate-fade-in-up animate-delay-300 flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              to="/dashboard"
              className="group btn-primary flex items-center gap-2 text-base px-8 py-4"
            >
              Start Planning
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
            <Link
              to="/destinations"
              className="group btn-secondary flex items-center gap-2 text-base px-8 py-4"
            >
              <Compass className="w-4 h-4" />
              Explore Destinations
            </Link>
          </div>

          {/* Stats Bar */}
          <div className="animate-fade-in-up animate-delay-500 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 max-w-3xl mx-auto">
            {[
              { value: '29', label: 'Indian States' },
              { value: '500+', label: 'Destinations' },
              { value: '98%', label: 'Satisfaction' },
              { value: '2.4K', label: 'Tons CO₂ Saved' },
            ].map((stat, i) => (
              <div
                key={i}
                className="glass-card p-4 sm:p-5 hover:bg-white/10 transition-all duration-300 group cursor-default"
              >
                <div className="text-2xl sm:text-3xl font-bold gradient-text group-hover:scale-105 transition-transform duration-300">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-950 to-transparent" />
    </section>
  );
}

export default Hero;
