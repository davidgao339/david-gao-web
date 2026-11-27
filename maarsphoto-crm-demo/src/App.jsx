import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Kanban,
  List,
  MessageSquare,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { localStore } from './localStore.js';
import { formatMoney, renderTemplate } from './shared.js';

const USE_LOCAL = import.meta.env.MODE === 'pages';

const PHOTOSHOOT_TYPES = [
  'Maternity',
  'Newborn',
  'Baby 2-12 months',
  'Cake Smash',
  'Family',
  'Personal',
  'Events',
  'Corporate',
  'Other',
];

const STATUSES = [
  { key: 'lead', label: 'Lead', badge: 'bg-[#F2ECE4] text-[#6E655E] border-[#E4DACD]' },
  { key: 'deposit_paid', label: 'Deposit Paid', badge: 'bg-[#E7EFE8] text-[#3B5E44] border-[#CFE0D1]' },
  { key: 'photo_taken', label: 'Photo Taken', badge: 'bg-[#E6ECF2] text-[#3D546B] border-[#CED9E4]' },
  { key: 'final_touch_completed', label: 'Final Touch Completed', badge: 'bg-[#F5EAE6] text-[#8A4E3B] border-[#E7D1C9]' },
  { key: 'done', label: 'Done', badge: 'bg-[#363636] text-[#F7F7F2] border-[#363636]' },
];

const PROJECT_STATUSES = STATUSES.filter((s) => s.key !== 'lead');

const statusMeta = (key) => STATUSES.find((s) => s.key === key) || STATUSES[0];

