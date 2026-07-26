import { useState, useEffect } from 'react';
import { X, Save, MapPin, Calendar, IndianRupee, Tag, FileText, Loader2 } from 'lucide-react';
import { apiPut } from '../services/api';
import { useToast } from './ui/Toast';

/**
 * EditTripModal — allows users to update an existing trip's details.
 * Calls PUT /api/trips/{trip_id} on submit.
 *
 * Props:
 *  - isOpen: boolean
 *  - trip: the trip object to edit
 *  - onClose: () => void
 *  - onTripUpdated: (updatedTrip) => void
 */
export default function EditTripModal({ isOpen, trip, onClose, onTripUpdated }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    destination: '',
    status: 'planning',
    duration: '',
    budget: '',
    notes: '',
    tags: '',
  });

  // Pre-fill form when trip changes
  useEffect(() => {
    if (trip) {
      setForm({
        destination: trip.destination || '',
        status: trip.status || 'planning',
        duration: trip.duration || '',
        budget: trip.budget || '',
        notes: trip.notes || '',
        tags: Array.isArray(trip.tags) ? trip.tags.join(', ') : trip.tags || '',
      });
    }
  }, [trip]);

  // Keyboard: Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    if (!form.destination.trim()) {
      toast.error('Destination is required');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        destination: form.destination.trim(),
        status: form.status,
        duration: form.duration.trim() || undefined,
        budget: form.budget.trim() || undefined,
        notes: form.notes.trim() || undefined,
        tags: form.tags
          ? form.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : undefined,
      };

      const updated = await apiPut(`/trips/${trip.id}`, payload);
      toast.success('Trip updated successfully!');
      onTripUpdated?.(updated);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to update trip');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !trip) return null;

  const statusOptions = [
    { value: 'planning', label: 'Planning', color: 'text-amber-400' },
    { value: 'confirmed', label: 'Confirmed', color: 'text-emerald-400' },
    { value: 'completed', label: 'Completed', color: 'text-blue-400' },
    { value: 'cancelled', label: 'Cancelled', color: 'text-red-400' },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-lg bg-slate-900/95 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Edit Trip</h2>
              <p className="text-xs text-slate-500">Update your travel details</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Destination */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <MapPin className="w-3 h-3 inline mr-1" />
              Destination
            </label>
            <input
              name="destination"
              value={form.destination}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all"
              placeholder="e.g., Manali, Himachal Pradesh"
            />
          </div>

          {/* Status + Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                <Calendar className="w-3 h-3 inline mr-1" />
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:border-emerald-500/50 outline-none transition-all"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                <Calendar className="w-3 h-3 inline mr-1" />
                Duration
              </label>
              <input
                name="duration"
                value={form.duration}
                onChange={handleChange}
                className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:border-emerald-500/50 outline-none transition-all"
                placeholder="e.g., 3 days"
              />
            </div>
          </div>

          {/* Budget */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <IndianRupee className="w-3 h-3 inline mr-1" />
              Budget
            </label>
            <input
              name="budget"
              value={form.budget}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:border-emerald-500/50 outline-none transition-all"
              placeholder="e.g., 15,000"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <Tag className="w-3 h-3 inline mr-1" />
              Tags (comma-separated)
            </label>
            <input
              name="tags"
              value={form.tags}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:border-emerald-500/50 outline-none transition-all"
              placeholder="e.g., Adventure, Mountains, Nature"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              <FileText className="w-3 h-3 inline mr-1" />
              Notes
            </label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm placeholder-slate-600 focus:border-emerald-500/50 outline-none transition-all resize-none"
              placeholder="Any additional notes about this trip..."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm font-medium hover:bg-white/5 transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
