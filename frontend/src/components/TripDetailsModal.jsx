import { useState, useEffect } from 'react';
import { X, MapPin, Calendar, Clock, IndianRupee, Leaf, Star, Sparkles, CheckCircle2, Image as ImageIcon, Ticket } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { getDestinationImages, getDestinationDescription } from '../services/destinationImages';
import BookingModal from './BookingModal';

export default function TripDetailsModal({ isOpen, trip, onClose, onBookingSuccess }) {
  const { isDark } = useTheme();
  const [isBookingOpen, setIsBookingOpen] = useState(false);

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

  // Real landmark photos & description for ANY destination
  const images = getDestinationImages(trip.destination || trip.state || '');
  const description = getDestinationDescription(trip.destination || trip.state || '');

  return (
    <>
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
            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
              <div>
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

              {/* Book Button in Header */}
              <button
                onClick={() => setIsBookingOpen(true)}
                className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm font-bold shadow-xl shadow-emerald-500/25"
              >
                <Ticket className="w-4 h-4" />
                Book Trip Now
              </button>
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
                Destination Overview & Summary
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

            {/* Bottom Booking Action Banner */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-blue-500/20 border border-emerald-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-base font-bold text-white">Ready for your adventure?</h4>
                <p className="text-xs text-slate-300">Book eco-certified stays, train transport, and local tours instantly.</p>
              </div>
              <button
                onClick={() => setIsBookingOpen(true)}
                className="btn-primary px-6 py-3 flex items-center gap-2 text-sm font-bold shadow-lg shadow-emerald-500/25 whitespace-nowrap"
              >
                <Ticket className="w-4 h-4" />
                Book Trip Now
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        isOpen={isBookingOpen}
        trip={trip}
        onClose={() => setIsBookingOpen(false)}
        onBookingSuccess={onBookingSuccess}
      />
    </>
  );
}
