const STORAGE_KEY = 'maarsphoto_crm_demo_v1';

const SEED_CLIENTS = [
  {
    id: 1,
    first_name: 'Elena',
    last_name: 'Rostova',
    email: 'elena.rostova@example.com',
    phone_number: '+14165550142',
    photoshoot_type: 'Maternity',
    session_notes: '28 weeks pregnant, husband and 2-year-old joining. Interested in studio gown.',
    sms_opt_in: 1,
    status: 'lead',
    deposit_date: null,
    deposit_amount: null,
    session_date: null,
    session_amount: null,
    photos_link: null,
    is_hidden: 0,
    updated_at: '2026-11-24T14:20:00Z',
  },
  {
    id: 2,
    first_name: 'Marcus',
    last_name: 'Chen',
    email: 'marcus.chen@example.com',
    phone_number: '+16475550188',
    photoshoot_type: 'Corporate',
    session_notes: 'Headshots for 4 team members at our Yorkville office.',
    sms_opt_in: 1,
    status: 'lead',
    deposit_date: null,
    deposit_amount: null,
    session_date: null,
    session_amount: null,
    photos_link: null,
    is_hidden: 0,
    updated_at: '2026-11-24T12:10:00Z',
  },
  {
    id: 3,
    first_name: 'Sophia',
    last_name: 'Alvarez',
    email: 'sophia.alvarez@example.com',
    phone_number: '+14165550199',
    photoshoot_type: 'Newborn',
    session_notes: 'Due Dec 10, looking for warm neutral studio newborn session.',
    sms_opt_in: 1,
    status: 'deposit_paid',
    deposit_date: '2026-11-18',
    deposit_amount: 25000,
    session_date: '2026-12-18',
    session_amount: 75000,
    photos_link: null,
    is_hidden: 0,
    updated_at: '2026-11-23T16:00:00Z',
  },
  {
    id: 4,
    first_name: 'Hannah',
    last_name: 'Kowalski',
    email: 'hannah.k@example.com',
    phone_number: '+19055550123',
    photoshoot_type: 'Family',
    session_notes: 'Holiday family portraits at Dufferin studio, family of 4.',
    sms_opt_in: 1,
    status: 'photo_taken',
    deposit_date: '2026-11-02',
    deposit_amount: 20000,
    session_date: '2026-11-22',
    session_amount: 60000,
    photos_link: null,
    is_hidden: 0,
    updated_at: '2026-11-22T18:30:00Z',
  },
  {
    id: 5,
    first_name: 'Priya',
    last_name: 'Patel',
    email: 'priya.patel@example.com',
    phone_number: '+16475550174',
    photoshoot_type: 'Cake Smash',
    session_notes: 'First birthday cake smash, minimalist cream & sage theme.',
    sms_opt_in: 1,
    status: 'final_touch_completed',
    deposit_date: '2026-10-20',
    deposit_amount: 15000,
    session_date: '2026-11-14',
    session_amount: 50000,
    photos_link: 'https://gallery.maarsphoto.com/priya-cake-smash',
    is_hidden: 0,
    updated_at: '2026-11-21T11:00:00Z',
  },
  {
    id: 6,
    first_name: 'Claire',
    last_name: 'Dubois',
    email: 'claire.dubois@example.com',
    phone_number: '+14165550165',
    photoshoot_type: 'Baby 2-12 months',
    session_notes: '6-month sitter milestone session.',
    sms_opt_in: 1,
    status: 'done',
    deposit_date: '2026-10-01',
    deposit_amount: 15000,
    session_date: '2026-10-28',
    session_amount: 45000,
    photos_link: 'https://gallery.maarsphoto.com/claire-milestone',
    is_hidden: 0,
    updated_at: '2026-11-15T09:15:00Z',
  },
];

