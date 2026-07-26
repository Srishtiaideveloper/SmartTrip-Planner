import { useEffect } from 'react';
import { X, MapPin, Calendar, Clock, IndianRupee, Leaf, Star, Sparkles, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/* ─── Real Destination Images Database ─── */
const DESTINATION_IMAGES = {
  'Goa': [
    'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1548013146-72479768bada?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1614082242765-7c98ca0f3df3?w=800&auto=format&fit=crop&q=80',
  ],
  'Manali': [
    'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1597074866923-dc0589150358?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=800&auto=format&fit=crop&q=80',
  ],
  'Jaipur': [
    'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1603201667141-5a2d4c673378?w=800&auto=format&fit=crop&q=80',
  ],
  'Kerala': [
    'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?w=800&auto=format&fit=crop&q=80',
  ],
  'Varanasi': [
    'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1571536802807-30451e3955d8?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=800&auto=format&fit=crop&q=80',
  ],
  'Ladakh': [
    'https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  ],
  'Shimla': [
    'https://images.unsplash.com/photo-1597074866923-dc0589150358?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&auto=format&fit=crop&q=80',
  ],
  'Udaipur': [
    'https://images.unsplash.com/photo-1615837136849-0951b07256c6?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800&auto=format&fit=crop&q=80',
  ],
  'Rishikesh': [
    'https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  ],
  'Kashmir': [
    'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  ],
  'Agra': [
    'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1548013146-72479768bada?w=800&auto=format&fit=crop&q=80',
  ],
  'Darjeeling': [
    'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?w=800&auto=format&fit=crop&q=80',
  ],
};

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80',
];

const DESTINATION_DESCRIPTIONS = {
  'Goa': 'Experience the perfect blend of sun-kissed golden beaches, Portuguese heritage architecture, vibrant spice plantations, and sustainable coastal homestays in India\'s beach paradise.',
  'Manali': 'Nestled in the breathtaking Himalayas of Himachal Pradesh, Manali offers pine-forested valley treks, solar-powered eco-cottages, snow-capped peaks, and peaceful mountain walks.',
  'Jaipur': 'Discover the regal Pink City of Rajasthan. Home to majestic forts like Amber and Nahargarh, vibrant bazaars, traditional Rajasthani block printing workshops, and royal havelis.',
  'Kerala': 'Known as God\'s Own Country. Glide through serene backwaters on solar-powered houseboats, explore tea estates in Munnar, and rejuvenate with authentic Ayurvedic wellness treatments.',
  'Varanasi': 'One of the world\'s oldest living cities. Experience spiritual boat rides along the sacred Ganges river, mesmerising evening Ganga Aarti ceremonies, and ancient temple walks.',
  'Ladakh': 'A high-altitude desert paradise featuring crystal-clear turquoise Pangong Lake, dramatic mountain passes like Khardung La, and ancient Buddhist monasteries.',
};

export default function TripDetailsModal({ isOpen, trip, onClose }) {
  const { isDark } = useTheme();

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !trip) return null;

  // Match real images
  let images = DEFAULT_IMAGES;
  for (const key in DESTINATION_IMAGES) {
    if (trip.destination.toLowerCase().includes(key.toLowerCase()) || (trip.state && trip.state.toLowerCase().includes(key.toLowerCase()))) {
      images = DESTINATION_IMAGES[key];
      break;
    }
  }

  // Match description
  let description = 'Discover an incredible travel experience featuring local culture, eco-friendly activities, curated dining, and sustainable stays.';
  for (const key in DESTINATION_DESCRIPTIONS) {
    if (trip.destination.toLowerCase().includes(key.toLowerCase()) || (trip.state && trip.state.toLowerCase().includes(key.toLowerCase()))) {
      description = DESTINATION_DESCRIPTIONS[key];
      break;
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-3xl max-h-[90vh] bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-y-auto scrollbar-hide">
        {/* Header Hero Image Gallery */}
        <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-slate-950">
          <img
            src={images[0]}
            alt={trip.destination}
            className="w-full h-full object-cover brightness-90 hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-black/50 backdrop-blur-md text-white/80 hover:text-white hover:bg-black/80 transition-all z-20"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Destination Title & Badge Overlay */}
          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex items-center gap-2 mb-2">
              {trip.state && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold">
                  {trip.state}
                </span>
              )}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                trip.status === 'completed' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                trip.status === 'confirmed' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {trip.status.toUpperCase()}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2 drop-shadow-md">
              {trip.destination}
            </h2>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          {/* Key Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Duration</p>
                <p className="text-sm font-bold text-white">{trip.duration}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                <IndianRupee className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Budget</p>
                <p className="text-sm font-bold text-white">{trip.budget}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-400">
                <Leaf className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Eco Score</p>
                <p className="text-sm font-bold text-teal-400">{trip.eco_score}/100</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Star className="w-5 h-5 fill-amber-400" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Rating</p>
                <p className="text-sm font-bold text-white">{trip.rating > 0 ? `${trip.rating}/5` : 'Unrated'}</p>
              </div>
            </div>
          </div>

          {/* Destination Overview & Description */}
          <div>
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Destination Overview
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed bg-white/[0.02] p-4 rounded-xl border border-white/5">
              {description}
            </p>
          </div>

          {/* Real Destination Photo Gallery */}
          <div>
            <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-emerald-400" />
              Real Destination Photos
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {images.map((imgUrl, idx) => (
                <div key={idx} className="group relative h-36 rounded-xl overflow-hidden border border-white/10 bg-slate-950">
                  <img
                    src={imgUrl}
                    alt={`${trip.destination} view ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                </div>
              ))}
            </div>
          </div>

          {/* Activities List */}
          {trip.activities && trip.activities.length > 0 && (
            <div>
              <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Planned Activities & Highlights
              </h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {trip.activities.map((act, i) => (
                  <div key={i} className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/5 text-sm text-slate-300">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tags */}
          {trip.tags && trip.tags.length > 0 && (
            <div className="flex items-center gap-2 pt-2 border-t border-white/5">
              <span className="text-xs font-semibold text-slate-400">Tags:</span>
              <div className="flex flex-wrap gap-1.5">
                {trip.tags.map((tag, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/5 text-slate-300 border border-white/5">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
