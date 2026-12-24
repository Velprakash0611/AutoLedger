import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2, Wrench, X } from 'lucide-react';
import { createService, deleteService, fetchServices, updateService } from '../api/client';
import { useApp } from '../context/AppContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { DotSpinner } from '../components/Loaders';

const todayStr = () => new Date().toISOString().slice(0, 10);

const emptyItem = () => ({
  item_name: '',
  part_brand: '',
  quantity: '1',
  unit_cost: '',
  warranty_months: '',
});

const makeEmptyForm = (defaultCategory = 'General Service') => ({
  service_category: defaultCategory,
  service_date: todayStr(),
  odometer_reading: '',
  labor_cost: '0',
  total_cost: '',
  provider_name: '',
  summary: '',
  items: [],
});

export default function ServiceTrackerTab() {
  const { vehicle, onDataChanged } = useOutletContext();
  const { config, formatMoney } = useApp();
  const [services, setServices] = useState([]);
  const [filterCat, setFilterCat] = useState('All');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(() => makeEmptyForm(config.options.service_categories[0] || 'General Service'));
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchServices(vehicle.id, filterCat);
      setServices(data);
    } finally {
      setLoading(false);
    }
  }, [vehicle.id, filterCat]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const itemsSum = form.items.reduce(
    (sum, item) => sum + (Number(item.quantity || 0) * Number(item.unit_cost || 0)),
    0
  );
  const computedTotal = itemsSum + Number(form.labor_cost || 0);

  const updateItem = (idx, field, value) => {
    setForm((prev) => {
      const nextItems = prev.items.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
      return { ...prev, items: nextItems };
    });
  };

  const addItem = () => setForm((prev) => ({ ...prev, items: [...prev.items, emptyItem()] }));
  const removeItem = (idx) =>
    setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));

  const resetForm = () => {
    setEditingId(null);
    setForm(makeEmptyForm(config.options.service_categories[0] || 'General Service'));
    setError('');
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({
      service_category: row.service_category,
      service_date: row.service_date,
      odometer_reading: String(row.odometer_reading),
      labor_cost: String(row.labor_cost ?? 0),
      total_cost: String(row.total_cost),
      provider_name: row.provider_name || '',
      summary: row.summary,
      items: (row.items || []).map((item) => ({
        item_name: item.item_name,
        part_brand: item.part_brand || '',
        quantity: String(item.quantity),
        unit_cost: String(item.unit_cost),
        warranty_months: item.warranty_months != null ? String(item.warranty_months) : '',
      })),
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.summary.trim()) {
      setError('Service summary is required.');
      return;
    }

    const cleanedItems = form.items
      .filter((item) => item.item_name.trim())
      .map((item) => ({
        item_name: item.item_name.trim(),
        part_brand: item.part_brand.trim() || null,
        quantity: Number(item.quantity || 1),
        unit_cost: Number(item.unit_cost || 0),
        warranty_months: item.warranty_months === '' ? null : Number(item.warranty_months),
      }));

    const payload = {
      service_category: form.service_category,
      service_date: form.service_date,
      odometer_reading: Number(form.odometer_reading || 0),
      labor_cost: Number(form.labor_cost || 0),
      total_cost: form.total_cost === '' ? null : Number(form.total_cost),
      provider_name: form.provider_name.trim() || null,
      summary: form.summary.trim(),
      items: cleanedItems,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateService(editingId, payload);
      } else {
        await createService(vehicle.id, payload);
      }
      resetForm();
      await loadServices();
      onDataChanged();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to save service record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteService(deleteTarget.id);
    setDeleteTarget(null);
    await loadServices();
    onDataChanged();
  };

  const totalServiceSpend = services.reduce((s, r) => s + Number(r.total_cost || 0), 0);

  return (
    <div className="space-y-5">
      {/* Summary Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(217, 138, 78, 0.30)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Service Spend ({filterCat})
          </div>
          <div className="text-xl font-extrabold tabular-nums mt-1 neon-text">{formatMoney(totalServiceSpend)}</div>
        </div>
        <div className="app-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total Records</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">{services.length}</div>
        </div>
        <div className="app-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Last Service</div>
          <div className="text-xl font-extrabold mt-1">
            {services[0]?.service_date || '—'}
          </div>
        </div>
      </div>

      {/* Add / Edit Service Form */}
      <form onSubmit={handleSubmit} className="app-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(217,138,78,0.16)', color: 'var(--neon-blue)' }}
            >
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{editingId ? 'Edit Service Record' : 'Log Service / Tyre / Spare Parts'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Optionally add itemized spare parts stored in service_items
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
            className="px-3.5 py-2.5 rounded-xl text-xs font-medium"
            style={{ background: 'rgba(244,63,94,0.14)', color: 'var(--accent-rose)' }}
          >
            {error}
          </div>
        )}

        {/* Category selector pills */}
        <div className="flex flex-wrap gap-2">
          {config.options.service_categories.map((cat) => {
            const active = form.service_category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setForm((p) => ({ ...p, service_category: cat }))}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition"
                style={
                  active
                    ? {
                        background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-blue))',
                        color: '#ffffff',
                      }
                    : {
                        background: 'var(--surface-input)',
                        color: 'var(--text-secondary)',
                        border: '1px solid var(--border-subtle)',
                      }
                }
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Service Date *
            </label>
            <input
              type="date"
              required
              value={form.service_date}
              onChange={(e) => setForm((p) => ({ ...p, service_date: e.target.value }))}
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
              placeholder="e.g., 2500"
              value={form.odometer_reading}
              onChange={(e) => setForm((p) => ({ ...p, odometer_reading: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Garage / Provider
            </label>
            <input
              type="text"
              placeholder="e.g., Authorized Service Center"
              value={form.provider_name}
              onChange={(e) => setForm((p) => ({ ...p, provider_name: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Summary *
            </label>
            <input
              type="text"
              required
              placeholder="e.g., First periodic service"
              value={form.summary}
              onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Labor Cost ({config.locale.currency_symbol})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.labor_cost}
              onChange={(e) => setForm((p) => ({ ...p, labor_cost: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Total Cost ({config.locale.currency_symbol})
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder={`Auto: ${computedTotal.toFixed(2)}`}
              value={form.total_cost}
              onChange={(e) => setForm((p) => ({ ...p, total_cost: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
        </div>

        {/* Itemized Parts Builder */}
        <div className="rounded-xl p-3.5 space-y-2.5" style={{ background: 'var(--surface-input)', border: '1px solid var(--border-subtle)' }}>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold">Parts / Line Items (Optional)</div>
              <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Parts subtotal: {formatMoney(itemsSum)} | Auto total with labor: {formatMoney(computedTotal)}
              </div>
            </div>
            <button
              type="button"
              onClick={addItem}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
              style={{ background: 'var(--badge-bg)', color: 'var(--accent-primary)' }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add Part
            </button>
          </div>

          {form.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center pt-2 border-t first:border-t-0 first:pt-0" style={{ borderColor: 'var(--border-subtle)' }}>
              <input
                type="text"
                placeholder="Part / Item name"
                value={item.item_name}
                onChange={(e) => updateItem(idx, 'item_name', e.target.value)}
                className="app-input col-span-2 sm:col-span-4 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs"
              />
              <input
                type="text"
                placeholder="Brand"
                value={item.part_brand}
                onChange={(e) => updateItem(idx, 'part_brand', e.target.value)}
                className="app-input col-span-1 sm:col-span-2 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                className="app-input col-span-1 sm:col-span-2 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs tabular-nums"
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Unit cost"
                value={item.unit_cost}
                onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)}
                className="app-input col-span-1 sm:col-span-2 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs tabular-nums"
              />
              <input
                type="number"
                min="0"
                placeholder="Warr (mo)"
                value={item.warranty_months}
                onChange={(e) => updateItem(idx, 'warranty_months', e.target.value)}
                className="app-input col-span-1 sm:col-span-1 px-2 py-2 sm:py-1.5 rounded-lg text-xs tabular-nums"
              />
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="col-span-2 sm:col-span-1 p-2 sm:p-1.5 rounded-lg flex items-center justify-center gap-1 border sm:border-0 text-xs"
                style={{ color: 'var(--accent-rose)', borderColor: 'rgba(244,63,94,0.3)' }}
                title="Remove item"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="sm:hidden">Remove</span>
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="neon-btn inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold disabled:opacity-60 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Saving...' : editingId ? 'Update Service' : 'Save Service'}
          </button>
        </div>
      </form>

      {/* Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...config.options.service_categories].map((cat) => {
          const active = filterCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition"
              style={
                active
                  ? { background: 'var(--accent-primary)', color: '#ffffff' }
                  : { background: 'var(--surface-card)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }
              }
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* History Cards */}
      {loading ? (
        <div className="app-card rounded-3xl py-8 flex items-center justify-center">
          <DotSpinner label="Loading service records..." />
        </div>
      ) : services.length === 0 ? (
        <div className="app-card rounded-2xl p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          No service records found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {services.map((svc) => {
            const expanded = expandedId === svc.id;
            const hasItems = svc.items && svc.items.length > 0;
            return (
              <div key={svc.id} className="app-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                        style={{ background: 'rgba(217,138,78,0.16)', color: 'var(--neon-blue)' }}
                      >
                        {svc.service_category}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {svc.service_date} | {Number(svc.odometer_reading).toLocaleString('en-IN')} {config.locale.distance_unit}
                      </span>
                    </div>
                    <h3 className="text-base font-bold mt-1.5">{svc.summary}</h3>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {svc.provider_name || 'Provider not specified'} | Labor: {formatMoney(svc.labor_cost)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-lg font-extrabold tabular-nums">{formatMoney(svc.total_cost)}</div>
                      {hasItems && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : svc.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold"
                          style={{ color: 'var(--accent-primary)' }}
                        >
                          {svc.items.length} {svc.items.length === 1 ? 'part' : 'parts'}
                          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(svc)}
                        className="p-1.5 rounded-lg border hover:opacity-80"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(svc)}
                        className="p-1.5 rounded-lg border hover:opacity-80"
                        style={{ borderColor: 'rgba(244,63,94,0.35)', color: 'var(--accent-rose)' }}
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {expanded && hasItems && (
                  <div className="mt-4 pt-3 border-t overflow-x-auto" style={{ borderColor: 'var(--border-subtle)' }}>
                    <table className="w-full text-xs text-left">
                      <thead style={{ color: 'var(--text-muted)' }}>
                        <tr>
                          <th className="py-1.5 pr-3">Item</th>
                          <th className="py-1.5 pr-3">Brand</th>
                          <th className="py-1.5 pr-3">Qty</th>
                          <th className="py-1.5 pr-3">Unit Cost</th>
                          <th className="py-1.5 pr-3">Subtotal</th>
                          <th className="py-1.5">Warranty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {svc.items.map((item) => (
                          <tr key={item.id} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                            <td className="py-2 pr-3 font-medium">{item.item_name}</td>
                            <td className="py-2 pr-3" style={{ color: 'var(--text-muted)' }}>{item.part_brand || '—'}</td>
                            <td className="py-2 pr-3 tabular-nums">{Number(item.quantity)}</td>
                            <td className="py-2 pr-3 tabular-nums">{formatMoney(item.unit_cost)}</td>
                            <td className="py-2 pr-3 tabular-nums font-semibold">
                              {formatMoney(Number(item.quantity) * Number(item.unit_cost))}
                            </td>
                            <td className="py-2" style={{ color: 'var(--text-muted)' }}>
                              {item.warranty_months != null ? `${item.warranty_months} mo` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service Record"
        message={`Delete "${deleteTarget?.summary}" and its itemized parts?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