const SEED_TEMPLATES = [
  {
    id: 1,
    status_trigger: 'lead',
    name: 'Lead Inquiry Welcome',
    body: 'Hi {{first_name}}! Thanks for reaching out to Maarsphoto about your {{photoshoot_type}} session. We received your inquiry and will follow up shortly with availability.',
    auto_send_enabled: 0,
  },
  {
    id: 2,
    status_trigger: 'deposit_paid',
    name: 'Deposit Confirmed',
    body: 'Hi {{first_name}}, your {{deposit_amount}} deposit is confirmed! Your {{photoshoot_type}} session is booked for {{session_date}}. We will share studio prep tips soon.',
    auto_send_enabled: 1,
  },
  {
    id: 3,
    status_trigger: 'photo_taken',
    name: 'Post-Session Thank You',
    body: 'Thank you for shooting with us, {{first_name}}! Your {{photoshoot_type}} photos are now in editing. Expect your preview gallery within 5-7 business days.',
    auto_send_enabled: 1,
  },
  {
    id: 4,
    status_trigger: 'final_touch_completed',
    name: 'Gallery Ready',
    body: 'Great news, {{first_name}}! Your {{photoshoot_type}} gallery is finished and ready to view: {{photos_link}}',
    auto_send_enabled: 1,
  },
  {
    id: 5,
    status_trigger: 'done',
    name: 'Session Complete & Review',
    body: 'Hi {{first_name}}, we hope you love your {{photoshoot_type}} photos! If you have a moment, a quick review means the world to Maarsphoto.',
    auto_send_enabled: 1,
  },
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const initial = {
    clients: structuredClone(SEED_CLIENTS),
    templates: structuredClone(SEED_TEMPLATES),
    smsLogs: [],
    nextClientId: 7,
    nextLogId: 1,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatMoneyCents(cents) {
  if (!cents && cents !== 0) return '$0';
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
}

function renderTemplate(body, client) {
  const vars = {
    first_name: client.first_name || 'there',
    last_name: client.last_name || '',
    photoshoot_type: client.photoshoot_type || 'photography',
    session_date: client.session_date || 'your upcoming date',
    deposit_amount: client.deposit_amount ? formatMoneyCents(client.deposit_amount) : 'your',
    photos_link: client.photos_link || 'check your email for your private link',
  };
  return body.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '');
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits.length >= 10 ? `+${digits}` : null;
}

export const localStore = {
  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return loadState();
  },

  getHealth() {
    return { ok: true, sms_mode: 'local_sim', twilio_missing: [] };
  },

  getClients(includeHidden = false) {
    const state = loadState();
    return state.clients
      .filter((c) => includeHidden || !c.is_hidden)
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '') || b.id - a.id);
  },

  getTemplates() {
    return loadState().templates;
  },

  getSmsLogs() {
    return [...loadState().smsLogs].sort((a, b) => b.id - a.id);
  },

  createLead(payload) {
    const phone = normalizePhone(payload.phone_number);
    if (!phone) throw new Error('Please enter a valid 10-digit phone number.');

    const state = loadState();
    const client = {
      id: state.nextClientId++,
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email: payload.email.trim(),
      phone_number: phone,
      photoshoot_type: payload.photoshoot_type.trim(),
      session_notes: String(payload.session_notes || '').trim(),
      sms_opt_in: 1,
      status: 'lead',
      deposit_date: null,
      deposit_amount: null,
      session_date: null,
      session_amount: null,
      photos_link: null,
      is_hidden: 0,
      updated_at: new Date().toISOString(),
    };
    state.clients.unshift(client);
    saveState(state);
    return { client, sms_triggered: null };
  },

  patchClient(id, patch) {
    const state = loadState();
    const idx = state.clients.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Client not found.');

    const existing = state.clients[idx];
    const nextStatus = patch.status ?? existing.status;
    const nextDepositAmount = patch.deposit_amount !== undefined ? patch.deposit_amount : existing.deposit_amount;
    let nextDepositDate = patch.deposit_date !== undefined ? patch.deposit_date : existing.deposit_date;

    if (nextStatus !== 'lead') {
      if (!nextDepositAmount || Number(nextDepositAmount) <= 0) {
        throw new Error('Deposit amount (> $0) is required when moving to Deposit Paid or later.');
      }
      if (!nextDepositDate) nextDepositDate = new Date().toISOString().slice(0, 10);
    }

    const nextPhone = patch.phone_number !== undefined ? normalizePhone(patch.phone_number) : existing.phone_number;
    if (!nextPhone) throw new Error('Valid phone number is required.');

    const updated = {
      ...existing,
      first_name: (patch.first_name ?? existing.first_name).trim(),
      last_name: (patch.last_name ?? existing.last_name).trim(),
      email: (patch.email ?? existing.email).trim(),
      phone_number: nextPhone,
      photoshoot_type: (patch.photoshoot_type ?? existing.photoshoot_type).trim(),
      session_notes: patch.session_notes !== undefined ? String(patch.session_notes) : existing.session_notes,
      status: nextStatus,
      deposit_date: nextDepositDate || null,
      deposit_amount: nextDepositAmount ? Number(nextDepositAmount) : null,
      session_date: (patch.session_date !== undefined ? patch.session_date : existing.session_date) || null,
      session_amount:
        patch.session_amount !== undefined
          ? patch.session_amount
            ? Number(patch.session_amount)
            : null
          : existing.session_amount,
      photos_link: patch.photos_link !== undefined ? String(patch.photos_link || '').trim() || null : existing.photos_link,
      is_hidden: patch.is_hidden !== undefined ? (patch.is_hidden ? 1 : 0) : existing.is_hidden,
      updated_at: new Date().toISOString(),
    };
    state.clients[idx] = updated;

    let sms_triggered = null;
    if (existing.status !== updated.status && patch.send_sms !== false) {
      const tpl = state.templates.find((t) => t.status_trigger === updated.status);
      const messageBody =
        typeof patch.custom_sms_body === 'string' && patch.custom_sms_body.trim()
          ? patch.custom_sms_body.trim()
          : tpl
            ? renderTemplate(tpl.body, updated)
            : '';
      if (messageBody) {
        sms_triggered = {
          id: state.nextLogId++,
          client_id: updated.id,
          first_name: updated.first_name,
          last_name: updated.last_name,
          to_phone: updated.phone_number,
          to_status: updated.status,
          message_body: messageBody,
          delivery_status: 'simulated',
          created_at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        state.smsLogs.unshift(sms_triggered);
      }
    }

    saveState(state);
    return { client: updated, sms_triggered };
  },

  patchTemplate(statusTrigger, patch) {
    const state = loadState();
    const tpl = state.templates.find((t) => t.status_trigger === statusTrigger);
    if (!tpl) throw new Error('Template not found.');
    if (patch.body !== undefined) tpl.body = String(patch.body);
    saveState(state);
    return { template: tpl };
  },
};
