import { SEED_CLIENTS, SEED_TEMPLATES, normalizePhone, renderTemplate } from './shared.js';

const STORAGE_KEY = 'maarsphoto_crm_demo_v1';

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

export const localStore = {
  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return loadState();
  },

  getHealth() {
    return { ok: true, sms_mode: 'local_sim', quo_missing: [] };
  },

  getClients(includeHidden = false) {
    return loadState()
      .clients.filter((c) => includeHidden || !c.is_hidden)
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '') || b.id - a.id);
  },

  getTemplates() {
    return loadState().templates;
  },

  getSmsLogs() {
    return [...loadState().smsLogs].sort((a, b) => b.id - a.id).slice(0, 100);
  },

  createLead(payload) {
    const { first_name, last_name, email, phone_number, photoshoot_type, session_notes = '' } = payload || {};
    if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !phone_number?.trim() || !photoshoot_type?.trim()) {
      throw new Error('All required fields must be filled out.');
    }
    const phone = normalizePhone(phone_number);
    if (!phone) throw new Error('Please enter a valid 10-digit phone number.');

    const state = loadState();
    const client = {
      id: state.nextClientId++,
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: email.trim(),
      phone_number: phone,
      photoshoot_type: photoshoot_type.trim(),
      session_notes: String(session_notes).trim(),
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
    const nextFirstName = (patch.first_name ?? existing.first_name).trim();
    const nextLastName = (patch.last_name ?? existing.last_name).trim();
    const nextEmail = (patch.email ?? existing.email).trim();
    const nextType = (patch.photoshoot_type ?? existing.photoshoot_type).trim();
    if (!nextFirstName || !nextLastName || !nextEmail || !nextType) {
      throw new Error('Name, email, and photoshoot type cannot be empty.');
    }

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
      first_name: nextFirstName,
      last_name: nextLastName,
      email: nextEmail,
      phone_number: nextPhone,
      photoshoot_type: nextType,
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
          created_at: new Date().toISOString(),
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
