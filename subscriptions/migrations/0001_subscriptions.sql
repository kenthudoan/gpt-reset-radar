-- Active rows are private to this D1 instance. Timestamps are UTC milliseconds.
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  created INTEGER NOT NULL,
  confirmed INTEGER,
  changed INTEGER,
  lang TEXT NOT NULL CHECK(lang IN ('vi','en')),
  topics INTEGER NOT NULL CHECK(topics BETWEEN 1 AND 7)
);
CREATE INDEX IF NOT EXISTS by_joined ON members(created DESC);
CREATE TABLE IF NOT EXISTS links (
  digest TEXT PRIMARY KEY,
  member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK(scope IN ('confirm','manage','remove')),
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS links_expiry ON links(expires);
CREATE INDEX IF NOT EXISTS member_links ON links(member,scope);
CREATE TABLE IF NOT EXISTS limits (
  bucket TEXT PRIMARY KEY, amount INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_expiry ON limits(expires);
CREATE TABLE IF NOT EXISTS settings (
  name TEXT PRIMARY KEY, value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY, topics INTEGER NOT NULL, published INTEGER NOT NULL,
  expires INTEGER NOT NULL, content TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS active_events ON events(expires);
CREATE TABLE IF NOT EXISTS deliveries (
  member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  event TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attempts INTEGER NOT NULL DEFAULT 1,
  retry INTEGER NOT NULL,
  sent INTEGER,
  PRIMARY KEY (member, event)
);
CREATE INDEX IF NOT EXISTS event_deliveries ON deliveries(event);
