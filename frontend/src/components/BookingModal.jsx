import { useState, useEffect } from 'react';
import { X, CheckCircle2, Calendar, Users, IndianRupee, MapPin, Sparkles, ShieldCheck } from 'lucide-react';
import { useToast } from './ui/Toast';
import { useTheme } from '../context/ThemeContext';
import { apiPut } from '../services/api';
import { getDestinationImages } from '../services/destinationImages';

/**
 * BookingModal — Allows users to book their planned trip directly from the app.
 */
export default function BookingModal({ isOpen, trip, onClose, onBookingSuccess }) {
  const toast = useToast();
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const [passengers, setPassengers] = useState(2);
  const [travelDate, setTravelDate] = useState('2026-10-15');
  const [paymentMethod, setPaymentMethod] = useState('upi');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !trip) return null;

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update trip status to confirmed in DB if trip has an ID
      if (trip.id) {
        await apiPut(`/trips/${trip.id}`, { status: 'confirmed' });
      }

      toast.success(`🎉 Booking Confirmed for ${trip.destination}! Confirmation details sent.`);
      onBookingSuccess?.(trip.id);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Book Trip & Stays</h3>
              <p className="text-xs text-slate-400">Instant eco-friendly booking</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real Destination Banner Image */}
        <div className="h-32 w-full rounded-xl overflow-hidden mb-4 border border-white/10 bg-slate-950">
          <img
            src={getDestinationImages(trip.destination)[0]}
            alt={trip.destination}
            className="w-full h-full object-cover brightness-95"
          />
        </div>

        {/* Trip Overview Summary */}
        <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2 mb-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" /> Destination
            </span>
            <span className="text-sm font-bold text-white">{trip.destination}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5 text-blue-400" /> Estimated Cost
            </span>
            <span className="text-sm font-bold text-emerald-400">{trip.budget || `₹15,000`}</span>
          </div>
        </div>

        {/* Booking Form */}
        <form onSubmit={handleConfirmBooking} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              <Calendar className="w-3.5 h-3.5 inline mr-1 text-emerald-400" /> Departure Date
            </label>
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:border-emerald-500/50 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              <Users className="w-3.5 h-3.5 inline mr-1 text-emerald-400" /> Travelers
            </label>
            <select
              value={passengers}
              onChange={(e) => setPassengers(parseInt(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:border-emerald-500/50 outline-none"
            >
              {[1, 2, 3, 4, 5, 6].map(n => (
                <option key={n} value={n}>{n} Traveler{n > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Payment Method</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'upi', label: 'UPI / GPay' },
                { id: 'card', label: 'Credit/Debit Card' },
              ].map(method => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`p-2.5 rounded-xl border text-xs font-medium transition-all ${
                    paymentMethod === method.id
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>Eco Guarantee: 100% Carbon Offset Included</span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 flex items-center justify-center gap-2 text-sm font-semibold shadow-lg shadow-emerald-500/25"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Confirming Booking...
              </span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Confirm & Book Trip
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
