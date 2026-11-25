export const VALID_STATUSES = ['lead', 'deposit_paid', 'photo_taken', 'final_touch_completed', 'done'];

export const SEED_TEMPLATES = [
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

export const SEED_CLIENTS = [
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

export function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  return digits.length >= 10 ? `+${digits}` : null;
}

export function formatMoney(cents, emptyLabel = '—') {
  if (!cents && cents !== 0) return emptyLabel;
  return `$${(cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })}`;
}

export function renderTemplate(body, client) {
  const vars = {
    first_name: client.first_name || 'there',
    last_name: client.last_name || '',
    photoshoot_type: client.photoshoot_type || 'photography',
    session_date: client.session_date || 'your upcoming date',
    deposit_amount: client.deposit_amount ? formatMoney(client.deposit_amount, 'your') : 'your',
    photos_link: client.photos_link || 'check your email for your private link',
  };
  return String(body || '').replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '');
}
