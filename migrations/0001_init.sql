-- SpeedMall database (Cloudflare D1 / SQLite). Times are unix seconds.

CREATE TABLE users (
  id              TEXT PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash   TEXT NOT NULL,
  role            TEXT NOT NULL DEFAULT 'shopper' CHECK (role IN ('shopper','seller')),
  role_locked     INTEGER NOT NULL DEFAULT 0,
  display_name    TEXT NOT NULL DEFAULT '',
  avatar          TEXT NOT NULL DEFAULT 'sparkle',
  gender          TEXT CHECK (gender IN ('male','female')),
  interests       TEXT NOT NULL DEFAULT '[]',
  city            TEXT,
  assigned_world  TEXT,
  is_admin        INTEGER NOT NULL DEFAULT 0,
  seller_verified INTEGER NOT NULL DEFAULT 0,
  terms_version   TEXT,
  terms_accepted_at INTEGER,
  created_at      INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,               -- sha-256 of the cookie token
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX idx_sessions_user ON sessions(user_id);

CREATE TABLE seller_contacts (
  seller_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  whatsapp_number TEXT NOT NULL CHECK (length(whatsapp_number) = 13 AND whatsapp_number LIKE '234%' AND whatsapp_number NOT GLOB '*[^0-9]*'),
  updated_at      INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE products (
  id             TEXT PRIMARY KEY,
  seller_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
  description    TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 300),
  category       TEXT NOT NULL DEFAULT 'groceries',
  world          TEXT NOT NULL DEFAULT 'grocery',
  price          INTEGER NOT NULL CHECK (price > 0),
  original_price INTEGER NOT NULL,
  image_url      TEXT,
  stock          INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_active      INTEGER NOT NULL DEFAULT 1,
  created_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK (original_price >= price)
);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_world ON products(world, is_active, created_at);

CREATE TABLE events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('view','click','whatsapp')),
  user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  session_key TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX idx_events_product ON events(product_id, type);
CREATE INDEX idx_events_dedupe ON events(product_id, type, session_key, created_at);
CREATE INDEX idx_events_created ON events(created_at);

-- One row per seller. Listings are visible while paid_until is in the future.
CREATE TABLE subscriptions (
  seller_id                  TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  status                     TEXT NOT NULL DEFAULT 'active',  -- active | non-renewing | attention | cancelled
  paid_until                 INTEGER NOT NULL DEFAULT 0,
  paystack_customer_code     TEXT,
  paystack_subscription_code TEXT,
  paystack_email_token       TEXT,
  last_reference             TEXT,
  updated_at                 INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX idx_subs_customer ON subscriptions(paystack_customer_code);

CREATE TABLE rate_limits (
  key        TEXT NOT NULL,
  window     INTEGER NOT NULL,
  count      INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (key, window)
);
