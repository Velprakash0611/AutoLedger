import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { createChallan, deleteChallan, fetchChallans, updateChallan } from '../api/client';
import { useApp } from '../context/AppContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { DotSpinner } from '../components/Loaders';

const nowLocalInput = () => {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

const emptyForm = {
  challan_number: '',
  violation_datetime: nowLocalInput(),
  location: '',
  issuing_authority: '',
  fine_amount: '',
  payment_status: 'Pending',
  payment_date: '',
};

const statusStyle = (status) => {
  if (status === 'Paid') return { bg: 'rgba(16, 185, 129, 0.16)', color: 'var(--accent-primary)' };
  if (status === 'Disputed') return { bg: 'rgba(245, 158, 11, 0.18)', color: 'var(--accent-amber)' };
  return { bg: 'rgba(244, 63, 94, 0.16)', color: 'var(--accent-rose)' };
};

export default function ChallanTab() {
  const { vehicle, onDataChanged } = useOutletContext();
  const { config, formatMoney } = useApp();
  const [challans, setChallans] = useState([]);
  const [allChallans, setAllChallans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter !== 'All') params.payment_status = statusFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      const [filtered, total] = await Promise.all([
        fetchChallans(vehicle.id, params),
        fetchChallans(vehicle.id),
      ]);
      setChallans(filtered);
      setAllChallans(total);
    } finally {
      setLoading(false);
    }
  }, [vehicle.id, statusFilter, startDate, endDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalFine = allChallans.reduce((s, c) => s + Number(c.fine_amount || 0), 0);
  const totalPaid = allChallans
    .filter((c) => c.payment_status === 'Paid')
    .reduce((s, c) => s + Number(c.fine_amount || 0), 0);
  const totalOutstanding = allChallans
    .filter((c) => c.payment_status !== 'Paid')
    .reduce((s, c) => s + Number(c.fine_amount || 0), 0);

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...emptyForm, violation_datetime: nowLocalInput() });
    setError('');
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({
      challan_number: row.challan_number || '',
      violation_datetime: row.violation_datetime ? String(row.violation_datetime).slice(0, 16) : nowLocalInput(),
      location: row.location || '',
      issuing_authority: row.issuing_authority || '',
      fine_amount: String(row.fine_amount),
      payment_status: row.payment_status,
      payment_date: row.payment_date || '',
    });
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const fine = Number(form.fine_amount);
    if (Number.isNaN(fine) || fine < 0) {
      setError('Enter a valid fine amount.');
      return;
    }

    const payload = {
      challan_number: form.challan_number.trim() || null,
      violation_datetime: form.violation_datetime,
      location: form.location.trim() || null,
      issuing_authority: form.issuing_authority.trim() || null,
      fine_amount: fine,
      payment_status: form.payment_status,
      payment_date: form.payment_date || null,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateChallan(editingId, payload);
      } else {
        await createChallan(vehicle.id, payload);
      }
      resetForm();
      await loadData();
      onDataChanged();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to save traffic challan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteChallan(deleteTarget.id);
    setDeleteTarget(null);
    await loadData();
    onDataChanged();
  };

  const formatDateTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="app-card rounded-3xl p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total Challans</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">{allChallans.length}</div>
        </div>
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(229, 192, 123, 0.32)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Total Fine Amount</div>
          <div className="text-xl font-extrabold tabular-nums mt-1">{formatMoney(totalFine)}</div>
        </div>
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(20, 216, 144, 0.30)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Paid Amount</div>
          <div className="text-xl font-extrabold tabular-nums mt-1" style={{ color: 'var(--neon-emerald)' }}>{formatMoney(totalPaid)}</div>
        </div>
        <div className="app-card rounded-3xl p-4" style={{ borderColor: 'rgba(232, 107, 114, 0.34)' }}>
          <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Outstanding Amount</div>
          <div className="text-xl font-extrabold tabular-nums mt-1" style={{ color: 'var(--neon-rose)' }}>{formatMoney(totalOutstanding)}</div>
        </div>
      </div>

      {/* Add / Edit Challan Form */}
      <form onSubmit={handleSubmit} className="app-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(244,63,94,0.16)', color: 'var(--accent-rose)' }}
            >
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold">{editingId ? 'Edit Traffic Challan' : 'Add Traffic Challan'}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Track traffic fines and update payment status directly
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Challan Number
            </label>
            <input
              type="text"
              placeholder="e.g., TN100234"
              value={form.challan_number}
              onChange={(e) => setForm((p) => ({ ...p, challan_number: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Violation Date & Time *
            </label>
            <input
              type="datetime-local"
              required
              value={form.violation_datetime}
              onChange={(e) => setForm((p) => ({ ...p, violation_datetime: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Location
            </label>
            <input
              type="text"
              placeholder="e.g., Porur Junction"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Issuing Authority
            </label>
            <input
              type="text"
              placeholder="e.g., Greater Chennai Police"
              value={form.issuing_authority}
              onChange={(e) => setForm((p) => ({ ...p, issuing_authority: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Fine Amount ({config.locale.currency_symbol}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="e.g., 500"
              value={form.fine_amount}
              onChange={(e) => setForm((p) => ({ ...p, fine_amount: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Payment Status *
            </label>
            <select
              value={form.payment_status}
              onChange={(e) => setForm((p) => ({ ...p, payment_status: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            >
              {config.options.challan_statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Payment Date
            </label>
            <input
              type="date"
              value={form.payment_date}
              onChange={(e) => setForm((p) => ({ ...p, payment_date: e.target.value }))}
              className="app-input w-full px-3 py-2 rounded-xl text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={saving}
              className="neon-btn w-full inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-bold disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : editingId ? 'Update Challan' : 'Save Challan'}
            </button>
          </div>
        </div>
      </form>

      {/* Filters */}
      <div className="app-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', ...config.options.challan_statuses].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold transition"
                style={
                  active
                    ? { background: 'var(--accent-primary)', color: '#ffffff' }
                    : { background: 'var(--surface-input)', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }
                }
              >
                {st}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="app-input px-2.5 py-1.5 rounded-lg text-xs"
            aria-label="Start date"
          />
          <span style={{ color: 'var(--text-muted)' }}>to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="app-input px-2.5 py-1.5 rounded-lg text-xs"
            aria-label="End date"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="px-2 py-1 rounded-lg border text-xs"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Challan History Table (No Paid / Balance columns) */}
      <div className="app-card rounded-3xl overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <h3 className="text-sm font-bold">Challan History</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {challans.length} {challans.length === 1 ? 'challan' : 'challans'}
          </span>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center">
            <DotSpinner label="Loading challans..." />
          </div>
        ) : challans.length === 0 ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            No traffic challans found for this filter.
          </div>
        ) : (
          <>
            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {challans.map((row) => {
                const st = statusStyle(row.payment_status);
                return (
                  <div key={row.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">
                          {row.challan_number || 'Traffic Challan'}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatDateTime(row.violation_datetime)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold tabular-nums">
                          {formatMoney(row.fine_amount)}
                        </div>
                        <span
                          className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{ background: st.bg, color: st.color }}
                        >
                          {row.payment_status}
                        </span>
                      </div>
                    </div>
                    <div className="text-xs space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
                      {row.location && <div>Location: {row.location}</div>}
                      {row.issuing_authority && <div style={{ color: 'var(--text-muted)' }}>{row.issuing_authority}</div>}
                      {row.payment_date && <div style={{ color: 'var(--text-muted)' }}>Paid on: {row.payment_date}</div>}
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
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead style={{ background: 'var(--table-header)', color: 'var(--text-muted)' }}>
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date & Time</th>
                    <th className="px-4 py-3 font-semibold">Challan No.</th>
                    <th className="px-4 py-3 font-semibold">Location</th>
                    <th className="px-4 py-3 font-semibold">Authority</th>
                    <th className="px-4 py-3 font-semibold">Fine Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Payment Date</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {challans.map((row) => {
                    const st = statusStyle(row.payment_status);
                    return (
                      <tr key={row.id} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                        <td className="px-4 py-3 whitespace-nowrap font-medium">
                          {formatDateTime(row.violation_datetime)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">{row.challan_number || '—'}</td>
                        <td className="px-4 py-3 max-w-[180px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {row.location || '—'}
                        </td>
                        <td className="px-4 py-3 max-w-[160px] truncate" style={{ color: 'var(--text-muted)' }}>
                          {row.issuing_authority || '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums font-bold">
                          {formatMoney(row.fine_amount)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{ background: st.bg, color: st.color }}
                          >
                            {row.payment_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                          {row.payment_date || '—'}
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Traffic Challan"
        message={`Delete challan ${deleteTarget?.challan_number || 'record'}?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
