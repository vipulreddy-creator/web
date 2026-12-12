CREATE TABLE IF NOT EXISTS waitlist (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  product_interest TEXT NOT NULL CHECK (product_interest IN ('vehicle', 'shock_absorber', 'both')),
  message TEXT NOT NULL DEFAULT '',
  updates_consent INTEGER NOT NULL CHECK (updates_consent IN (0, 1)),
  follow_up_status TEXT NOT NULL DEFAULT 'new' CHECK (follow_up_status IN ('new', 'contacted', 'interested', 'follow_up_required', 'closed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  action TEXT NOT NULL,
  address_hash TEXT NOT NULL,
  bucket_start INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (action, address_hash)
);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  submission_key TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL,
  mobile TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  product_interest TEXT NOT NULL CHECK (product_interest IN ('vehicle', 'shock_absorber', 'both')),
  category TEXT NOT NULL CHECK (category IN ('electric_vehicle', 'regenerative_shock_absorber', 'business_partnership', 'manufacturer_collaboration', 'research_development', 'dealership_distribution', 'general')),
  message TEXT NOT NULL,
  privacy_consent INTEGER NOT NULL CHECK (privacy_consent = 1),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'responded', 'closed')),
  admin_status TEXT NOT NULL DEFAULT 'new' CHECK (admin_status IN ('new', 'under_review', 'contacted', 'in_progress', 'resolved', 'closed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS intake (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  submission_key TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('subscription', 'product_booking', 'career')),
  product TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL,
  mobile TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  role_interest TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  consent INTEGER NOT NULL CHECK (consent = 1),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS waitlist_notes (
  id TEXT PRIMARY KEY,
  waitlist_id TEXT NOT NULL REFERENCES waitlist(id) ON DELETE CASCADE,
  admin_username TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS enquiry_notes (
  id TEXT PRIMARY KEY,
  enquiry_id TEXT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  admin_username TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  credential_fingerprint TEXT NOT NULL,
  username TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  idle_expires_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS founder_sessions (
  token_hash TEXT PRIMARY KEY,
  credential_fingerprint TEXT NOT NULL,
  username TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id TEXT PRIMARY KEY,
  admin_username TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_events (
  id TEXT PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL CHECK (event_type IN ('waitlist_confirmation', 'enquiry_confirmation', 'admin_waitlist_notification', 'admin_enquiry_notification')),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('waitlist', 'enquiries')),
  entity_id TEXT NOT NULL,
  reference TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  recipient TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'captured', 'failed')),
  transport TEXT NOT NULL DEFAULT '',
  attempt_count INTEGER NOT NULL DEFAULT 0,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  last_attempt_at TEXT NOT NULL DEFAULT '',
  last_error TEXT NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_intake_subscription_email ON intake(email_normalized) WHERE kind = 'subscription';
CREATE INDEX IF NOT EXISTS idx_intake_kind_created ON intake(kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_created_at ON waitlist(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_product ON waitlist(product_interest);
CREATE INDEX IF NOT EXISTS idx_waitlist_admin_status ON waitlist(follow_up_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_reference ON waitlist(reference);
CREATE INDEX IF NOT EXISTS idx_enquiries_created_at ON enquiries(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_product ON enquiries(product_interest);
CREATE INDEX IF NOT EXISTS idx_enquiries_category ON enquiries(category);
CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_admin_status ON enquiries(admin_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_waitlist_notes_record ON waitlist_notes(waitlist_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiry_notes_record ON enquiry_notes(enquiry_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry ON admin_sessions(expires_at, idle_expires_at);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created_at ON admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_events_created_at ON email_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_events_status ON email_events(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_events_entity ON email_events(entity_type, entity_id);

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.founder_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.waitlist FROM anon, authenticated;
REVOKE ALL ON TABLE public.rate_limits FROM anon, authenticated;
REVOKE ALL ON TABLE public.enquiries FROM anon, authenticated;
REVOKE ALL ON TABLE public.intake FROM anon, authenticated;
REVOKE ALL ON TABLE public.waitlist_notes FROM anon, authenticated;
REVOKE ALL ON TABLE public.enquiry_notes FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.founder_sessions FROM anon, authenticated;
REVOKE ALL ON TABLE public.admin_audit_log FROM anon, authenticated;
REVOKE ALL ON TABLE public.email_events FROM anon, authenticated;
