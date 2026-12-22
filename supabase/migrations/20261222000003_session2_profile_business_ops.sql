-- Session 2: Extended Profile, Business & Operational Settings
-- Safe to run multiple times (idempotent). Always backup database before running in production.

-- 1. Extend public.businesses with logo, timezone, operating hours, and operational settings
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS logo_url TEXT,
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta',
  ADD COLUMN IF NOT EXISTS operating_hours JSONB NOT NULL DEFAULT '{}'::JSONB,
  ADD COLUMN IF NOT EXISTS receipt_settings JSONB NOT NULL DEFAULT '{"width":"58mm","show_logo":true,"footer_text":"Terima kasih sudah belanja!","show_cashier":true,"show_customer":true}'::JSONB,
  ADD COLUMN IF NOT EXISTS tax_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS tax_label TEXT NOT NULL DEFAULT 'Pajak',
  ADD COLUMN IF NOT EXISTS tax_percent NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (tax_percent >= 0 AND tax_percent <= 100),
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  ADD COLUMN IF NOT EXISTS payment_settings JSONB NOT NULL DEFAULT '{"enabled_methods":["cash","qris","transfer","debit","ewallet"],"bank_name":"","account_number":"","account_name":""}'::JSONB,
  ADD COLUMN IF NOT EXISTS loyalty_settings JSONB NOT NULL DEFAULT '{"enabled":false,"amount_per_point":10000,"point_value":100}'::JSONB;

-- 2. Ensure public Supabase Storage bucket "media" for profile avatars & business logos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  TRUE,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
DROP POLICY IF EXISTS media_public_read ON storage.objects;
CREATE POLICY media_public_read ON storage.objects
  FOR SELECT
  USING (bucket_id = 'media');

DROP POLICY IF EXISTS media_avatar_upload ON storage.objects;
CREATE POLICY media_avatar_upload ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS media_avatar_update ON storage.objects;
CREATE POLICY media_avatar_update ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'avatars'
    AND (storage.foldername(name))[2] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS media_logo_upload ON storage.objects;
CREATE POLICY media_logo_upload ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'logos'
    AND public.has_business_role(
      NULLIF((storage.foldername(name))[2], '')::UUID,
      ARRAY['owner', 'admin']
    )
  );

DROP POLICY IF EXISTS media_logo_update ON storage.objects;
CREATE POLICY media_logo_update ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = 'logos'
    AND public.has_business_role(
      NULLIF((storage.foldername(name))[2], '')::UUID,
      ARRAY['owner', 'admin']
    )
  );
