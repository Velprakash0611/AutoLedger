import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CarFront, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const emptyForm = {
  name: '',
  owner_name: '',
  vehicle_type: 'Car',
  year: new Date().getFullYear(),
  date_of_purchase: '',
  registration_number: '',
  fuel_type: 'Petrol',
  initial_odometer: '0',
};

export default function AddVehicleModal({ open, initialData = null, onClose, onSave }) {
  const { config } = useApp();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        name: initialData.name || '',
        owner_name: initialData.owner_name || '',
        vehicle_type: initialData.vehicle_type || 'Car',
        year: initialData.year ?? '',
        date_of_purchase: initialData.date_of_purchase || '',
        registration_number: initialData.registration_number || '',
        fuel_type: initialData.fuel_type || 'Petrol',
        initial_odometer: String(initialData.initial_odometer ?? '0'),
      });
    } else {
      setForm(emptyForm);
    }
    setError('');
  }, [open, initialData]);

  if (!open) return null;

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Vehicle name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        name: form.name.trim(),
        owner_name: form.owner_name.trim() || null,
        vehicle_type: form.vehicle_type,
        year: form.year ? Number(form.year) : null,
        date_of_purchase: form.date_of_purchase || null,
        registration_number: form.registration_number.trim() || null,
        fuel_type: form.fuel_type,
        initial_odometer: Number(form.initial_odometer || 0),
      });
      onClose();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to save vehicle. Please check your inputs.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="app-card-strong anim-enter w-full max-w-lg rounded-2xl p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}
            >
              <CarFront className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">{initialData ? 'Edit Vehicle' : 'Add New Vehicle'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Enter details to store in vehicle_info
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:opacity-80"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {error && (
            <div
              className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
              style={{ background: 'rgba(244, 63, 94, 0.14)', color: 'var(--accent-rose)' }}
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Vehicle Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Honda Activa 6G"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Owner Name
              </label>
              <input
                type="text"
                placeholder="e.g., Karthik"
                value={form.owner_name}
                onChange={(e) => handleChange('owner_name', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Registration Number
              </label>
              <input
                type="text"
                placeholder="e.g., TN 09 AB 1234"
                value={form.registration_number}
                onChange={(e) => handleChange('registration_number', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Vehicle Type *
              </label>
              <select
                value={form.vehicle_type}
                onChange={(e) => handleChange('vehicle_type', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              >
                {config.options.vehicle_types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Fuel Type *
              </label>
              <select
                value={form.fuel_type}
                onChange={(e) => handleChange('fuel_type', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              >
                {config.options.fuel_types.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Year
              </label>
              <input
                type="number"
                min="1950"
                max="2100"
                placeholder="2026"
                value={form.year}
                onChange={(e) => handleChange('year', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Date of Purchase
              </label>
              <input
                type="date"
                value={form.date_of_purchase}
                onChange={(e) => handleChange('date_of_purchase', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Initial Odometer ({config.locale.distance_unit})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.initial_odometer}
                onChange={(e) => handleChange('initial_odometer', e.target.value)}
                className="app-input w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold border transition hover:opacity-85"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-xs font-semibold transition hover:opacity-90 disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-blue))',
                color: '#ffffff',
              }}
            >
              {saving ? 'Saving...' : initialData ? 'Update Vehicle' : 'Save Vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