const centsToDollarsInput = (cents) => (cents != null ? String(cents / 100) : '');
const dollarsInputToCents = (val) => {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

export default function App() {
  const [surface, setSurface] = useState('contact'); // 'contact' | 'admin'
  const [health, setHealth] = useState({ sms_mode: 'local_sim', quo_missing: [] });

  useEffect(() => {
    if (USE_LOCAL) {
      setHealth(localStore.getHealth());
      return;
    }
    fetch('/api/health')
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F7F2] text-[#363636]">
      <header className="sticky top-0 z-30 border-b border-[#E6E2DA] bg-[#F7F7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Camera className="h-5 w-5 shrink-0 text-[#363636]" strokeWidth={1.5} />
            <span className="font-serif-editorial text-base tracking-[0.14em] text-[#000000] sm:text-xl sm:tracking-[0.18em]">
              MAARS PHOTO
            </span>
            <span className="hidden rounded-full border border-[#DDD7CC] bg-white px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-[#656565] sm:inline-block">
              CRM Demo
            </span>
          </div>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setSurface('contact')}
              className={`whitespace-nowrap px-3 py-2 text-[11px] uppercase tracking-[0.1em] transition sm:px-4 sm:text-xs sm:tracking-[0.14em] ${
                surface === 'contact'
                  ? 'bg-[#363636] text-white'
                  : 'border border-[#D8D2C7] bg-white text-[#363636] hover:border-[#363636]'
              }`}
            >
              Contact Form
            </button>
            <button
              onClick={() => setSurface('admin')}
              className={`whitespace-nowrap px-3 py-2 text-[11px] uppercase tracking-[0.1em] transition sm:px-4 sm:text-xs sm:tracking-[0.14em] ${
                surface === 'admin'
                  ? 'bg-[#363636] text-white'
                  : 'border border-[#D8D2C7] bg-white text-[#363636] hover:border-[#363636]'
              }`}
            >
              Admin Portal
            </button>
          </nav>
        </div>
      </header>

      {surface === 'contact' ? (
        <PublicContactPage onGoAdmin={() => setSurface('admin')} />
      ) : (
        <AdminPortal health={health} />
      )}
    </div>
  );
}

function PublicContactPage({ onGoAdmin }) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    photoshoot_type: '',
    session_notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedClient, setSubmittedClient] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (USE_LOCAL) {
        const data = localStore.createLead(form);
        setSubmittedClient(data.client);
        return;
      }
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit inquiry.');
      setSubmittedClient(data.client);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedClient) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <div className="border border-[#E6E2DA] bg-white p-6 text-center shadow-xs sm:p-10">
          <CheckCircle2 className="mx-auto mb-4 h-10 w-10 text-[#3B5E44]" strokeWidth={1.5} />
          <h1 className="font-serif-editorial text-3xl text-[#000000]">
            Thank you, {submittedClient.first_name}.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#656565]">
            Taya&apos;s studio has received your <strong>{submittedClient.photoshoot_type}</strong> inquiry.
            Your details are now saved in the CRM as a new lead.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onGoAdmin}
              className="bg-[#363636] px-6 py-3 text-xs uppercase tracking-[0.16em] text-white transition hover:bg-black"
            >
              View in Admin Portal →
            </button>
            <button
              onClick={() => {
                setSubmittedClient(null);
                setForm({
                  first_name: '',
                  last_name: '',
                  email: '',
                  phone_number: '',
                  photoshoot_type: '',
                  session_notes: '',
                });
              }}
              className="border border-[#D8D2C7] bg-white px-6 py-3 text-xs uppercase tracking-[0.16em] text-[#363636] hover:border-[#363636]"
            >
              Submit Another Inquiry
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center sm:mb-10">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#7D7D7D]">
          Toronto &amp; GTA Photography Studio
        </p>
        <h1 className="font-serif-editorial mt-3 text-3xl font-normal text-[#000000] sm:text-4xl">
          Let&apos;s plan your session
        </h1>
        <p className="mt-3 text-sm text-[#656565]">
          Share a few details below and we&apos;ll follow up with availability and session information.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 border border-[#E6E2DA] bg-white p-5 shadow-xs sm:p-10">
        {error && (
          <div className="border border-[#E7C6C2] bg-[#FDF4F3] px-4 py-3 text-xs text-[#8A3B32]">
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
              First Name *
            </label>
            <input
              required
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
              Last Name *
            </label>
            <input
              required
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
              Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              placeholder="(416) 555-0199"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
            Type of Photoshoot *
          </label>
          <select
            required
            value={form.photoshoot_type}
            onChange={(e) => setForm({ ...form, photoshoot_type: e.target.value })}
            className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
          >
            <option value="">Select option</option>
            {PHOTOSHOOT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-[0.12em] text-[#656565]">
            Tell us a little about your session:
          </label>
          <textarea
            rows={4}
            placeholder="e.g. I'm 28 weeks pregnant, my husband and 2-year-old will be joining us"
            value={form.session_notes}
            onChange={(e) => setForm({ ...form, session_notes: e.target.value })}
            className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
          />
        </div>

        <p className="text-[11px] text-[#7D7D7D]">
          By submitting, you agree to receive session updates from Maarsphoto via text message (reply STOP to opt out).
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#363636] py-3.5 text-xs uppercase tracking-[0.18em] text-white transition hover:bg-black disabled:opacity-60"
        >
          {submitting ? 'Submitting...' : 'Send Inquiry'}
        </button>
      </form>
    </main>
  );
}

function AdminPortal({ health }) {
  const [view, setView] = useState('clients'); // 'clients' | 'projects' | 'templates'
  const [projectLayout, setProjectLayout] = useState('kanban'); // 'kanban' | 'table'
  const [clients, setClients] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [smsLogs, setSmsLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [excludeDone, setExcludeDone] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [sortBy, setSortBy] = useState({ key: '', dir: 'asc' });
  const [selectedClient, setSelectedClient] = useState(null);
  const [showSmsOutbox, setShowSmsOutbox] = useState(false);
  const [pendingTransition, setPendingTransition] = useState(null); // { client, nextStatus, patchOverrides }
  const [toast, setToast] = useState(null);
  const [draggingId, setDraggingId] = useState(null);

  const toastTimerRef = useRef(null);

  const loadData = async (includeHidden = showHidden) => {
    if (USE_LOCAL) {
      setClients(localStore.getClients(includeHidden));
      setTemplates(localStore.getTemplates());
      setSmsLogs(localStore.getSmsLogs());
      return;
    }
    try {
      const [cRes, tRes, lRes] = await Promise.all([
        fetch(`/api/clients?include_hidden=${includeHidden ? '1' : '0'}`).then((r) => r.json()),
        fetch('/api/sms-templates').then((r) => r.json()),
        fetch('/api/sms-logs').then((r) => r.json()),
      ]);
      setClients(cRes.data || []);
      setTemplates(tRes.data || []);
      setSmsLogs(lRes.data || []);
    } catch {
      showToast('Error: Failed to load CRM data');
    }
  };

  useEffect(() => {
    loadData(showHidden);
  }, [showHidden]);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  };

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  };

  const filteredClients = useMemo(() => {
    const list = clients.filter((c) => {
      if (view === 'projects' && c.status === 'lead' && !(c.deposit_amount > 0)) return false;
      if (view === 'clients' && statusFilter && c.status !== statusFilter) return false;
      if (view === 'clients' && excludeDone && c.status === 'done') return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${c.first_name} ${c.last_name} ${c.email} ${c.phone_number} ${c.photoshoot_type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!sortBy.key) return list;

    const dir = sortBy.dir === 'asc' ? 1 : -1;
    const statusRank = (s) => STATUSES.findIndex((x) => x.key === s);
    return [...list].sort((a, b) => {
      if (sortBy.key === 'deposit_date' || sortBy.key === 'session_date') {
        const va = a[sortBy.key] || '';
        const vb = b[sortBy.key] || '';
        if (!va && !vb) return 0;
        if (!va) return 1;
        if (!vb) return -1;
        return va.localeCompare(vb) * dir;
      }
      if (sortBy.key === 'name') {
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`) * dir;
      }
      if (sortBy.key === 'status') {
        return (statusRank(a.status) - statusRank(b.status)) * dir;
      }
      return String(a[sortBy.key] || '').localeCompare(String(b[sortBy.key] || '')) * dir;
    });
  }, [clients, view, statusFilter, excludeDone, search, sortBy]);

  const initiateStatusChange = (client, nextStatus, patchOverrides = {}) => {
    if (client.status === nextStatus && Object.keys(patchOverrides).length === 0) return;

    if (nextStatus !== 'lead') {
      const effectiveDeposit = patchOverrides.deposit_amount ?? client.deposit_amount;
      if (!effectiveDeposit || effectiveDeposit <= 0) {
        // Open detail drawer so admin can enter deposit amount first
        setSelectedClient({ ...client, _pendingStatus: nextStatus });
        showToast('Enter a deposit amount (> $0) to move this client to a Project stage.');
        return;
      }
    }

    if (client.status !== nextStatus) {
      const tpl = templates.find((t) => t.status_trigger === nextStatus);
      const previewClient = { ...client, ...patchOverrides, status: nextStatus };
      const rendered = tpl ? renderTemplate(tpl.body, previewClient) : '';
      setPendingTransition({
        client: previewClient,
        nextStatus,
        patchOverrides,
        smsBody: rendered,
      });
    } else {
      commitPatch(client.id, { ...patchOverrides, status: nextStatus, send_sms: false });
    }
  };

  const commitPatch = async (clientId, payload) => {
    let data;
    if (USE_LOCAL) {
      try {
        data = localStore.patchClient(clientId, payload);
      } catch (err) {
        showToast(`Error: ${err.message}`);
        return false;
      }
    } else {
      const res = await fetch(`/api/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      data = await res.json();
      if (!res.ok) {
        showToast(`Error: ${data.error || 'Update failed'}`);
        return false;
      }
    }
    await loadData();
    if (selectedClient?.id === clientId) setSelectedClient(data.client);
    if (data.sms_triggered) {
      const modeLabel = data.sms_triggered.delivery_status === 'sent' ? 'Quo SMS sent' : 'Simulated SMS logged';
      showToast(`${modeLabel} to ${data.client.first_name} (${data.sms_triggered.delivery_status})`);
    } else {
      showToast(`Updated ${data.client.first_name} ${data.client.last_name}`);
    }
    return true;
  };

  useEffect(() => {
    const open = Boolean(selectedClient || showSmsOutbox || pendingTransition);
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedClient, showSmsOutbox, pendingTransition]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Subheader & Mode Banner */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E2DA] pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setView('clients')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
              view === 'clients' ? 'bg-[#363636] text-white' : 'border border-[#DDD7CC] bg-white text-[#363636]'
            }`}
          >
            Client View ({clients.length})
          </button>
          <button
            onClick={() => setView('projects')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
              view === 'projects' ? 'bg-[#363636] text-white' : 'border border-[#DDD7CC] bg-white text-[#363636]'
            }`}
          >
            Project View ({clients.filter((c) => c.status !== 'lead' || c.deposit_amount > 0).length})
          </button>
          <button
            onClick={() => setView('templates')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs uppercase tracking-[0.14em] transition ${
              view === 'templates' ? 'bg-[#363636] text-white' : 'border border-[#DDD7CC] bg-white text-[#363636]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Canned SMS
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span
            className={`rounded-full border px-3 py-1 text-[11px] font-medium ${
              health.sms_mode === 'quo'
                ? 'border-[#CFE0D1] bg-[#E7EFE8] text-[#3B5E44]'
                : 'border-[#E4DACD] bg-[#F2ECE4] text-[#6E655E]'
            }`}
            title={
              health.quo_missing?.length
                ? `Add ${health.quo_missing.join(', ')} and SMS_MODE=quo in .env for live Quo SMS`
                : 'Quo live mode active'
            }
          >
            SMS: {health.sms_mode === 'quo' ? 'Quo Live' : 'Local Simulator'}
          </span>

          {USE_LOCAL && (
            <button
              onClick={() => {
                localStore.reset();
                loadData();
                showToast('Demo data reset');
              }}
              className="border border-[#D8D2C7] bg-white px-3 py-2 text-xs uppercase tracking-[0.12em] text-[#656565] hover:border-[#363636] hover:text-[#363636]"
            >
              Reset Demo
            </button>
          )}

          <button
            onClick={() => setShowSmsOutbox(true)}
            className="flex items-center gap-2 border border-[#D8D2C7] bg-white px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#363636] hover:border-[#363636]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            SMS Outbox ({smsLogs.length})
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      {view !== 'templates' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7D7D7D]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, photoshoot..."
              className="w-full border border-[#DCD7CE] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-[#363636]"
            />
          </div>

          {view === 'clients' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setStatusFilter('')}
                className={`rounded-full border px-3 py-2 text-xs sm:py-1 ${
                  !statusFilter ? 'border-[#363636] bg-[#363636] text-white' : 'border-[#DDD7CC] bg-white text-[#656565]'
                }`}
              >
                All
              </button>
              {STATUSES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setStatusFilter(s.key)}
                  className={`rounded-full border px-3 py-2 text-xs sm:py-1 ${
                    statusFilter === s.key ? 'border-[#363636] bg-[#363636] text-white' : 'border-[#DDD7CC] bg-white text-[#656565]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
              <button
                onClick={() => setExcludeDone((v) => !v)}
                className={`rounded-full border px-3 py-2 text-xs sm:py-1 ${
                  excludeDone ? 'border-[#363636] bg-[#363636] text-white' : 'border-[#DDD7CC] bg-white text-[#656565]'
                }`}
              >
                {excludeDone ? 'Done Excluded' : 'Exclude Done'}
              </button>
              <button
                onClick={() => setShowHidden((v) => !v)}
                className={`flex items-center gap-1 rounded-full border px-3 py-2 text-xs sm:py-1 ${
                  showHidden ? 'border-[#363636] bg-[#363636] text-white' : 'border-[#DDD7CC] bg-white text-[#656565]'
                }`}
              >
                {showHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                {showHidden ? 'Showing Hidden' : 'Show Hidden'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 border border-[#DDD7CC] bg-white p-1">
              <button
                onClick={() => setProjectLayout('kanban')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs sm:py-1 ${
                  projectLayout === 'kanban' ? 'bg-[#363636] text-white' : 'text-[#656565]'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" /> Board
              </button>
              <button
                onClick={() => setProjectLayout('table')}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs sm:py-1 ${
                  projectLayout === 'table' ? 'bg-[#363636] text-white' : 'text-[#656565]'
                }`}
              >
                <List className="h-3.5 w-3.5" /> Table
              </button>
            </div>
          )}
        </div>
      )}

      {/* CLIENT VIEW (Mobile cards + Desktop table) */}
      {(view === 'clients' || (view === 'projects' && projectLayout === 'table')) && (
        <>
          <div className="space-y-3 sm:hidden">
            {filteredClients.map((c) => {
              const meta = statusMeta(c.status);
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedClient(c)}
                  className={`border border-[#E6E2DA] bg-white p-4 ${c.is_hidden ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-[#000000]">
                        {c.first_name} {c.last_name}
                        {c.is_hidden ? (
                          <span className="ml-2 rounded bg-[#EFECE6] px-1.5 py-0.5 text-[10px] uppercase text-[#7D7D7D]">
                            Hidden
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-xs text-[#656565]">{c.photoshoot_type}</div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      <select
                        value={c.status}
                        onChange={(e) => initiateStatusChange(c, e.target.value)}
                        className={`rounded-full border px-2.5 py-1.5 text-xs font-medium outline-none ${meta.badge}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.key} value={s.key} className="bg-white text-[#363636]">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-2.5 space-y-0.5 text-xs text-[#656565]">
                    <div className="truncate">{c.email}</div>
                    <div>{c.phone_number}</div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#EFECE6] pt-2.5 text-xs tabular-nums">
                    <div>
                      <span className="block text-[10px] uppercase text-[#999]">Deposit</span>
                      {formatMoney(c.deposit_amount)}
                      {c.deposit_date && <span className="block text-[11px] text-[#7D7D7D]">{c.deposit_date}</span>}
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#999]">Session</span>
                      {formatMoney(c.session_amount)}
                      {c.session_date && <span className="block text-[11px] text-[#7D7D7D]">{c.session_date}</span>}
                    </div>
                  </div>
                  {c.photos_link && (
                    <div className="mt-2.5 border-t border-[#EFECE6] pt-2" onClick={(e) => e.stopPropagation()}>
                      <a
                        href={c.photos_link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#363636] underline decoration-[#CFC8BC]"
                      >
                        Open Gallery <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
            {filteredClients.length === 0 && (
              <div className="border border-[#E6E2DA] bg-white px-4 py-10 text-center text-sm text-[#7D7D7D]">
                No matching records found.
              </div>
            )}
          </div>

          <div className="hidden overflow-x-auto border border-[#E6E2DA] bg-white sm:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E6E2DA] bg-[#FAF9F6] text-[11px] uppercase tracking-[0.12em] text-[#656565]">
              <tr>
                {[
                  { key: 'name', label: 'Client' },
                  { key: null, label: 'Contact' },
                  { key: 'photoshoot_type', label: 'Photoshoot' },
                  { key: 'deposit_date', label: 'Deposit' },
                  { key: 'session_date', label: 'Session' },
                  { key: null, label: 'Photos Link' },
                  { key: 'status', label: 'Status' },
                ].map((col) => (
                  <th key={col.label} className="px-4 py-3 font-medium">
                    {col.key ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 uppercase tracking-[0.12em] hover:text-[#000000]"
                      >
                        {col.label}
                        {sortBy.key === col.key ? (
                          sortBy.dir === 'asc' ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {filteredClients.map((c) => {
                const meta = statusMeta(c.status);
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedClient(c)}
                    className={`cursor-pointer transition hover:bg-[#FAF9F6] ${c.is_hidden ? 'opacity-55' : ''}`}
                  >
                    <td className="px-4 py-3.5 font-medium text-[#000000]">
                      {c.first_name} {c.last_name}
                      {c.is_hidden ? (
                        <span className="ml-2 rounded bg-[#EFECE6] px-1.5 py-0.5 text-[10px] uppercase text-[#7D7D7D]">
                          Hidden
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#656565]">
                      <div>{c.email}</div>
                      <div>{c.phone_number}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">{c.photoshoot_type}</td>
                    <td className="px-4 py-3.5 text-xs tabular-nums">
                      <div>{formatMoney(c.deposit_amount)}</div>
                      {c.deposit_date && <div className="text-[#7D7D7D]">{c.deposit_date}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums">
                      <div>{formatMoney(c.session_amount)}</div>
                      {c.session_date && <div className="text-[#7D7D7D]">{c.session_date}</div>}
                    </td>
                    <td className="px-4 py-3.5 text-xs" onClick={(e) => e.stopPropagation()}>
                      {c.photos_link ? (
                        <a
                          href={c.photos_link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#363636] underline decoration-[#CFC8BC] hover:decoration-[#363636]"
                        >
                          Gallery <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[#999]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={c.status}
                        onChange={(e) => initiateStatusChange(c, e.target.value)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium outline-none ${meta.badge}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.key} value={s.key} className="bg-white text-[#363636]">
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#7D7D7D]">
                    No matching records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* PROJECT VIEW (Kanban Board) */}
      {view === 'projects' && projectLayout === 'kanban' && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PROJECT_STATUSES.map((col) => {
            const colItems = filteredClients.filter((c) => c.status === col.key);
            return (
              <div
                key={col.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (!draggingId) return;
                  const dragged = clients.find((x) => x.id === draggingId);
                  setDraggingId(null);
                  if (dragged && dragged.status !== col.key) {
                    initiateStatusChange(dragged, col.key);
                  }
                }}
                className="flex min-h-[140px] flex-col border border-[#E6E2DA] bg-[#FAF9F6] p-3 md:min-h-[420px]"
              >
                <div className="mb-3 flex items-center justify-between border-b border-[#E6E2DA] pb-2">
                  <span className="text-xs font-medium uppercase tracking-[0.12em] text-[#363636]">
                    {col.label}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[#656565]">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {colItems.map((c) => (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => setDraggingId(c.id)}
                      onClick={() => setSelectedClient(c)}
                      className="cursor-pointer border border-[#E6E2DA] bg-white p-4 shadow-2xs transition hover:border-[#363636]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif-editorial text-base text-[#000000]">
                            {c.first_name} {c.last_name}
                          </h3>
                          <p className="text-xs text-[#7D7D7D]">{c.photoshoot_type}</p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#F0ECE4] pt-3 text-[11px] text-[#656565] tabular-nums">
                        <div>
                          <span className="block text-[#999]">Deposit</span>
                          {formatMoney(c.deposit_amount)}
                        </div>
                        <div>
                          <span className="block text-[#999]">Session</span>
                          {c.session_date || 'TBD'}
                        </div>
                      </div>

                      <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={c.status}
                          onChange={(e) => initiateStatusChange(c, e.target.value)}
                          className="w-full border border-[#E6E2DA] bg-[#FAF9F6] px-2 py-2.5 text-xs text-[#363636] outline-none sm:py-1"
                        >
                          {STATUSES.map((s) => (
                            <option key={s.key} value={s.key}>
                              Move to: {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                  {colItems.length === 0 && (
                    <p className="py-8 text-center text-xs text-[#999]">No projects in this stage</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CANNED SMS TEMPLATES EDITOR */}
      {view === 'templates' && (
        <CannedTemplatesEditor
          templates={templates}
          onSave={async (statusTrigger, payload) => {
            if (USE_LOCAL) {
              localStore.patchTemplate(statusTrigger, payload);
              await loadData();
              showToast(`Saved "${statusMeta(statusTrigger).label}" SMS template`);
              return;
            }
            const res = await fetch(`/api/sms-templates/${statusTrigger}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
            });
            if (res.ok) {
              await loadData();
              showToast(`Saved "${statusMeta(statusTrigger).label}" SMS template`);
            }
          }}
        />
      )}

      {/* CLIENT / PROJECT DETAIL DRAWER */}
      {selectedClient && (
        <ClientDetailDrawer
          key={selectedClient.id}
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onToggleHidden={async () => {
            const ok = await commitPatch(selectedClient.id, { is_hidden: !selectedClient.is_hidden, send_sms: false });
            if (ok) setSelectedClient(null);
          }}
          onSave={(patch) => {
            const targetStatus = patch.status;
            if (targetStatus !== selectedClient.status) {
              initiateStatusChange(selectedClient, targetStatus, patch);
            } else {
              commitPatch(selectedClient.id, { ...patch, send_sms: false });
            }
          }}
        />
      )}

      {/* STATUS-CHANGE SMS PREVIEW & CONFIRM MODAL */}
      {pendingTransition && (
        <div
          onClick={() => setPendingTransition(null)}
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/40 p-3 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-[#E6E2DA] bg-white p-5 shadow-xl sm:p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#7D7D7D]">
                  <Sparkles className="h-3.5 w-3.5" /> Status Automation
                </p>
                <h2 className="font-serif-editorial mt-1 text-2xl text-[#000000]">
                  Send SMS to {pendingTransition.client.first_name}?
                </h2>
              </div>
              <button onClick={() => setPendingTransition(null)} className="-mr-2 p-2.5 text-[#7D7D7D] hover:text-black">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs text-[#656565]">
              Moving to <strong>{statusMeta(pendingTransition.nextStatus).label}</strong> ({pendingTransition.client.phone_number}).
            </p>

            <textarea
              rows={4}
              value={pendingTransition.smsBody}
              onChange={(e) => setPendingTransition({ ...pendingTransition, smsBody: e.target.value })}
              className="mt-4 w-full border border-[#DCD7CE] bg-[#FAF9F6] p-3 text-sm text-[#363636] outline-none focus:border-[#363636] focus:bg-white"
            />

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                onClick={async () => {
                  const ok = await commitPatch(pendingTransition.client.id, {
                    ...pendingTransition.patchOverrides,
                    status: pendingTransition.nextStatus,
                    send_sms: false,
                  });
                  if (ok) setPendingTransition(null);
                }}
                className="border border-[#D8D2C7] bg-white px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#363636] hover:border-[#363636]"
              >
                Move Status Only
              </button>
              <button
                onClick={async () => {
                  const ok = await commitPatch(pendingTransition.client.id, {
                    ...pendingTransition.patchOverrides,
                    status: pendingTransition.nextStatus,
                    send_sms: true,
                    custom_sms_body: pendingTransition.smsBody,
                  });
                  if (ok) setPendingTransition(null);
                }}
                className="flex items-center gap-1.5 bg-[#363636] px-5 py-2 text-xs uppercase tracking-[0.12em] text-white hover:bg-black"
              >
                <Send className="h-3.5 w-3.5" />
                {health.sms_mode === 'quo' ? 'Move & Send Quo SMS' : 'Move & Simulate SMS'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SMS OUTBOX / PHONE PREVIEW DRAWER */}
      {showSmsOutbox && (
        <div onClick={() => setShowSmsOutbox(false)} className="fixed inset-0 z-40 flex justify-end bg-black/30">
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[100dvh] w-full max-w-md flex-col border-l border-[#E6E2DA] bg-[#F7F7F2]"
          >
            <div className="flex items-center justify-between border-b border-[#E6E2DA] bg-white px-4 py-3 sm:px-5 sm:py-4">
              <div>
                <h2 className="font-serif-editorial text-lg text-[#000000]">SMS Outbox</h2>
                <p className="text-[11px] text-[#7D7D7D]">Automated messages triggered by status changes</p>
              </div>
              <button onClick={() => setShowSmsOutbox(false)} className="-mr-2 p-2.5 text-[#7D7D7D] hover:text-black">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
              {smsLogs.map((log) => (
                <div key={log.id} className="border border-[#E6E2DA] bg-white p-4">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-[#7D7D7D]">
                    <span className="font-medium text-[#363636]">
                      {log.first_name} {log.last_name} · {log.to_phone}
                    </span>
                    <span className="rounded-full bg-[#F2ECE4] px-2 py-0.5 uppercase">
                      {log.delivery_status}
                    </span>
                  </div>
                  <div className="rounded-lg bg-[#363636] px-3.5 py-2.5 text-xs leading-relaxed text-[#F7F7F2]">
                    {log.message_body}
                  </div>
                  {log.error_message && (
                    <p className="mt-1.5 text-[11px] text-[#8A3B32]">Error: {log.error_message}</p>
                  )}
                  <div className="mt-2 flex justify-between text-[10px] uppercase tracking-wider text-[#999]">
                    <span>Stage: {statusMeta(log.to_status).label}</span>
                    <span>{log.created_at}</span>
                  </div>
                </div>
              ))}
              {smsLogs.length === 0 && (
                <p className="py-12 text-center text-xs text-[#7D7D7D]">
                  No SMS messages triggered yet. Move a client&apos;s status to test automation.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-50 border border-[#363636] bg-[#363636] px-4 py-3 text-xs text-white shadow-lg sm:right-5 sm:bottom-5 sm:left-auto sm:max-w-sm">
          {toast}
        </div>
      )}
    </div>
  );
}

function ClientDetailDrawer({ client, onClose, onSave, onToggleHidden }) {
  const [draft, setDraft] = useState({
    first_name: client.first_name || '',
    last_name: client.last_name || '',
    email: client.email || '',
    phone_number: client.phone_number || '',
    photoshoot_type: client.photoshoot_type || 'Maternity',
    session_notes: client.session_notes || '',
    status: client._pendingStatus || client.status || 'lead',
    deposit_date: client.deposit_date || '',
    deposit_amount_dollars: centsToDollarsInput(client.deposit_amount),
    session_date: client.session_date || '',
    session_amount_dollars: centsToDollarsInput(client.session_amount),
    photos_link: client.photos_link || '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      first_name: draft.first_name,
      last_name: draft.last_name,
      email: draft.email,
      phone_number: draft.phone_number,
      photoshoot_type: draft.photoshoot_type,
      session_notes: draft.session_notes,
      status: draft.status,
      deposit_date: draft.deposit_date || null,
      deposit_amount: dollarsInputToCents(draft.deposit_amount_dollars),
      session_date: draft.session_date || null,
      session_amount: dollarsInputToCents(draft.session_amount_dollars),
      photos_link: draft.photos_link || null,
    });
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-40 flex justify-end bg-black/30">
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="flex h-[100dvh] w-full max-w-lg flex-col border-l border-[#E6E2DA] bg-white"
      >
        <div className="flex items-center justify-between border-b border-[#E6E2DA] px-4 py-3 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-serif-editorial text-xl text-[#000000]">
              {client.first_name} {client.last_name}
            </h2>
            <p className="text-xs text-[#7D7D7D]">{client.photoshoot_type}</p>
          </div>
          <button type="button" onClick={onClose} className="-mr-2 p-2.5 text-[#7D7D7D] hover:text-black">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">
              Pipeline Status
            </label>
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#363636]"
            >
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">First Name</label>
              <input
                value={draft.first_name}
                onChange={(e) => setDraft({ ...draft, first_name: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Last Name</label>
              <input
                value={draft.last_name}
                onChange={(e) => setDraft({ ...draft, last_name: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Email</label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Phone</label>
              <input
                value={draft.phone_number}
                onChange={(e) => setDraft({ ...draft, phone_number: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Photoshoot Type</label>
            <select
              value={draft.photoshoot_type}
              onChange={(e) => setDraft({ ...draft, photoshoot_type: e.target.value })}
              className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
            >
              {PHOTOSHOOT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[#EFECE6] pt-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Deposit Date</label>
              <input
                type="date"
                value={draft.deposit_date}
                onChange={(e) => setDraft({ ...draft, deposit_date: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Deposit Amount ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="250"
                value={draft.deposit_amount_dollars}
                onChange={(e) => setDraft({ ...draft, deposit_amount_dollars: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Session Date</label>
              <input
                type="date"
                value={draft.session_date}
                onChange={(e) => setDraft({ ...draft, session_date: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Session Amount ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="750"
                value={draft.session_amount_dollars}
                onChange={(e) => setDraft({ ...draft, session_amount_dollars: e.target.value })}
                className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Photos Link (Gallery URL)</label>
            <input
              type="url"
              placeholder="https://gallery.maarsphoto.com/..."
              value={draft.photos_link}
              onChange={(e) => setDraft({ ...draft, photos_link: e.target.value })}
              className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] uppercase tracking-[0.12em] text-[#656565]">Session Notes</label>
            <textarea
              rows={3}
              value={draft.session_notes}
              onChange={(e) => setDraft({ ...draft, session_notes: e.target.value })}
              className="w-full border border-[#DCD7CE] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#E6E2DA] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={onToggleHidden}
            className="flex items-center justify-center gap-1.5 border border-[#D8D2C7] px-3 py-2.5 text-xs uppercase tracking-[0.12em] text-[#656565] hover:border-[#363636] hover:text-[#363636] sm:py-2"
          >
            {client.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {client.is_hidden ? 'Unhide' : 'Hide Client'}
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-[#D8D2C7] px-4 py-2.5 text-xs uppercase tracking-[0.12em] sm:flex-none sm:py-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-[#363636] px-5 py-2.5 text-xs uppercase tracking-[0.12em] text-white hover:bg-black sm:flex-none sm:py-2"
            >
              Save Changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function CannedTemplatesEditor({ templates, onSave }) {
  const [edits, setEdits] = useState({});

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 border border-[#E6E2DA] bg-white p-4 text-xs text-[#656565]">
        <span>Available variables:</span>
        {['{{first_name}}', '{{photoshoot_type}}', '{{session_date}}', '{{deposit_amount}}', '{{photos_link}}'].map((v) => (
          <code key={v} className="inline-block bg-[#F2ECE4] px-1.5 py-0.5 text-[#363636]">
            {v}
          </code>
        ))}
      </div>

      {templates.map((tpl) => {
        const body = edits[tpl.status_trigger] ?? tpl.body;
        return (
          <div key={tpl.status_trigger} className="border border-[#E6E2DA] bg-white p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-editorial text-lg text-[#000000]">{tpl.name}</h3>
                <p className="text-[11px] uppercase tracking-wider text-[#7D7D7D]">
                  Trigger: {statusMeta(tpl.status_trigger).label}
                </p>
              </div>
              <button
                onClick={() => onSave(tpl.status_trigger, { body })}
                className="bg-[#363636] px-4 py-2 text-xs uppercase tracking-[0.12em] text-white hover:bg-black"
              >
                Save Template
              </button>
            </div>
            <textarea
              rows={3}
              value={body}
              onChange={(e) => setEdits({ ...edits, [tpl.status_trigger]: e.target.value })}
              className="w-full border border-[#DCD7CE] bg-[#FAF9F6] p-3 text-sm outline-none focus:border-[#363636] focus:bg-white"
            />
          </div>
        );
      })}
    </div>
  );
}
