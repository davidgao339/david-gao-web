import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import express from 'express';

const PORT = Number(process.env.PORT || 3001);
const DATA_DIR = path.resolve('data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'maarsphoto.db'));
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name      TEXT NOT NULL,
    last_name       TEXT NOT NULL,
    email           TEXT NOT NULL,
    phone_number    TEXT NOT NULL,
    photoshoot_type TEXT NOT NULL,
    session_notes   TEXT NOT NULL DEFAULT '',
    sms_opt_in      INTEGER NOT NULL DEFAULT 1 CHECK (sms_opt_in IN (0, 1)),
    status          TEXT NOT NULL DEFAULT 'lead'
                    CHECK (status IN ('lead', 'deposit_paid', 'photo_taken', 'final_touch_completed', 'done')),
    deposit_date    TEXT,
    deposit_amount  INTEGER,
    session_date    TEXT,
    session_amount  INTEGER,
    photos_link     TEXT,
    is_hidden       INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1)),
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sms_templates (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    status_trigger    TEXT NOT NULL UNIQUE
                      CHECK (status_trigger IN ('lead', 'deposit_paid', 'photo_taken', 'final_touch_completed', 'done')),
    name              TEXT NOT NULL,
    body              TEXT NOT NULL,
    auto_send_enabled INTEGER NOT NULL DEFAULT 1 CHECK (auto_send_enabled IN (0, 1)),
    updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sms_logs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id           INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    from_status         TEXT,
    to_status           TEXT NOT NULL,
    to_phone            TEXT NOT NULL,
    message_body        TEXT NOT NULL,
    provider            TEXT NOT NULL,
    delivery_status     TEXT NOT NULL CHECK (delivery_status IN ('simulated', 'sent', 'failed', 'skipped')),
    provider_message_id TEXT,
    error_message       TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Safe migrations for existing local DBs
for (const colSql of [
  'ALTER TABLE clients ADD COLUMN photos_link TEXT',
  'ALTER TABLE clients ADD COLUMN is_hidden INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))',
]) {
  try {
    db.exec(colSql);
  } catch {
    // Column already exists
  }
}

const VALID_STATUSES = ['lead', 'deposit_paid', 'photo_taken', 'final_touch_completed', 'done'];

// Seed default canned SMS templates if empty
const templateCount = db.prepare('SELECT COUNT(*) AS count FROM sms_templates').get().count;
if (templateCount === 0) {
  const insertTpl = db.prepare(`
    INSERT INTO sms_templates (status_trigger, name, body, auto_send_enabled)
    VALUES (?, ?, ?, ?)
  `);
  const defaults = [
    [
      'lead',
      'Lead Inquiry Welcome',
      'Hi {{first_name}}! Thanks for reaching out to Maarsphoto about your {{photoshoot_type}} session. We received your inquiry and will follow up shortly with availability.',
      0,
    ],
    [
      'deposit_paid',
      'Deposit Confirmed',
      'Hi {{first_name}}, your {{deposit_amount}} deposit is confirmed! Your {{photoshoot_type}} session is booked for {{session_date}}. We will share studio prep tips soon.',
      1,
    ],
    [
      'photo_taken',
      'Post-Session Thank You',
      'Thank you for shooting with us, {{first_name}}! Your {{photoshoot_type}} photos are now in editing. Expect your preview gallery within 5-7 business days.',
      1,
    ],
    [
      'final_touch_completed',
      'Gallery Ready',
      'Great news, {{first_name}}! Your {{photoshoot_type}} gallery is finished and ready to view: {{photos_link}}',
      1,
    ],
    [
      'done',
      'Session Complete & Review',
      'Hi {{first_name}}, we hope you love your {{photoshoot_type}} photos! If you have a moment, a quick review means the world to Maarsphoto.',
      1,
    ],
  ];
  for (const row of defaults) insertTpl.run(...row);
} else {
  // Remove legacy "Reply STOP to opt out." from existing seeded templates
  db.exec(`UPDATE sms_templates SET body = TRIM(REPLACE(body, 'Reply STOP to opt out.', '')) WHERE body LIKE '%Reply STOP to opt out.%'`);
}

// Seed realistic Toronto/GTA studio clients if empty
const clientCount = db.prepare('SELECT COUNT(*) AS count FROM clients').get().count;
if (clientCount === 0) {
  const insertClient = db.prepare(`
    INSERT INTO clients (
      first_name, last_name, email, phone_number, photoshoot_type, session_notes,
      sms_opt_in, status, deposit_date, deposit_amount, session_date, session_amount
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
  `);
  const seedClients = [
    ['Elena', 'Rostova', 'elena.rostova@example.com', '+14165550142', 'Maternity', '28 weeks pregnant, husband and 2-year-old joining. Interested in studio gown.', 'lead', null, null, null, null],
    ['Marcus', 'Chen', 'marcus.chen@example.com', '+16475550188', 'Corporate', 'Headshots for 4 team members at our Yorkville office.', 'lead', null, null, null, null],
    ['Sophia', 'Alvarez', 'sophia.alvarez@example.com', '+14165550199', 'Newborn', 'Due Dec 10, looking for warm neutral studio newborn session.', 'deposit_paid', '2026-11-18', 25000, '2026-12-18', 75000],
    ['Hannah', 'Kowalski', 'hannah.k@example.com', '+19055550123', 'Family', 'Holiday family portraits at Dufferin studio, family of 4.', 'photo_taken', '2026-11-02', 20000, '2026-11-22', 60000],
    ['Priya', 'Patel', 'priya.patel@example.com', '+16475550174', 'Cake Smash', 'First birthday cake smash, minimalist cream & sage theme.', 'final_touch_completed', '2026-10-20', 15000, '2026-11-14', 50000],
    ['Claire', 'Dubois', 'claire.dubois@example.com', '+14165550165', 'Baby 2-12 months', '6-month sitter milestone session.', 'done', '2026-10-01', 15000, '2026-10-28', 45000],
  ];
  for (const row of seedClients) insertClient.run(...row);
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length >= 11 && String(raw).trim().startsWith('+')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits.length >= 10 ? `+${digits}` : null;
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

function twilioConfigured() {
  return (
    process.env.SMS_MODE === 'twilio' &&
    Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_API_KEY_SID &&
        process.env.TWILIO_API_KEY_SECRET &&
        process.env.TWILIO_FROM_NUMBER
    )
  );
}

async function sendSms(to, body) {
  if (!twilioConfigured()) {
    // ponytail: local simulator fallback when Account SID / From Number aren't set; Twilio REST runs automatically once .env is complete.
    return {
      provider: 'local_sim',
      delivery_status: 'simulated',
      provider_message_id: `sim_${Date.now()}`,
      error_message: null,
    };
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID.trim();
  const auth = Buffer.from(
    `${process.env.TWILIO_API_KEY_SID.trim()}:${process.env.TWILIO_API_KEY_SECRET.trim()}`
  ).toString('base64');

  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      To: to,
      From: process.env.TWILIO_FROM_NUMBER.trim(),
      Body: body,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return {
      provider: 'twilio',
      delivery_status: 'failed',
      provider_message_id: null,
      error_message: data?.message || `Twilio HTTP ${res.status}`,
    };
  }

  return {
    provider: 'twilio',
    delivery_status: 'sent',
    provider_message_id: data.sid || null,
    error_message: null,
  };
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    sms_mode: twilioConfigured() ? 'twilio' : 'local_sim',
    twilio_missing: [
      !process.env.TWILIO_ACCOUNT_SID && 'TWILIO_ACCOUNT_SID',
      !process.env.TWILIO_FROM_NUMBER && 'TWILIO_FROM_NUMBER',
    ].filter(Boolean),
  });
});

