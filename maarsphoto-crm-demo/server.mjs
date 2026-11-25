import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import express from 'express';
import {
  SEED_CLIENTS,
  SEED_TEMPLATES,
  VALID_STATUSES,
  normalizePhone,
  renderTemplate,
} from './src/shared.js';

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
    delivery_status     TEXT NOT NULL CHECK (delivery_status IN ('simulated', 'sent', 'failed')),
    provider_message_id TEXT,
    error_message       TEXT,
    created_at          TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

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

if (db.prepare('SELECT COUNT(*) AS count FROM sms_templates').get().count === 0) {
  const insertTpl = db.prepare(
    'INSERT INTO sms_templates (status_trigger, name, body, auto_send_enabled) VALUES (?, ?, ?, ?)'
  );
  for (const t of SEED_TEMPLATES) {
    insertTpl.run(t.status_trigger, t.name, t.body, t.auto_send_enabled);
  }
} else {
  db.exec(
    `UPDATE sms_templates SET body = TRIM(REPLACE(body, 'Reply STOP to opt out.', '')) WHERE body LIKE '%Reply STOP to opt out.%'`
  );
}

if (db.prepare('SELECT COUNT(*) AS count FROM clients').get().count === 0) {
  const insertClient = db.prepare(`
    INSERT INTO clients (
      first_name, last_name, email, phone_number, photoshoot_type, session_notes,
      sms_opt_in, status, deposit_date, deposit_amount, session_date, session_amount, photos_link
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of SEED_CLIENTS) {
    insertClient.run(
      c.first_name,
      c.last_name,
      c.email,
      c.phone_number,
      c.photoshoot_type,
      c.session_notes,
      c.sms_opt_in,
      c.status,
      c.deposit_date,
      c.deposit_amount,
      c.session_date,
      c.session_amount,
      c.photos_link
    );
  }
}

function quoConfigured() {
  return (
    process.env.SMS_MODE === 'quo' &&
    Boolean(process.env.QUO_API_KEY && process.env.QUO_FROM_NUMBER)
  );
}

async function sendSms(to, body) {
  if (!quoConfigured()) {
    // ponytail: local simulator fallback when SMS_MODE != 'quo' or Quo env vars aren't set.
    return {
      provider: 'local_sim',
      delivery_status: 'simulated',
      provider_message_id: `sim_${Date.now()}`,
      error_message: null,
    };
  }

  const res = await fetch('https://api.quo.com/v1/messages', {
    method: 'POST',
    headers: {
      Authorization: process.env.QUO_API_KEY.trim(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      content: body,
      from: process.env.QUO_FROM_NUMBER.trim(),
      to: [to],
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      provider: 'quo',
      delivery_status: 'failed',
      provider_message_id: null,
      error_message: data?.message || `Quo HTTP ${res.status}`,
    };
  }

  return {
    provider: 'quo',
    delivery_status: 'sent',
    provider_message_id: data?.data?.id || null,
    error_message: null,
  };
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    sms_mode: quoConfigured() ? 'quo' : 'local_sim',
    quo_missing: [
      !process.env.QUO_API_KEY && 'QUO_API_KEY',
      !process.env.QUO_FROM_NUMBER && 'QUO_FROM_NUMBER',
    ].filter(Boolean),
  });
});

app.post('/api/leads', async (req, res) => {
  const { first_name, last_name, email, phone_number, photoshoot_type, session_notes = '' } = req.body || {};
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
       VALUES (?, ?, ?, ?, ?, ?, 1, 'lead')`
    )
    .run(first_name.trim(), last_name.trim(), email.trim(), normalizedPhone, photoshoot_type.trim(), String(session_notes).trim());

  const client = db.prepare('SELECT * FROM clients WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json({ client, sms_triggered: null });
});

app.get('/api/clients', (req, res) => {
  const where = req.query.include_hidden === '1' ? '' : 'WHERE is_hidden = 0';
  const rows = db.prepare(`SELECT * FROM clients ${where} ORDER BY updated_at DESC, id DESC`).all();
  res.json({ data: rows });
});

app.patch('/api/clients/:id', async (req, res) => {
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Client not found.' });

  const body = req.body || {};
  const nextFirstName = (body.first_name ?? existing.first_name).trim();
  const nextLastName = (body.last_name ?? existing.last_name).trim();
  const nextEmail = (body.email ?? existing.email).trim();
  const nextType = (body.photoshoot_type ?? existing.photoshoot_type).trim();
  if (!nextFirstName || !nextLastName || !nextEmail || !nextType) {
    return res.status(400).json({ error: 'Name, email, and photoshoot type cannot be empty.' });
  }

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
    if (!nextDepositDate) nextDepositDate = new Date().toISOString().slice(0, 10);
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
    nextFirstName,
    nextLastName,
    nextEmail,
    nextPhone,
    nextType,
    body.session_notes !== undefined ? String(body.session_notes) : existing.session_notes,
    nextStatus,
    nextDepositDate || null,
    nextDepositAmount ? Number(nextDepositAmount) : null,
    (body.session_date !== undefined ? body.session_date : existing.session_date) || null,
    body.session_amount !== undefined ? (body.session_amount ? Number(body.session_amount) : null) : existing.session_amount,
    body.photos_link !== undefined ? (String(body.photos_link || '').trim() || null) : existing.photos_link,
    body.is_hidden !== undefined ? (body.is_hidden ? 1 : 0) : existing.is_hidden,
    existing.id
  );

  const updated = db.prepare('SELECT * FROM clients WHERE id = ?').get(existing.id);

  let sms_triggered = null;
  if (existing.status !== updated.status && body.send_sms !== false) {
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
  res.json({ data: db.prepare('SELECT * FROM sms_templates ORDER BY id ASC').all() });
});

app.patch('/api/sms-templates/:status_trigger', (req, res) => {
  const { body } = req.body || {};
  const existing = db.prepare('SELECT * FROM sms_templates WHERE status_trigger = ?').get(req.params.status_trigger);
  if (!existing) return res.status(404).json({ error: 'Template not found.' });

  if (body !== undefined) {
    db.prepare(`UPDATE sms_templates SET body = ?, updated_at = datetime('now') WHERE status_trigger = ?`).run(
      String(body),
      req.params.status_trigger
    );
  }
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
  console.log(`Maarsphoto CRM API listening on http://localhost:${PORT} (SMS mode: ${quoConfigured() ? 'quo' : 'local_sim'})`);
});
