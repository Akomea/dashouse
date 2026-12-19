CREATE SCHEMA IF NOT EXISTS public;
SET search_path TO public;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    phone VARCHAR(20),
    role VARCHAR(20) DEFAULT 'customer',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    category_id INTEGER REFERENCES categories(id),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    image_url TEXT,
    is_vegetarian BOOLEAN DEFAULT false,
    is_vegan BOOLEAN DEFAULT false,
    is_gluten_free BOOLEAN DEFAULT false,
    allergens TEXT,
    sort_order INTEGER DEFAULT 0,
    is_available BOOLEAN DEFAULT true,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    total_amount NUMERIC(10, 2) NOT NULL,
    delivery_address TEXT,
    delivery_phone VARCHAR(20),
    delivery_notes TEXT,
    payment_method VARCHAR(50),
    payment_status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reservations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    date DATE NOT NULL,
    time TIME NOT NULL,
    guests INTEGER NOT NULL,
    special_requests TEXT,
    status VARCHAR(50) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS photos (
    id SERIAL PRIMARY KEY,
    external_id VARCHAR(255),
    title VARCHAR(200),
    description TEXT,
    original_name VARCHAR(255),
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    category_id INTEGER REFERENCES categories(id),
    category VARCHAR(100),
    tags TEXT[],
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(50) DEFAULT 'text',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_info (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(255) NOT NULL DEFAULT 'Das House',
    email VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    monday_open TIME,
    monday_close TIME,
    tuesday_open TIME,
    tuesday_close TIME,
    wednesday_open TIME,
    wednesday_close TIME,
    thursday_open TIME,
    thursday_close TIME,
    friday_open TIME,
    friday_close TIME,
    saturday_open TIME,
    saturday_close TIME,
    sunday_open TIME,
    sunday_close TIME,
    description TEXT,
    website VARCHAR(255),
    social_media JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gift_shop_items (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    filename VARCHAR(255) DEFAULT '',
    original_name VARCHAR(255) DEFAULT '',
    active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS source VARCHAR(16) DEFAULT 'manual';
ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS printful_product_id BIGINT UNIQUE;
ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS price_from_cents INTEGER;

CREATE TABLE IF NOT EXISTS shop_variants (
    id BIGSERIAL PRIMARY KEY,
    item_id BIGINT NOT NULL REFERENCES gift_shop_items(id) ON DELETE CASCADE,
    printful_sync_variant_id BIGINT UNIQUE NOT NULL,
    printful_variant_id BIGINT,
    name VARCHAR(255) NOT NULL,
    size VARCHAR(64),
    color VARCHAR(64),
    retail_price_cents INTEGER NOT NULL,
    currency VARCHAR(3) DEFAULT 'EUR',
    image_url TEXT DEFAULT '',
    available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shop_orders (
    id BIGSERIAL PRIMARY KEY,
    stripe_session_id VARCHAR(255) UNIQUE,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    email VARCHAR(255) DEFAULT '',
    name VARCHAR(255) DEFAULT '',
    phone VARCHAR(64) DEFAULT '',
    country VARCHAR(2) NOT NULL,
    shipping_address JSONB,
    items JSONB NOT NULL,
    subtotal_cents INTEGER NOT NULL,
    shipping_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    currency VARCHAR(3) DEFAULT 'EUR',
    shipping_rate_id VARCHAR(64) NOT NULL,
    printful_order_id BIGINT,
    error TEXT,
    locale VARCHAR(8) DEFAULT 'de',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS adoption_applications (
    id BIGSERIAL PRIMARY KEY,
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(200) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    locale VARCHAR(8) DEFAULT 'de',
    payload JSONB NOT NULL,
    status VARCHAR(32) DEFAULT 'new',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE adoption_applications
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS status_since timestamptz,
  ADD COLUMN IF NOT EXISTS contacted_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS claim_until timestamptz;

CREATE TABLE IF NOT EXISTS feedback (
    id BIGSERIAL PRIMARY KEY,
    type VARCHAR(32) NOT NULL,
    message TEXT NOT NULL,
    name VARCHAR(200) DEFAULT '',
    email VARCHAR(200) DEFAULT '',
    page_url VARCHAR(500) DEFAULT '',
    locale VARCHAR(8) DEFAULT 'de',
    user_agent VARCHAR(500) DEFAULT '',
    status VARCHAR(32) DEFAULT 'new',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gift_vouchers (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(16) UNIQUE NOT NULL,
    amount_cents INTEGER NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    stripe_session_id VARCHAR(255) UNIQUE,
    buyer_name VARCHAR(255) DEFAULT '',
    buyer_email VARCHAR(255) DEFAULT '',
    recipient_name VARCHAR(120) DEFAULT '',
    message TEXT DEFAULT '',
    locale VARCHAR(8) DEFAULT 'de',
    redeemed_at TIMESTAMP WITH TIME ZONE,
    redeemed_note TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(200) UNIQUE NOT NULL,
    locale VARCHAR(8) DEFAULT 'de',
    source VARCHAR(40) DEFAULT 'website',
    consent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    unsubscribed_at TIMESTAMP WITH TIME ZONE,
    unsubscribe_token VARCHAR(64) UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO business_info (id, business_name, email, phone, address, description)
VALUES (
    1,
    'Das House',
    'info@dashouse.com',
    '(555) 123-4567',
    'Gumpendorfer strasse 51, Vienna, Austria',
    'Welcome to Das House - your favorite local restaurant and gift shop!'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO settings (setting_key, setting_value, setting_type, description)
VALUES
    ('restaurant_name', 'Das House', 'text', 'Restaurant name'),
    ('restaurant_address', 'Gumpendorfer strasse 51, Vienna, Austria', 'text', 'Restaurant address'),
    ('restaurant_phone', '(43) 660 326 0883', 'text', 'Restaurant phone number'),
    ('restaurant_email', 'info@dashouse.at', 'text', 'Restaurant email'),
    ('opening_hours', 'Tue-Thur 10:00am - 23:30pm, Fri-Sat 10:00am - 01:00pm, Sunday 10:00am - 19:00pm, Monday Closed', 'text', 'Opening hours'),
    ('delivery_enabled', 'false', 'boolean', 'Enable delivery service'),
    ('reservations_enabled', 'true', 'boolean', 'Enable table reservations')
ON CONFLICT (setting_key) DO NOTHING;
ALTER TABLE gift_vouchers
 ADD COLUMN IF NOT EXISTS design text NOT NULL DEFAULT 'legacy',
 ADD COLUMN IF NOT EXISTS sender text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS delivery text NOT NULL DEFAULT 'self',
 ADD COLUMN IF NOT EXISTS recipient_email text,
 ADD COLUMN IF NOT EXISTS send_at timestamptz,
 ADD COLUMN IF NOT EXISTS gift_token uuid UNIQUE;
CREATE TABLE IF NOT EXISTS voucher_mail (
 voucher_id bigint REFERENCES gift_vouchers(id) ON DELETE CASCADE,
 purpose text NOT NULL,
 due_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'scheduled',
 attempts integer NOT NULL DEFAULT 0,
 generation integer NOT NULL DEFAULT 0,
 provider_id text,
 PRIMARY KEY(voucher_id,purpose)
);
CREATE INDEX IF NOT EXISTS voucher_mail_due ON voucher_mail(due_at) WHERE state IN ('scheduled','sending');

ALTER TABLE gift_vouchers
 ADD COLUMN IF NOT EXISTS campaign_placement text,
 ADD COLUMN IF NOT EXISTS campaign_variant text,
 ADD COLUMN IF NOT EXISTS checkout_started_at timestamptz,
 ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE TABLE IF NOT EXISTS voucher_campaign_events (
 day date NOT NULL,
 placement text NOT NULL,
 variant text NOT NULL,
 event text NOT NULL,
 hits bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(day,placement,variant,event)
);