// Public Contact Us submission
app.post('/api/leads', async (req, res) => {
  const { first_name, last_name, email, phone_number, photoshoot_type, session_notes = '', sms_opt_in = true } = req.body || {};
  if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !phone_number?.trim() || !photoshoot_type?.trim()) {
    return res.status(400).json({ error: 'All required fields must be filled out.' });
  }
  const normalizedPhone = normalizePhone(phone_number);
  if (!normalizedPhone) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
  }

  const info = db
    .prepare(
      `INSERT INTO clients (first_name, last_name, email, phone_number, photoshoot_type, session_notes, sms_opt_in, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'lead')`
    )
    .run(first_name.trim(), last_name.trim(), email.trim(), normalizedPhone, photoshoot_type.trim(), String(session_notes).trim(), sms_opt_in ? 1 : 0);

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(info.lastInsertRowid);

  let sms_triggered = null;
  const tpl = db.prepare("SELECT * FROM sms_templates WHERE status_trigger = 'lead' AND auto_send_enabled = 1").get();
  if (tpl && client.sms_opt_in) {
    const rendered = renderTemplate(tpl.body, client);
    const result = await sendSms(client.phone_number, rendered);
    const logInfo = db
      .prepare(
        `INSERT INTO sms_logs (client_id, from_status, to_status, to_phone, message_body, provider, delivery_status, provider_message_id, error_message)
         VALUES (?, NULL, 'lead', ?, ?, ?, ?, ?, ?)`
      )
      .run(client.id, client.phone_number, rendered, result.provider, result.delivery_status, result.provider_message_id, result.error_message);
    sms_triggered = db.prepare('SELECT * FROM sms_logs WHERE id = ?').get(logInfo.lastInsertRowid);
  }

  res.status(201).json({ client, sms_triggered });
});

