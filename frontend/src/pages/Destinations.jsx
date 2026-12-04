import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useTheme } from '../context/ThemeContext';
import { MapPin, Calendar, Leaf, IndianRupee, Star, ArrowRight, Search, Sparkles, X } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getDestinationImages } from '../services/destinationImages';

/* ─── Top Indian Destinations Data ─── */
const destinations = [
  {
    id: 1,
    name: 'Manali',
    state: 'Himachal Pradesh',
    tagline: 'Gateway to the Himalayas',
    description: 'Snow-capped peaks, adventure sports, and serene valleys make Manali a paradise for nature lovers.',
    bestTime: 'Oct - Feb (Snow) / Mar - Jun (Pleasant)',
    budget: '₹12,000 - ₹20,000',
    ecoScore: 92,
    rating: 4.8,
    tags: ['Mountains', 'Adventure', 'Snow'],
    services: ['hotels', 'cabs', 'packages'],
    activities: ['Rohtang Pass', 'Solang Valley', 'Old Manali', 'Paragliding'],
    gradient: 'from-blue-500 to-cyan-500',
    emoji: '🏔️',
  },
  {
    id: 2,
    name: 'Goa',
    state: 'Goa',
    tagline: 'Sun, Sand & Serenity',
    description: 'India\'s beach capital offers golden sands, Portuguese heritage, vibrant nightlife, and fresh seafood.',
    bestTime: 'Nov - Feb (Peak) / Sep - Oct (Monsoon beauty)',
    budget: '₹8,000 - ₹15,000',
    ecoScore: 85,
    rating: 4.6,
    tags: ['Beach', 'Nightlife', 'Heritage'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Beach Hopping', 'Water Sports', 'Old Goa Churches', 'Spice Plantation'],
    gradient: 'from-amber-500 to-orange-500',
    emoji: '🏖️',
  },
  {
    id: 3,
    name: 'Jaipur',
    state: 'Rajasthan',
    tagline: 'The Pink City of Royals',
    description: 'Majestic forts, vibrant bazaars, and royal heritage make Jaipur a crown jewel of Indian tourism.',
    bestTime: 'Oct - Mar (Winter)',
    budget: '₹8,000 - ₹12,000',
    ecoScore: 90,
    rating: 4.7,
    tags: ['Heritage', 'Culture', 'Architecture'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Amber Fort', 'Hawa Mahal', 'City Palace', 'Jantar Mantar'],
    gradient: 'from-pink-500 to-rose-500',
    emoji: '🏰',
  },
  {
    id: 4,
    name: 'Kerala Backwaters',
    state: 'Kerala',
    tagline: 'God\'s Own Country',
    description: 'Emerald backwaters, lush tea gardens, Ayurvedic retreats, and rich biodiversity await in Kerala.',
    bestTime: 'Sep - Mar (Post-monsoon)',
    budget: '₹15,000 - ₹25,000',
    ecoScore: 96,
    rating: 4.9,
    tags: ['Nature', 'Wellness', 'Backwaters'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Houseboat Stay', 'Ayurveda Spa', 'Tea Garden Tour', 'Kathakali Show'],
    gradient: 'from-emerald-500 to-teal-500',
    emoji: '🌴',
  },
  {
    id: 5,
    name: 'Varanasi',
    state: 'Uttar Pradesh',
    tagline: 'The Spiritual Heart of India',
    description: 'One of the world\'s oldest cities, Varanasi offers a profound spiritual experience on the banks of the Ganges.',
    bestTime: 'Oct - Mar (Winter)',
    budget: '₹6,000 - ₹10,000',
    ecoScore: 94,
    rating: 4.5,
    tags: ['Spiritual', 'History', 'Culture'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Ganga Aarti', 'Boat Ride at Dawn', 'Temple Walk', 'Silk Shopping'],
    gradient: 'from-orange-500 to-amber-500',
    emoji: '🛕',
  },
  {
    id: 6,
    name: 'Ladakh',
    state: 'Ladakh',
    tagline: 'Land of High Passes',
    description: 'Breathtaking landscapes, crystal-clear lakes, and ancient monasteries in the roof of the world.',
    bestTime: 'Jun - Sep (Summer)',
    budget: '₹25,000 - ₹40,000',
    ecoScore: 88,
    rating: 4.9,
    tags: ['Adventure', 'Nature', 'Road Trip'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Pangong Lake', 'Khardung La Pass', 'Nubra Valley', 'Monastery Visit'],
    gradient: 'from-indigo-500 to-blue-500',
    emoji: '🏔️',
  },
  {
    id: 7,
    name: 'Udaipur',
    state: 'Rajasthan',
    tagline: 'City of Lakes',
    description: 'Romantic lakeside palaces, boat rides, and royal Rajput heritage make Udaipur truly magical.',
    bestTime: 'Sep - Mar',
    budget: '₹10,000 - ₹18,000',
    ecoScore: 89,
    rating: 4.7,
    tags: ['Romance', 'Heritage', 'Lakes'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Lake Pichola Boat Ride', 'City Palace', 'Sajjangarh Fort', 'Vintage Car Museum'],
    gradient: 'from-violet-500 to-purple-500',
    emoji: '🏰',
  },
  {
    id: 8,
    name: 'Andaman Islands',
    state: 'Andaman & Nicobar',
    tagline: 'Tropical Paradise',
    description: 'Pristine beaches, coral reefs, and turquoise waters make Andaman a dream tropical getaway.',
    bestTime: 'Oct - May',
    budget: '₹20,000 - ₹35,000',
    ecoScore: 91,
    rating: 4.8,
    tags: ['Beach', 'Scuba', 'Island'],
    services: ['hotels', 'flights', 'packages'],
    activities: ['Scuba Diving', 'Radhanagar Beach', 'Cellular Jail', 'Glass Bottom Boat'],
    gradient: 'from-cyan-500 to-teal-500',
    emoji: '🏝️',
  },
  {
    id: 9,
    name: 'Rishikesh',
    state: 'Uttarakhand',
    tagline: 'Yoga Capital of the World',
    description: 'Adventure meets spirituality — river rafting, bungee jumping, yoga ashrams, and Ganga aarti.',
    bestTime: 'Sep - Nov / Feb - May',
    budget: '₹5,000 - ₹12,000',
    ecoScore: 93,
    rating: 4.6,
    tags: ['Adventure', 'Spiritual', 'Yoga'],
    services: ['hotels', 'cabs', 'packages'],
    activities: ['River Rafting', 'Bungee Jumping', 'Yoga Retreat', 'Beatles Ashram'],
    gradient: 'from-lime-500 to-emerald-500',
    emoji: '🧘',
  },
  {
    id: 10,
    name: 'Darjeeling',
    state: 'West Bengal',
    tagline: 'Queen of the Hills',
    description: 'Rolling tea estates, the iconic toy train, and stunning views of Kanchenjunga.',
    bestTime: 'Mar - May / Oct - Nov',
    budget: '₹8,000 - ₹15,000',
    ecoScore: 90,
    rating: 4.5,
    tags: ['Hill Station', 'Tea', 'Nature'],
    services: ['hotels', 'cabs', 'packages'],
    activities: ['Tiger Hill Sunrise', 'Toy Train Ride', 'Tea Garden Visit', 'Peace Pagoda'],
    gradient: 'from-green-500 to-lime-500',
    emoji: '🍵',
  },
  {
    id: 11,
    name: 'Hampi',
    state: 'Karnataka',
    tagline: 'Ruins of a Glorious Empire',
    description: 'UNESCO World Heritage site with stunning Vijayanagara ruins, boulder landscapes, and temples.',
    bestTime: 'Oct - Feb',
    budget: '₹5,000 - ₹10,000',
    ecoScore: 95,
    rating: 4.7,
    tags: ['Heritage', 'History', 'UNESCO'],
    services: ['hotels', 'cabs', 'packages'],
    activities: ['Temple Exploration', 'Coracle Ride', 'Sunset at Hemakuta', 'Boulder Climbing'],
    gradient: 'from-yellow-500 to-orange-500',
    emoji: '🏛️',
  },
  {
    id: 12,
    name: 'Meghalaya',
    state: 'Meghalaya',
    tagline: 'Abode of Clouds',
    description: 'Living root bridges, cleanest village in Asia, stunning waterfalls, and lush green landscapes.',
    bestTime: 'Oct - May',
    budget: '₹12,000 - ₹20,000',
    ecoScore: 97,
    rating: 4.8,
    tags: ['Nature', 'Offbeat', 'Eco-Tourism'],
    services: ['hotels', 'flights', 'cabs', 'packages'],
    activities: ['Living Root Bridge Trek', 'Dawki River', 'Mawlynnong Village', 'Nohkalikai Falls'],
    gradient: 'from-teal-500 to-cyan-500',
    emoji: '🌿',
  },
];

/* ─── Destination Card ─── */
function DestinationCard({ dest, isDark }) {
  return (
    <div className={`group relative rounded-2xl overflow-hidden transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl ${
      isDark
        ? 'bg-slate-800/50 border border-white/5 hover:border-white/15 hover:shadow-emerald-500/10'
        : 'bg-white border border-slate-200 hover:border-emerald-300 hover:shadow-emerald-500/10'
    }`}>
      {/* Real Destination Header Image */}
      <div className="relative h-40 overflow-hidden bg-slate-950">
        <img
          src={getDestinationImages(dest.name)[0]}
          alt={dest.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 brightness-90"
        />
        {/* Eco Badge */}
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm border border-white/10">
          <Leaf className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-xs font-bold text-white">{dest.ecoScore}</span>
        </div>
        {/* Rating */}
        <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm border border-white/10">
          <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
          <span className="text-xs font-bold text-white">{dest.rating}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{dest.name}</h3>
            <p className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
              <MapPin className="w-3 h-3 inline mr-0.5" />{dest.state}
            </p>
          </div>
        </div>

        <p className={`text-sm italic mb-3 ${isDark ? 'text-amber-400/80' : 'text-amber-600'}`}>"{dest.tagline}"</p>
        <p className={`text-sm mb-3 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{dest.description}</p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {dest.tags.map((tag) => (
            <span key={tag} className={`text-xs px-2.5 py-1 rounded-full font-medium ${
              isDark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-600'
            }`}>
              {tag}
            </span>
          ))}
        </div>

        {/* Info */}
        <div className={`space-y-1.5 mb-4 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-emerald-500" />
            <span>{dest.bestTime}</span>
          </div>
          <div className="flex items-center gap-2">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-500" />
            <span>{dest.budget}</span>
          </div>
        </div>

        {/* Activities */}
        <div className="mb-4">
          <p className={`text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>Top Activities:</p>
          <div className="flex flex-wrap gap-1">
            {dest.activities.map((act) => (
              <span key={act} className={`text-xs px-2 py-0.5 rounded-md ${
                isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
              }`}>
                {act}
              </span>
            ))}
          </div>
        </div>

        {/* Verified Community Review */}
        <div className={`p-2.5 rounded-xl mb-4 border text-xs ${
          isDark ? 'bg-white/[0.02] border-white/5 text-slate-300' : 'bg-slate-50 border-slate-100 text-slate-600'
        }`}>
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold flex items-center gap-1 text-emerald-400">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> Verified Traveler Review
            </span>
            <span className="text-[10px] text-slate-400">2 days ago</span>
          </div>
          <p className="italic">"Best eco-trip experience! Loved the local food and homestay."</p>
        </div>

        {/* CTA */}
        <Link
          to={`/plan?dest=${encodeURIComponent(dest.name + ', ' + dest.state)}`}
          className={`group/btn flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 bg-gradient-to-r ${dest.gradient} text-white hover:shadow-lg hover:shadow-emerald-500/25 active:scale-[0.98]`}
        >
          Plan This Trip
          <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}

const SERVICE_TYPE_LABELS = {
  hotels: 'Stays & Hotels',
  flights: 'Flights',
  cabs: 'Outstation Cabs',
  packages: 'Holiday Packages',
};

/* ─── Destinations Page ─── */
export default function Destinations() {
  const { isDark } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('search') || searchParams.get('q') || '';
  const urlType = searchParams.get('type') || '';

  const [search, setSearch] = useState(urlQuery);
  const [activeFilter, setActiveFilter] = useState('All');

  useEffect(() => {
    setSearch(urlQuery);
  }, [urlQuery]);

  const filters = ['All', 'Mountains', 'Beach', 'Heritage', 'Nature', 'Spiritual', 'Adventure'];

  const q = search.trim().toLowerCase();
  const filtered = destinations.filter((d) => {
    const matchSearch = !q ||
      d.name.toLowerCase().includes(q) ||
      d.state.toLowerCase().includes(q) ||
      `${d.name}, ${d.state}`.toLowerCase().includes(q) ||
      q.includes(d.name.toLowerCase()) ||
      d.description.toLowerCase().includes(q) ||
      d.tags.some(t => t.toLowerCase().includes(q)) ||
      d.activities.some(a => a.toLowerCase().includes(q));
    const matchesType =
      !urlType ||
      (Array.isArray(d.services)
        ? d.services.includes(urlType)
        : Array.isArray(d.tags)
          ? d.tags.some((t) => t.toLowerCase().includes(urlType.toLowerCase()))
          : true);
    const matchFilter = activeFilter === 'All' || d.tags.includes(activeFilter);
    return matchSearch && matchesType && matchFilter;
  });

  const handleClearSearch = () => {
    setSearch('');
    setActiveFilter('All');
    if (urlQuery || urlType) {
      setSearchParams({});
    }
  };

  return (
    <div className={isDark ? 'bg-slate-950' : 'bg-slate-50'}>
      <Navbar />

      {/* Hero Section */}
      <section className={`pt-28 pb-12 px-4 ${isDark ? 'bg-gradient-to-b from-slate-900 to-slate-950' : 'bg-gradient-to-b from-emerald-50 to-slate-50'}`}>
        <div className="max-w-6xl mx-auto text-center">
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6 ${
            isDark ? 'bg-white/5 border border-white/10' : 'bg-emerald-100 border border-emerald-200'
          }`}>
            <span className="text-lg">🇮🇳</span>
            <span className={`text-sm font-medium ${isDark ? 'text-slate-300' : 'text-emerald-700'}`}>
              Explore Incredible India
            </span>
          </div>
          <h1 className={`text-4xl md:text-5xl font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Top Indian <span className="gradient-text">Destinations</span>
          </h1>
          <p className={`text-lg max-w-2xl mx-auto mb-8 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            From the snow-capped Himalayas to tropical beaches — discover the best places to visit across India with eco-friendly travel recommendations.
          </p>

          {/* Search */}
          <div className="max-w-md mx-auto relative mb-8">
            <Search className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
            <input
              type="text"
              placeholder="Search destinations, states, or tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`w-full pl-12 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${
                isDark
                  ? 'bg-slate-800/50 border-white/10 text-white placeholder-slate-500'
                  : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'
              }`}
            />
          </div>

          {/* Filter Tags */}
          <div className="flex flex-wrap justify-center gap-2">
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                  activeFilter === f
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25'
                    : isDark
                      ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Destinations Grid */}
      <section className="px-4 pb-20">
        <div className="max-w-6xl mx-auto">
          {(urlType || q) && (
            <div className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border mb-6 ${
              isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-slate-200' : 'bg-emerald-50 border-emerald-200 text-slate-700'
            }`}>
              <div className="text-sm">
                {urlType && SERVICE_TYPE_LABELS[urlType] && (
                  <span className="font-semibold text-emerald-500 mr-2">
                    {SERVICE_TYPE_LABELS[urlType]} Search:
                  </span>
                )}
                <span>
                  {q ? (
                    <>Showing curated eco-destinations matching <strong>"{search.trim()}"</strong></>
                  ) : (
                    <>Browse curated destinations for your trip</>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {search.trim() && (
                  <Link
                    to={`/plan?dest=${encodeURIComponent(search.trim())}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI Plan for "{search.trim()}"
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isDark ? 'border-white/10 text-slate-300 hover:bg-white/5' : 'border-slate-300 text-slate-600 hover:bg-white'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>
          )}

          <p className={`text-sm mb-6 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Showing {filtered.length} destination{filtered.length !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((dest) => (
              <DestinationCard key={dest.id} dest={dest} isDark={isDark} />
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-16">
              <span className="text-5xl mb-4 block">🔍</span>
              <p className={`text-lg font-medium mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                No curated cards matched "{search.trim()}".
              </p>
              {search.trim() ? (
                <div className="flex flex-wrap justify-center gap-3">
                  <Link
                    to={`/plan?dest=${encodeURIComponent(search.trim())}`}
                    className="btn-primary inline-flex items-center gap-2 text-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate AI Trip for "{search.trim()}"
                  </Link>
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="btn-secondary text-sm"
                  >
                    Show All Destinations
                  </button>
                </div>
              ) : (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Try a different search or filter.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
