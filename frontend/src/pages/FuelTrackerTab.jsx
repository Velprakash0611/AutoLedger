import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AlertTriangle, Download, Fuel, Pencil, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import {
  createFuelEntry,
  deleteFuelEntry,
  exportFuelCsvUrl,
  fetchFuelEntries,
  updateFuelEntry,
} from '../api/client';
import { useApp } from '../context/AppContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { DotSpinner } from '../components/Loaders';

const todayStr = () => new Date().toISOString().slice(0, 10);

const makeEmptyForm = (defaultCategory = 'Normal') => ({
  refill_date: todayStr(),
  odometer_reading: '',
  liters: '',
  total_cost: '',
  price_per_liter: '',
  fuel_category: defaultCategory,
  station_name: '',
  density: '',
});

export default function FuelTrackerTab() {
  const { vehicle, onDataChanged } = useOutletContext();
  const { config, formatMoney } = useApp();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => makeEmptyForm(config.options.fuel_categories[0] || 'Normal'));
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchFuelEntries(vehicle.id, 'desc');
      setEntries(data);
    } finally {
      setLoading(false);
    }
  }, [vehicle.id]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const latestOdo = entries.length
    ? Math.max(...entries.map((e) => Number(e.odometer_reading || 0)))
    : Number(vehicle.initial_odometer || 0);

  const totalSpent = entries.reduce((s, e) => s + Number(e.total_cost || 0), 0);
  const totalLiters = entries.reduce((s, e) => s + Number(e.liters || 0), 0);
  const avgPrice = totalLiters > 0 ? totalSpent / totalLiters : 0;
  const validMileages = entries.filter((e) => e.mileage_kmpl != null).map((e) => Number(e.mileage_kmpl));
  const avgMileage = validMileages.length
    ? validMileages.reduce((s, v) => s + v, 0) / validMileages.length
    : null;
  const lastRefillCost = entries.length ? Number(entries[0].total_cost || 0) : 0;

  // Odometer decrease warning relative to the previous chronological entry
  const odometerWarning = useMemo(() => {
    if (form.odometer_reading === '' || !form.refill_date) return '';
    const entered = Number(form.odometer_reading);
    if (Number.isNaN(entered)) return '';
    const prevCandidates = entries
      .filter((e) => e.id !== editingId && e.refill_date <= form.refill_date)
      .sort((a, b) => {
        if (a.refill_date !== b.refill_date) return b.refill_date.localeCompare(a.refill_date);
        return Number(b.odometer_reading) - Number(a.odometer_reading);
      });
    const prev = prevCandidates[0];
    if (prev && entered < Number(prev.odometer_reading)) {
      return `Entered odometer (${entered} ${config.locale.distance_unit}) is lower than the previous entry on ${prev.refill_date} (${Number(prev.odometer_reading).toLocaleString('en-IN')} ${config.locale.distance_unit}). Mileage will be left blank until corrected.`;
    }
    return '';
  }, [entries, editingId, form.odometer_reading, form.refill_date, config.locale.distance_unit]);

  const handleCsvExport = () => {
    const url = exportFuelCsvUrl(vehicle.id);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${vehicle.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}_fuel_expenses.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const liters = parseFloat(next.liters);
      if (field === 'total_cost' && !Number.isNaN(liters) && liters > 0) {
        const total = parseFloat(value);
        next.price_per_liter = !Number.isNaN(total) ? (total / liters).toFixed(2) : '';
      } else if (field === 'price_per_liter' && !Number.isNaN(liters) && liters > 0) {
        const ppl = parseFloat(value);
        next.total_cost = !Number.isNaN(ppl) ? (ppl * liters).toFixed(2) : '';
      } else if (field === 'liters' && !Number.isNaN(liters) && liters > 0) {
        const total = parseFloat(next.total_cost);
        const ppl = parseFloat(next.price_per_liter);
        if (!Number.isNaN(total)) {
          next.price_per_liter = (total / liters).toFixed(2);
        } else if (!Number.isNaN(ppl)) {
          next.total_cost = (ppl * liters).toFixed(2);
        }
      }
      return next;
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(makeEmptyForm(config.options.fuel_categories[0] || 'Normal'));
    setError('');
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({
      refill_date: row.refill_date,
      odometer_reading: String(row.odometer_reading),
      liters: String(row.liters),
      total_cost: String(row.total_cost),
      price_per_liter: String(row.price_per_liter),
      fuel_category: row.fuel_category || 'Normal',
      station_name: row.station_name || '',
      density: row.density != null ? String(row.density) : '',
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const odo = Number(form.odometer_reading);
    const liters = Number(form.liters);
    if (Number.isNaN(odo) || odo < 0) {
      setError('Enter a valid odometer reading.');
      return;
    }
    if (Number.isNaN(liters) || liters <= 0) {
      setError('Liters must be greater than 0.');
      return;
    }

    const payload = {
      refill_date: form.refill_date,
      odometer_reading: odo,
      liters,
      total_cost: form.total_cost === '' ? 0 : Number(form.total_cost),
      price_per_liter: form.price_per_liter === '' ? null : Number(form.price_per_liter),
      fuel_category: form.fuel_category || 'Normal',
      station_name: form.station_name.trim() || null,
      density: form.density === '' ? null : Number(form.density),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateFuelEntry(editingId, payload);
      } else {
        await createFuelEntry(vehicle.id, payload);
      }
      resetForm();
      await loadEntries();
      onDataChanged();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to save fuel entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteFuelEntry(deleteTarget.id);
    setDeleteTarget(null);
    await loadEntries();
    onDataChanged();
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(20, 216, 144, 0.28)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total Fuel Spent</div>
          <div className="text-xl font-extrabold tabular-nums mt-1 neon-text">{formatMoney(totalSpent)}</div>
        </div>
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(217, 138, 78, 0.28)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Average Mileage</div>
          <div className="text-xl font-extrabold tabular-nums mt-1 flex items-center gap-1.5" style={{ color: 'var(--neon-emerald)' }}>
            <TrendingUp className="w-4 h-4" />
            {avgMileage != null ? `${avgMileage.toFixed(2)} ${config.locale.mileage_unit}` : '—'}
          </div>
        </div>
        <div className="app-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total Liters</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">
            {totalLiters.toFixed(2)} {config.locale.volume_unit}
          </div>
        </div>
        <div className="app-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Avg Price / {config.locale.volume_unit}</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">{formatMoney(avgPrice)}</div>
        </div>
        <div className="app-card rounded-3xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Last Refill Cost</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">{formatMoney(lastRefillCost)}</div>
        </div>
      </div>

      {/* Quick Add / Edit Fuel Form */}
      <form onSubmit={handleSubmit} className="app-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}
            >
              <Fuel className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{editingId ? 'Edit Fuel Entry' : 'Add Latest Fuel Refill'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Mileage is automatically computed row-to-row. Last odometer: {latestOdo.toLocaleString('en-IN')} {config.locale.distance_unit}
              </p>
            </div>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div
            className="mb-3 px-3.5 py-2.5 rounded-xl text-xs font-medium"
            style={{ background: 'rgba(244,63,94,0.14)', color: 'var(--accent-rose)' }}
          >
            {error}
          </div>
        )}

        {odometerWarning && (
          <div
            className="mb-3 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-start gap-2"
            style={{ background: 'rgba(229,192,123,0.14)', border: '1px solid rgba(229,192,123,0.38)', color: 'var(--neon-amber)' }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{odometerWarning}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Refill Date *
            </label>
            <input
              type="date"
              required
              value={form.refill_date}
              onChange={(e) => handleFieldChange('refill_date', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Odometer ({config.locale.distance_unit}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder={`Last: ${latestOdo}`}
              value={form.odometer_reading}
              onChange={(e) => handleFieldChange('odometer_reading', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Liters ({config.locale.volume_unit}) *
            </label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              required
              placeholder="e.g., 1.86"
              value={form.liters}
              onChange={(e) => handleFieldChange('liters', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Amount ({config.locale.currency_symbol})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g., 200.00"
              value={form.total_cost}
              onChange={(e) => handleFieldChange('total_cost', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Price / {config.locale.volume_unit} ({config.locale.currency_symbol})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="Auto-calculated"
              value={form.price_per_liter}
              onChange={(e) => handleFieldChange('price_per_liter', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Category
            </label>
            <select
              value={form.fuel_category}
              onChange={(e) => handleFieldChange('fuel_category', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            >
              {config.options.fuel_categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Petrol Bunk
            </label>
            <input
              type="text"
              placeholder="e.g., Indian Oil - Porur"
              value={form.station_name}
              onChange={(e) => handleFieldChange('station_name', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Density (optional, {config.locale.density_unit})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="e.g., 742.5"
              value={form.density}
              onChange={(e) => handleFieldChange('density', e.target.value)}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button
            type="submit"
            disabled={saving}
            className="neon-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Update Refill' : 'Save Refill'}
          </button>
        </div>
      </form>

      {/* Fuel History Table */}
      <div className="app-card rounded-3xl overflow-hidden">
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h3 className="text-sm font-bold">Fuel History</h3>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {entries.length} {entries.length === 1 ? 'record' : 'records'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={entries.length === 0}
              onClick={handleCsvExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition hover:opacity-85 disabled:opacity-45 disabled:cursor-not-allowed"
              style={{
                borderColor: 'var(--border-strong)',
                background: 'var(--badge-bg)',
                color: 'var(--neon-emerald)',
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center">
            <DotSpinner label="Loading fuel history..." />
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No fuel entries yet. Use the form above to record your first refill.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {entries.map((row) => (
                <div key={row.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{row.refill_date}</div>
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {row.station_name || row.fuel_category}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold tabular-nums">{formatMoney(row.total_cost)}</div>
                      <div
                        className="text-xs font-bold tabular-nums"
                        style={{ color: row.mileage_kmpl != null ? 'var(--accent-primary)' : 'var(--text-muted)' }}
                      >
                        {row.mileage_kmpl != null
                          ? `${Number(row.mileage_kmpl).toFixed(2)} ${config.locale.mileage_unit}`
                          : 'Mileage: —'}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    <span className="tabular-nums">{Number(row.odometer_reading).toLocaleString('en-IN')} {config.locale.distance_unit}</span>
                    <span className="tabular-nums">{Number(row.liters).toFixed(2)} {config.locale.volume_unit}</span>
                    <span className="tabular-nums">{formatMoney(row.price_per_liter)}/{config.locale.volume_unit}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                      style={{ background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}
                    >
                      {row.fuel_category}
                    </span>
                    {row.density != null && <span className="tabular-nums">Density: {row.density}</span>}
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startEdit(row)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(row)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium"
                      style={{ borderColor: 'rgba(244,63,94,0.35)', color: 'var(--accent-rose)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead style={{ background: 'var(--table-header)', color: 'var(--text-muted)' }}>
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Odometer</th>
                    <th className="px-4 py-3 font-semibold">Liters</th>
                    <th className="px-4 py-3 font-semibold">Price/{config.locale.volume_unit}</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Petrol Bunk</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Density</th>
                    <th className="px-4 py-3 font-semibold">Mileage</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((row) => (
                    <tr
                      key={row.id}
                      className="border-t transition"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="px-4 py-3 whitespace-nowrap font-medium">{row.refill_date}</td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {Number(row.odometer_reading).toLocaleString('en-IN')} {config.locale.distance_unit}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {Number(row.liters).toFixed(2)} {config.locale.volume_unit}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {formatMoney(row.price_per_liter)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums font-semibold">
                        {formatMoney(row.total_cost)}
                      </td>
                      <td className="px-4 py-3 max-w-[180px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {row.station_name || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{ background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}
                        >
                          {row.fuel_category}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {row.density != null ? row.density : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums font-bold" style={{ color: row.mileage_kmpl != null ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                        {row.mileage_kmpl != null
                          ? `${Number(row.mileage_kmpl).toFixed(2)} ${config.locale.mileage_unit}`
                          : '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            className="p-1.5 rounded-lg border hover:opacity-80"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="p-1.5 rounded-lg border hover:opacity-80"
                            style={{ borderColor: 'rgba(244,63,94,0.35)', color: 'var(--accent-rose)' }}
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Fuel Entry"
        message={`Delete the refill entry from ${deleteTarget?.refill_date}? Subsequent mileage values will be recalculated automatically.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
