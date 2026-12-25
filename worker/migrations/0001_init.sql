-- MobileBoi Cloudflare D1 Initial Schema Migration

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_key TEXT NOT NULL,
  pdf_key TEXT NOT NULL,
  page_count INTEGER,
  published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_books_published_created ON books (published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_books_featured ON books (published, is_featured);
CREATE INDEX IF NOT EXISTS idx_books_slug ON books (slug);

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('siteName', 'MobileBoi'),
  ('contactEmail', 'contact@mobileboi.org'),
  ('footerTagline', 'বিনামূল্যে বাংলা ই-বুক পড়া ও PDF ডাউনলোডের ডিজিটাল পাঠাগার।'),
  ('facebookUrl', 'https://facebook.com/mobileboi'),
  ('youtubeUrl', 'https://youtube.com/@mobileboi'),
  ('twitterUrl', 'https://x.com/mobileboi');
