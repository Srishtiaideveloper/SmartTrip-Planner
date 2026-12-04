import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hotel, Plane, Car, Backpack, Sparkles, Calendar, MapPin, Users, ArrowRight } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

function getDefaultFutureDate(daysAhead = 14) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().split('T')[0];
}

export default function ServiceHub() {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('ai_itinerary');

  // Form State
  const [destination, setDestination] = useState('Goa');
  const [dates, setDates] = useState(() => getDefaultFutureDate(14));
  const [guests, setGuests] = useState('2 Guests, 1 Room');

  const handleSearch = (e) => {
    e.preventDefault();
    const query = destination.trim();
    const params = new URLSearchParams();
    if (activeTab === 'ai_itinerary') {
      if (query) params.set('dest', query);
      if (dates) params.set('date', dates);
      if (guests) params.set('guests', guests);
      const qs = params.toString();
      navigate(qs ? `/plan?${qs}` : '/plan');
    } else {
      params.set('search', query);
      params.set('type', activeTab);
      if (dates) params.set('date', dates);
      if (guests) params.set('guests', guests);
      navigate(`/destinations?${params.toString()}`);
    }
  };

  const TABS = [
    { id: 'ai_itinerary', label: 'AI Trip Planner', icon: Sparkles, color: 'from-emerald-500 to-teal-500', badge: 'POPULAR' },
    { id: 'hotels', label: 'Stays & Hotels', icon: Hotel, color: 'from-blue-500 to-indigo-500' },
    { id: 'flights', label: 'Flights', icon: Plane, color: 'from-cyan-500 to-blue-500' },
    { id: 'cabs', label: 'Outstation Cabs', icon: Car, color: 'from-amber-500 to-orange-500' },
    { id: 'packages', label: 'Holiday Packages', icon: Backpack, color: 'from-purple-500 to-pink-500' },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto my-6 px-4 z-20 relative">
      <div className={`rounded-3xl p-4 sm:p-6 border backdrop-blur-xl shadow-2xl transition-all ${
        isDark ? 'bg-slate-900/90 border-white/10 shadow-emerald-500/5' : 'bg-white/95 border-slate-200 shadow-slate-300/50'
      }`}>
        {/* MakeMyTrip-style Service Selection Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 border-b border-white/10">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-300 relative ${
                  active
                    ? `bg-gradient-to-r ${tab.color} text-white shadow-lg shadow-emerald-500/20 scale-[1.02]`
                    : isDark
                      ? 'text-slate-400 hover:text-white hover:bg-white/5'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.badge && (
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-white/20 text-white">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Dynamic Search Fields */}
        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-4 items-end">
          {/* Destination */}
          <div className="space-y-1">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <MapPin className="w-3 h-3 inline mr-1 text-emerald-400" />
              {activeTab === 'flights' ? 'From / To City' : 'Destination'}
            </label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Goa, Manali, Jaipur..."
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold outline-none border transition-all ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white focus:border-emerald-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500'
              }`}
            />
          </div>

          {/* Dates */}
          <div className="space-y-1">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <Calendar className="w-3 h-3 inline mr-1 text-blue-400" />
              Travel Date
            </label>
            <input
              type="date"
              value={dates}
              onChange={(e) => setDates(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold outline-none border transition-all ${
                isDark
                  ? 'bg-white/5 border-white/10 text-white focus:border-blue-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
              }`}
            />
          </div>

          {/* Guests / Passengers */}
          <div className="space-y-1">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <Users className="w-3 h-3 inline mr-1 text-purple-400" />
              {activeTab === 'flights' ? 'Passengers & Class' : 'Guests & Rooms'}
            </label>
            <select
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold outline-none border transition-all ${
                isDark
                  ? 'bg-slate-900 border-white/10 text-white focus:border-purple-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-purple-500'
              }`}
            >
              <option value="1 Guest, 1 Room">1 Guest, 1 Room</option>
              <option value="2 Guests, 1 Room">2 Guests, 1 Room</option>
              <option value="4 Guests, 2 Rooms">4 Guests, 2 Rooms</option>
              <option value="Family Package (4+)">Family Package (4+)</option>
            </select>
          </div>

          {/* Search Button */}
          <button
            type="submit"
            className="w-full btn-primary py-2.5 px-6 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 hover:scale-[1.02] transition-transform"
          >
            SEARCH {activeTab.replace('_', ' ').toUpperCase()}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