// Admin: list clients or projects
app.get('/api/clients', (req, res) => {
  const { view = 'clients', status = '', q = '', include_hidden = '0' } = req.query;
  const conditions = [];
  const params = [];

  if (include_hidden !== '1') {
    conditions.push('is_hidden = 0');
  }
  if (view === 'projects') {
    conditions.push("(status != 'lead' OR (deposit_amount IS NOT NULL AND deposit_amount > 0))");
  }
  if (status && VALID_STATUSES.includes(status)) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    conditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR phone_number LIKE ? OR photoshoot_type LIKE ?)');
    params.push(like, like, like, like, like);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM clients ${where} ORDER BY updated_at DESC, id DESC`).all(...params);
  res.json({ data: rows });
});

// Admin: update client/project & optionally trigger status SMS
app.patch('/api/clients/:id', async (req, res) => {
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Client not found.' });

  const body = req.body || {};
  const nextStatus = body.status ?? existing.status;
  if (!VALID_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const nextDepositAmount = body.deposit_amount !== undefined ? body.deposit_amount : existing.deposit_amount;
  let nextDepositDate = body.deposit_date !== undefined ? body.deposit_date : existing.deposit_date;

  if (nextStatus !== 'lead') {
    if (!nextDepositAmount || Number(nextDepositAmount) <= 0) {
      return res.status(400).json({ error: 'Deposit amount (> $0) is required when moving to Deposit Paid or later.' });
    }
    if (!nextDepositDate) {
      nextDepositDate = new Date().toISOString().slice(0, 10);
    }
  }

  const nextPhone = body.phone_number !== undefined ? normalizePhone(body.phone_number) : existing.phone_number;
  if (!nextPhone) {
    return res.status(400).json({ error: 'Valid phone number is required.' });
  }

  db.prepare(`
    UPDATE clients SET
      first_name = ?,
      last_name = ?,
      email = ?,
      phone_number = ?,
      photoshoot_type = ?,
      session_notes = ?,
      status = ?,
      deposit_date = ?,
      deposit_amount = ?,
      session_date = ?,
      session_amount = ?,
      photos_link = ?,
      is_hidden = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    (body.first_name ?? existing.first_name).trim(),
    (body.last_name ?? existing.last_name).trim(),
    (body.email ?? existing.email).trim(),
    nextPhone,
    (body.photoshoot_type ?? existing.photoshoot_type).trim(),
    body.session_notes !== undefined ? String(body.session_notes) : existing.session_notes,
    nextStatus,
    nextDepositDate || null,
    nextDepositAmount ? Number(nextDepositAmount) : null,
    (body.session_date !== undefined ? body.session_date : existing.session_date) || null,
    body.session_amount !== undefined ? (body.session_amount ? Number(body.session_amount) : null) : existing.session_amount,
    body.photos_link !== undefined ? (String(body.photos_link).trim() || null) : existing.photos_link,
    body.is_hidden !== undefined ? (body.is_hidden ? 1 : 0) : existing.is_hidden,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(existing.id);

  let sms_triggered = null;
  const statusChanged = existing.status !== updated.status;
  const shouldSendSms = body.send_sms !== false;

  if (statusChanged && shouldSendSms && updated.sms_opt_in) {
    const tpl = db.prepare('SELECT * FROM sms_templates WHERE status_trigger = ?').get(updated.status);
    const messageBody =
      typeof body.custom_sms_body === 'string' && body.custom_sms_body.trim()
        ? body.custom_sms_body.trim()
        : tpl
          ? renderTemplate(tpl.body, updated)
          : '';

    if (messageBody) {
      const result = await sendSms(updated.phone_number, messageBody);
      const logInfo = db
        .prepare(
          `INSERT INTO sms_logs (client_id, from_status, to_status, to_phone, message_body, provider, delivery_status, provider_message_id, error_message)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          updated.id,
          existing.status,
          updated.status,
          updated.phone_number,
          messageBody,
          result.provider,
          result.delivery_status,
          result.provider_message_id,
          result.error_message
        );
      sms_triggered = db.prepare('SELECT * FROM sms_logs WHERE id = ?').get(logInfo.lastInsertRowid);
    }
  }

  res.json({ client: updated, sms_triggered });
});

app.get('/api/sms-templates', (_req, res) => {
  const rows = db.prepare('SELECT * FROM sms_templates ORDER BY id ASC').all();
  res.json({ data: rows });
});

app.patch('/api/sms-templates/:status_trigger', (req, res) => {
  const { body, auto_send_enabled } = req.body || {};
  const existing = db.prepare('SELECT * FROM sms_templates WHERE status_trigger = ?').get(req.params.status_trigger);
  if (!existing) return res.status(404).json({ error: 'Template not found.' });

  db.prepare(
    `UPDATE sms_templates SET body = ?, auto_send_enabled = ?, updated_at = datetime('now') WHERE status_trigger = ?`
  ).run(
    body !== undefined ? String(body) : existing.body,
    auto_send_enabled !== undefined ? (auto_send_enabled ? 1 : 0) : existing.auto_send_enabled,
    req.params.status_trigger
  );

  res.json({ template: db.prepare('SELECT * FROM sms_templates WHERE status_trigger = ?').get(req.params.status_trigger) });
});

app.get('/api/sms-logs', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT l.*, c.first_name, c.last_name, c.photoshoot_type
       FROM sms_logs l
       JOIN clients c ON c.id = l.client_id
       ORDER BY l.id DESC
       LIMIT 100`
    )
    .all();
  res.json({ data: rows });
});

app.listen(PORT, () => {
  console.log(`Maarsphoto CRM API listening on http://localhost:${PORT} (SMS mode: ${twilioConfigured() ? 'twilio' : 'local_sim'})`);
});
