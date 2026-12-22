-- Usaha Pintar OS: Fix profiles missing rows, RLS INSERT policy, and duplicate cleanup
-- Safe to run multiple times (idempotent). Always backup database before running in production.

-- 1. Backfill missing public.profiles rows from auth.users
INSERT INTO public.profiles (id, full_name, email, phone)
SELECT
  u.id,
  COALESCE(
    NULLIF(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(u.email, ''), '@', 1)
  ),
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data ->> 'phone', '')
FROM auth.users u
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.id = u.id
)
ON CONFLICT (id) DO NOTHING;

-- 2. Ensure trigger handle_new_user always creates a profile for new signups
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      split_part(COALESCE(NEW.email, ''), '@', 1)
    ),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = CASE
          WHEN trim(COALESCE(public.profiles.full_name, '')) = '' THEN EXCLUDED.full_name
          ELSE public.profiles.full_name
        END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Ensure authenticated users can INSERT and UPDATE their own profile row
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_insert_self ON public.profiles;
CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS profiles_update_self ON public.profiles;
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

-- 4. Clean up any duplicate rows in business_members (keep earliest row) and enforce UNIQUE constraint
DELETE FROM public.business_members bm
USING (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY business_id, user_id ORDER BY created_at ASC, id ASC) AS rn
  FROM public.business_members
) dup
WHERE bm.id = dup.id AND dup.rn > 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.business_members'::regclass
      AND contype = 'u'
      AND pg_get_constraintdef(oid) LIKE '%(business_id, user_id)%'
  ) THEN
    ALTER TABLE public.business_members
      ADD CONSTRAINT business_members_business_id_user_id_key UNIQUE (business_id, user_id);
  END IF;
END $$;
