import { useState } from 'react';
import { Modal, Input, Button } from './ui';
import { apiPost } from '../services/api';
import { useToast } from './ui/Toast';
import { Star, MapPin } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/* ─── Indian States List ─── */
const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman & Nicobar', 'Chandigarh', 'Delhi', 'Jammu & Kashmir',
  'Ladakh', 'Lakshadweep', 'Puducherry',
];

/* ─── Emoji Map by State ─── */
const STATE_EMOJI = {
  'Himachal Pradesh': '🏔️', 'Goa': '🏖️', 'Rajasthan': '🏰', 'Kerala': '🌴',
  'Uttar Pradesh': '🛕', 'Ladakh': '🏔️', 'Uttarakhand': '🏔️', 'Karnataka': '🏛️',
  'Tamil Nadu': '🛕', 'Maharashtra': '🌆', 'West Bengal': '🌉', 'Delhi': '🏛️',
  'Jammu & Kashmir': '🏔️', 'Sikkim': '🏔️', 'Meghalaya': '🌿', 'Assam': '🌿',
  'Punjab': '🌾', 'Gujarat': '🏛️', 'Madhya Pradesh': '🐅', 'Andaman & Nicobar': '🏝️',
};

/* ─── Star Rating Component ─── */
function StarRating({ rating, onChange }) {
  const { isDark } = useTheme();
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star === rating ? 0 : star)}
          className="p-0.5 transition-transform duration-200 hover:scale-125"
        >
          <Star
            className={`w-6 h-6 transition-colors duration-200 ${
              star <= rating
                ? 'text-amber-400 fill-amber-400'
                : isDark ? 'text-slate-600' : 'text-slate-300'
            }`}
          />
        </button>
      ))}
      <span className={`ml-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
        {rating > 0 ? `${rating}/5` : 'Not rated'}
      </span>
    </div>
  );
}

const ECO_STATES = new Set(['Kerala', 'Sikkim', 'Meghalaya', 'Himachal Pradesh', 'Uttarakhand', 'Ladakh', 'Assam', 'Arunachal Pradesh', 'Andaman & Nicobar']);

function estimateEcoScore(state, duration, budget) {
  let score = ECO_STATES.has(state) ? 88 : 78;
  const days = parseInt(String(duration || '').replace(/[^0-9]/g, '')) || 3;
  if (days >= 5) score += 3;
  const amt = parseInt(String(budget || '').replace(/[^0-9]/g, '')) || 15000;
  if (amt <= 20000) score += 4;
  return Math.min(98, score);
}

export default function NewTripModal({ isOpen, onClose, onTripCreated, prefill }) {
  const toast = useToast();
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    destination: prefill?.destination || '',
    date: prefill?.date || '',
    duration: prefill?.duration || '',
    budget: prefill?.budget || '',
    state: prefill?.state || '',
    rating: prefill?.rating || 0,
    tags: prefill?.tags || [],
  });

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const emoji = STATE_EMOJI[formData.state] || '🌍';
      const newTripData = {
        destination: formData.destination,
        date: formData.date,
        duration: formData.duration,
        budget: formData.budget.startsWith('₹') ? formData.budget : `₹${formData.budget}`,
        eco_score: estimateEcoScore(formData.state, formData.duration, formData.budget),
        status: 'planning',
        tags: formData.tags.length > 0 ? formData.tags : ['Exploration'],
        activities: ['Sightseeing'],
        image: emoji,
        state: formData.state,
        rating: formData.rating,
      };

      const createdTrip = await apiPost('/trips', newTripData);
      toast.success('Trip created successfully! 🎉');
      onTripCreated(createdTrip);
      setFormData({ destination: '', date: '', duration: '', budget: '', state: '', rating: 0, tags: [] });
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to create trip');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Plan a New India Trip" size="md">
      <form onSubmit={handleSubmit} className="space-y-4 mt-2">
        {/* State Dropdown */}
        <div>
          <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            <MapPin className="w-4 h-4 inline mr-1" />
            State / Region
          </label>
          <select
            id="state"
            value={formData.state}
            onChange={handleChange}
            required
            className={`w-full px-4 py-2.5 rounded-xl border text-sm transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${
              isDark
                ? 'bg-slate-800/50 border-white/10 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <option value="">Select Indian State</option>
            {INDIAN_STATES.map((s) => (
              <option key={s} value={s}>{STATE_EMOJI[s] || '📍'} {s}</option>
            ))}
          </select>
        </div>

        <Input
          id="destination"
          label="Destination"
          placeholder="e.g., Manali, Shimla"
          value={formData.destination}
          onChange={handleChange}
          required
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            id="date"
            label="Date"
            placeholder="e.g., Oct 2026"
            value={formData.date}
            onChange={handleChange}
            required
          />
          <Input
            id="duration"
            label="Duration"
            placeholder="e.g., 5 days"
            value={formData.duration}
            onChange={handleChange}
            required
          />
        </div>
        <Input
          id="budget"
          label="Budget (₹)"
          placeholder="e.g., ₹15,000"
          value={formData.budget}
          onChange={handleChange}
          required
        />

        {/* Star Rating */}
        <div>
          <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            Rating (optional)
          </label>
          <StarRating rating={formData.rating} onChange={(r) => setFormData(prev => ({ ...prev, rating: r }))} />
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
          <Button variant="secondary" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={loading}>
            Create Trip
          </Button>
        </div>
      </form>
    </Modal>
  );
}
