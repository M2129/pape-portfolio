-- =============================================================================
-- SCRIPT 1 (`001_cms_initial_migration.sql`) : MIGRATION INITIALE DU CMS PORTFOLIO
-- Projet : Portfolio Pape Mamadou Seck DIEYE (React + Vite + Supabase)
--
-- Prérequis déjà présents sur l'instance Supabase :
--   - public.admin_users
--   - public.contact_messages
--   - public.is_admin()
--
-- Politique de réexécution / versionnement :
--   Cette migration est enregistrée sous la version '001_cms_initial_migration'
--   dans public.cms_migrations. Si cette version est déjà enregistrée, le script
--   s'interrompt immédiatement (ROLLBACK complet) afin de ne JAMAIS écraser des
--   objets, politiques RLS ou données ayant évolué après la migration initiale.
--   Lors de la première exécution, toute structure, contrainte, index, bucket ou
--   politique RLS préexistante incompatible interrompt également la transaction.
-- =============================================================================
BEGIN;

-- -----------------------------------------------------------------------------
-- 0. GARDE-FOUS PRÉALABLES (PRÉREQUIS & VERROU DE NON-RÉEXÉCUTION)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_applied_at timestamptz;
BEGIN
  -- 0.1 Empêcher toute réexécution si la migration a déjà été appliquée
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'cms_migrations'
  ) THEN
    EXECUTE 'SELECT applied_at FROM public.cms_migrations WHERE version = ''001_cms_initial_migration'''
      INTO v_applied_at;
    IF v_applied_at IS NOT NULL THEN
      RAISE EXCEPTION
        'Migration 001_cms_initial_migration déjà appliquée le %. Exécution bloquée pour éviter d''écraser des évolutions ultérieures. Utilisez 002_cms_verification.sql pour auditer la base.',
        v_applied_at;
    END IF;
  END IF;

  -- 0.2 Vérifier la présence des prérequis socles
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'is_admin'
      AND p.prokind = 'f'
      AND p.pronargs = 0
  ) THEN
    RAISE EXCEPTION 'Arrêt de la migration : la fonction public.is_admin() sans argument est absente.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'admin_users'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'contact_messages'
  ) THEN
    RAISE EXCEPTION 'Arrêt de la migration : les tables public.admin_users et public.contact_messages doivent exister.';
  END IF;
END;
$$;

-- Table témoin des migrations exécutées
CREATE TABLE IF NOT EXISTS public.cms_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cms_migrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.cms_migrations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.cms_migrations TO authenticated;

-- -----------------------------------------------------------------------------
-- 1. FONCTIONS UTILITAIRES & VALIDATEUR JSONB STRICT `is_valid_cv_custom_sections`
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO authenticated;

-- Validateur JSONB strict pour `cv_settings.custom_sections` :
-- - tableau de 0 à 10 objets
-- - uniquement les 5 clés autorisées : id, title, is_visible, sort_order, items
-- - sort_order entier strict entre -10000 et 10000
-- - id unique au sein du tableau
-- - items : tableau de 1 à 20 chaînes non vides (1 à 300 caractères)
CREATE OR REPLACE FUNCTION public.is_valid_cv_custom_sections(p_sections jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_sec jsonb;
  v_item jsonb;
  v_key text;
  v_num numeric;
  v_ids text[] := '{}'::text[];
  v_id text;
BEGIN
  IF p_sections IS NULL OR jsonb_typeof(p_sections) <> 'array' THEN
    RETURN false;
  END IF;

  IF jsonb_array_length(p_sections) > 10 THEN
    RETURN false;
  END IF;

  FOR v_sec IN SELECT value FROM jsonb_array_elements(p_sections)
  LOOP
    IF jsonb_typeof(v_sec) <> 'object' THEN
      RETURN false;
    END IF;

    FOR v_key IN SELECT jsonb_object_keys(v_sec)
    LOOP
      IF v_key NOT IN ('id', 'title', 'is_visible', 'sort_order', 'items') THEN
        RETURN false;
      END IF;
    END LOOP;

    IF NOT (
      (v_sec ? 'id')
      AND (v_sec ? 'title')
      AND (v_sec ? 'is_visible')
      AND (v_sec ? 'sort_order')
      AND (v_sec ? 'items')
    ) THEN
      RETURN false;
    END IF;

    IF jsonb_typeof(v_sec -> 'id') <> 'string' THEN
      RETURN false;
    END IF;
    v_id := trim(v_sec ->> 'id');
    IF char_length(v_id) NOT BETWEEN 1 AND 60 OR v_id = ANY(v_ids) THEN
      RETURN false;
    END IF;
    v_ids := array_append(v_ids, v_id);

    IF jsonb_typeof(v_sec -> 'title') <> 'string'
       OR char_length(trim(v_sec ->> 'title')) NOT BETWEEN 2 AND 100 THEN
      RETURN false;
    END IF;

    IF jsonb_typeof(v_sec -> 'is_visible') <> 'boolean' THEN
      RETURN false;
    END IF;

    IF jsonb_typeof(v_sec -> 'sort_order') <> 'number' THEN
      RETURN false;
    END IF;
    v_num := (v_sec ->> 'sort_order')::numeric;
    IF (v_num % 1) <> 0 OR v_num < -10000 OR v_num > 10000 THEN
      RETURN false;
    END IF;

    IF jsonb_typeof(v_sec -> 'items') <> 'array'
       OR jsonb_array_length(v_sec -> 'items') NOT BETWEEN 1 AND 20 THEN
      RETURN false;
    END IF;

    FOR v_item IN SELECT value FROM jsonb_array_elements(v_sec -> 'items')
    LOOP
      IF jsonb_typeof(v_item) <> 'string'
         OR char_length(trim(v_item #>> '{}')) NOT BETWEEN 1 AND 300 THEN
        RETURN false;
      END IF;
    END LOOP;
  END LOOP;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.is_valid_cv_custom_sections(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_valid_cv_custom_sections(jsonb) TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. CRÉATION DES 10 TABLES CMS (117 COLONNES AU TOTAL)
-- -----------------------------------------------------------------------------

-- 2.1 `public.media_assets` (11 colonnes, statut initial obligatoire : 'pending_upload')
CREATE TABLE IF NOT EXISTS public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL,
  storage_path text NOT NULL,
  file_name text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL,
  status text NOT NULL DEFAULT 'pending_upload',
  last_error text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT media_assets_bucket_check
    CHECK (bucket_id IN ('portfolio-media', 'portfolio-cv')),
  CONSTRAINT media_assets_storage_path_check
    CHECK (char_length(trim(storage_path)) BETWEEN 3 AND 512 AND storage_path !~ '\.\.'),
  CONSTRAINT media_assets_file_name_check
    CHECK (char_length(trim(file_name)) BETWEEN 1 AND 255),
  CONSTRAINT media_assets_alt_text_check
    CHECK (char_length(alt_text) <= 300),
  CONSTRAINT media_assets_mime_check
    CHECK (
      (bucket_id = 'portfolio-media' AND mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif'))
      OR (bucket_id = 'portfolio-cv' AND mime_type = 'application/pdf')
    ),
  CONSTRAINT media_assets_size_check
    CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  CONSTRAINT media_assets_status_check
    CHECK (status IN ('pending_upload', 'active', 'pending_delete', 'failed')),
  CONSTRAINT media_assets_bucket_path_unique
    UNIQUE (bucket_id, storage_path)
);

-- 2.2 `public.site_profile` (21 colonnes, singleton id = 1)
CREATE TABLE IF NOT EXISTS public.site_profile (
  id integer PRIMARY KEY DEFAULT 1,
  full_name text NOT NULL,
  role_title text NOT NULL,
  hero_eyebrow text NOT NULL,
  tagline text NOT NULL,
  location text NOT NULL,
  hero_code_role text NOT NULL,
  hero_code_city text NOT NULL,
  hero_code_focus text NOT NULL,
  avatar_media_id uuid NULL,
  about_eyebrow text NOT NULL,
  about_title text NOT NULL,
  about_paragraphs jsonb NOT NULL DEFAULT '[]'::jsonb,
  about_stats jsonb NOT NULL DEFAULT '[]'::jsonb,
  about_interests jsonb NOT NULL DEFAULT '[]'::jsonb,
  email text NULL,
  phone text NULL,
  whatsapp text NULL,
  github_url text NULL,
  linkedin_url text NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT site_profile_singleton_check CHECK (id = 1),
  CONSTRAINT site_profile_full_name_check CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  CONSTRAINT site_profile_role_title_check CHECK (char_length(trim(role_title)) BETWEEN 2 AND 120),
  CONSTRAINT site_profile_tagline_check CHECK (char_length(trim(tagline)) BETWEEN 5 AND 300),
  CONSTRAINT site_profile_location_check CHECK (char_length(trim(location)) BETWEEN 2 AND 120),
  CONSTRAINT site_profile_paragraphs_array_check CHECK (jsonb_typeof(about_paragraphs) = 'array'),
  CONSTRAINT site_profile_stats_array_check CHECK (jsonb_typeof(about_stats) = 'array'),
  CONSTRAINT site_profile_interests_array_check CHECK (jsonb_typeof(about_interests) = 'array'),
  CONSTRAINT site_profile_email_check CHECK (email IS NULL OR email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  CONSTRAINT site_profile_phone_check CHECK (phone IS NULL OR phone ~ '^\+?[0-9][0-9\s.-]{6,22}$'),
  CONSTRAINT site_profile_whatsapp_check CHECK (whatsapp IS NULL OR whatsapp ~ '^\d{8,15}$'),
  CONSTRAINT site_profile_github_url_check CHECK (github_url IS NULL OR github_url ~ '^https?://[^\s]+$'),
  CONSTRAINT site_profile_linkedin_url_check CHECK (linkedin_url IS NULL OR linkedin_url ~ '^https?://[^\s]+$'),
  CONSTRAINT site_profile_avatar_media_id_fkey
    FOREIGN KEY (avatar_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL
);

-- 2.3 `public.skill_categories` (7 colonnes)
CREATE TABLE IF NOT EXISTS public.skill_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT skill_categories_slug_key UNIQUE (slug),
  CONSTRAINT skill_categories_slug_check CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 60),
  CONSTRAINT skill_categories_title_check CHECK (char_length(trim(title)) BETWEEN 2 AND 80)
);

-- 2.4 `public.skills` (11 colonnes)
CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL,
  name text NOT NULL,
  icon_key text NULL,
  icon_media_id uuid NULL,
  status text NOT NULL DEFAULT 'active',
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT skills_name_check CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  CONSTRAINT skills_status_check CHECK (status IN ('active', 'learning')),
  CONSTRAINT skills_category_name_unique UNIQUE (category_id, name),
  CONSTRAINT skills_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES public.skill_categories(id) ON DELETE RESTRICT,
  CONSTRAINT skills_icon_media_id_fkey
    FOREIGN KEY (icon_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL
);

-- 2.5 `public.projects` (14 colonnes)
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  technologies text[] NOT NULL DEFAULT '{}',
  status text NULL,
  cover_media_id uuid NULL,
  demo_url text NULL,
  repo_url text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT projects_slug_key UNIQUE (slug),
  CONSTRAINT projects_slug_check CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 100),
  CONSTRAINT projects_name_check CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  CONSTRAINT projects_description_check CHECK (char_length(trim(description)) BETWEEN 10 AND 1200),
  CONSTRAINT projects_status_check CHECK (status IS NULL OR status IN ('En cours', 'Terminé', 'Prototype', 'En pause')),
  CONSTRAINT projects_demo_url_check CHECK (demo_url IS NULL OR demo_url ~ '^https?://[^\s]+$'),
  CONSTRAINT projects_repo_url_check CHECK (repo_url IS NULL OR repo_url ~ '^https?://[^\s]+$'),
  CONSTRAINT projects_cover_media_id_fkey
    FOREIGN KEY (cover_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL
);

-- 2.6 `public.educations` (12 colonnes)
CREATE TABLE IF NOT EXISTS public.educations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  institution text NOT NULL,
  location text NULL,
  duration_label text NULL,
  period_label text NULL,
  description text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT educations_title_check CHECK (char_length(trim(title)) BETWEEN 2 AND 140),
  CONSTRAINT educations_institution_check CHECK (char_length(trim(institution)) BETWEEN 2 AND 160),
  CONSTRAINT educations_description_check CHECK (description IS NULL OR char_length(description) <= 1000)
);

-- 2.7 `public.experiences` (14 colonnes)
CREATE TABLE IF NOT EXISTS public.experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_title text NOT NULL,
  organization text NOT NULL,
  location text NULL,
  duration_label text NULL,
  period_label text NULL,
  is_current boolean NOT NULL DEFAULT false,
  description text NULL,
  highlights text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT experiences_role_title_check CHECK (char_length(trim(role_title)) BETWEEN 2 AND 140),
  CONSTRAINT experiences_organization_check CHECK (char_length(trim(organization)) BETWEEN 2 AND 160),
  CONSTRAINT experiences_description_check CHECK (description IS NULL OR char_length(description) <= 1000)
);

-- 2.8 `public.certifications` (11 colonnes)
CREATE TABLE IF NOT EXISTS public.certifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  issuer text NOT NULL,
  issue_date_label text NULL,
  credential_id text NULL,
  credential_url text NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT certifications_name_check CHECK (char_length(trim(name)) BETWEEN 2 AND 140),
  CONSTRAINT certifications_issuer_check CHECK (char_length(trim(issuer)) BETWEEN 2 AND 140),
  CONSTRAINT certifications_url_check CHECK (credential_url IS NULL OR credential_url ~ '^https?://[^\s]+$')
);

-- 2.9 `public.languages` (8 colonnes)
CREATE TABLE IF NOT EXISTS public.languages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  level_label text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  show_on_cv boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT languages_name_key UNIQUE (name),
  CONSTRAINT languages_name_check CHECK (char_length(trim(name)) BETWEEN 2 AND 60),
  CONSTRAINT languages_level_check CHECK (char_length(trim(level_label)) BETWEEN 2 AND 80)
);

-- 2.10 `public.cv_settings` (8 colonnes, singleton id = 1)
CREATE TABLE IF NOT EXISTS public.cv_settings (
  id integer PRIMARY KEY DEFAULT 1,
  headline text NULL,
  summary text NULL,
  show_structured_cv boolean NOT NULL DEFAULT true,
  show_pdf_download boolean NOT NULL DEFAULT true,
  pdf_media_id uuid NULL,
  custom_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT cv_settings_singleton_check CHECK (id = 1),
  CONSTRAINT cv_settings_headline_check CHECK (headline IS NULL OR char_length(trim(headline)) BETWEEN 2 AND 140),
  CONSTRAINT cv_settings_summary_check CHECK (summary IS NULL OR char_length(trim(summary)) <= 1500),
  CONSTRAINT cv_settings_custom_sections_check CHECK (public.is_valid_cv_custom_sections(custom_sections)),
  CONSTRAINT cv_settings_pdf_media_id_fkey
    FOREIGN KEY (pdf_media_id) REFERENCES public.media_assets(id) ON DELETE SET NULL
);

-- -----------------------------------------------------------------------------
-- 3. VÉRIFICATION STRUCTURELLE EXHAUSTIVE DES 117 COLONNES, CONTRAINTES & 5 CLÉS ÉTRANGÈRES
-- Empêche toute continuation silencieuse si une table préexistante diverge du schéma attendu.
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_missing_cols text;
  v_extra_cols text;
  v_missing_constraints text;
  v_bad_fks text;
  v_invalid_media_refs bigint;
BEGIN
  WITH expected_cols(tbl, col, udt, nullable) AS (
    VALUES
      -- media_assets (11)
      ('media_assets','id','uuid','NO'),('media_assets','bucket_id','text','NO'),('media_assets','storage_path','text','NO'),
      ('media_assets','file_name','text','NO'),('media_assets','alt_text','text','NO'),('media_assets','mime_type','text','NO'),
      ('media_assets','size_bytes','int8','NO'),('media_assets','status','text','NO'),('media_assets','last_error','text','YES'),
      ('media_assets','created_at','timestamptz','NO'),('media_assets','updated_at','timestamptz','NO'),
      -- site_profile (21)
      ('site_profile','id','int4','NO'),('site_profile','full_name','text','NO'),('site_profile','role_title','text','NO'),
      ('site_profile','hero_eyebrow','text','NO'),('site_profile','tagline','text','NO'),('site_profile','location','text','NO'),
      ('site_profile','hero_code_role','text','NO'),('site_profile','hero_code_city','text','NO'),('site_profile','hero_code_focus','text','NO'),
      ('site_profile','avatar_media_id','uuid','YES'),('site_profile','about_eyebrow','text','NO'),('site_profile','about_title','text','NO'),
      ('site_profile','about_paragraphs','jsonb','NO'),('site_profile','about_stats','jsonb','NO'),('site_profile','about_interests','jsonb','NO'),
      ('site_profile','email','text','YES'),('site_profile','phone','text','YES'),('site_profile','whatsapp','text','YES'),
      ('site_profile','github_url','text','YES'),('site_profile','linkedin_url','text','YES'),('site_profile','updated_at','timestamptz','NO'),
      -- skill_categories (7)
      ('skill_categories','id','uuid','NO'),('skill_categories','slug','text','NO'),('skill_categories','title','text','NO'),
      ('skill_categories','sort_order','int4','NO'),('skill_categories','is_visible','bool','NO'),('skill_categories','created_at','timestamptz','NO'),
      ('skill_categories','updated_at','timestamptz','NO'),
      -- skills (11)
      ('skills','id','uuid','NO'),('skills','category_id','uuid','NO'),('skills','name','text','NO'),
      ('skills','icon_key','text','YES'),('skills','icon_media_id','uuid','YES'),('skills','status','text','NO'),
      ('skills','sort_order','int4','NO'),('skills','is_visible','bool','NO'),('skills','show_on_cv','bool','NO'),
      ('skills','created_at','timestamptz','NO'),('skills','updated_at','timestamptz','NO'),
      -- projects (14)
      ('projects','id','uuid','NO'),('projects','slug','text','NO'),('projects','name','text','NO'),
      ('projects','description','text','NO'),('projects','technologies','_text','NO'),('projects','status','text','YES'),
      ('projects','cover_media_id','uuid','YES'),('projects','demo_url','text','YES'),('projects','repo_url','text','YES'),
      ('projects','sort_order','int4','NO'),('projects','is_visible','bool','NO'),('projects','show_on_cv','bool','NO'),
      ('projects','created_at','timestamptz','NO'),('projects','updated_at','timestamptz','NO'),
      -- educations (12)
      ('educations','id','uuid','NO'),('educations','title','text','NO'),('educations','institution','text','NO'),
      ('educations','location','text','YES'),('educations','duration_label','text','YES'),('educations','period_label','text','YES'),
      ('educations','description','text','YES'),('educations','sort_order','int4','NO'),('educations','is_visible','bool','NO'),
      ('educations','show_on_cv','bool','NO'),('educations','created_at','timestamptz','NO'),('educations','updated_at','timestamptz','NO'),
      -- experiences (14)
      ('experiences','id','uuid','NO'),('experiences','role_title','text','NO'),('experiences','organization','text','NO'),
      ('experiences','location','text','YES'),('experiences','duration_label','text','YES'),('experiences','period_label','text','YES'),
      ('experiences','is_current','bool','NO'),('experiences','description','text','YES'),('experiences','highlights','_text','NO'),
      ('experiences','sort_order','int4','NO'),('experiences','is_visible','bool','NO'),('experiences','show_on_cv','bool','NO'),
      ('experiences','created_at','timestamptz','NO'),('experiences','updated_at','timestamptz','NO'),
      -- certifications (11)
      ('certifications','id','uuid','NO'),('certifications','name','text','NO'),('certifications','issuer','text','NO'),
      ('certifications','issue_date_label','text','YES'),('certifications','credential_id','text','YES'),('certifications','credential_url','text','YES'),
      ('certifications','sort_order','int4','NO'),('certifications','is_visible','bool','NO'),('certifications','show_on_cv','bool','NO'),
      ('certifications','created_at','timestamptz','NO'),('certifications','updated_at','timestamptz','NO'),
      -- languages (8)
      ('languages','id','uuid','NO'),('languages','name','text','NO'),('languages','level_label','text','NO'),
      ('languages','sort_order','int4','NO'),('languages','is_visible','bool','NO'),('languages','show_on_cv','bool','NO'),
      ('languages','created_at','timestamptz','NO'),('languages','updated_at','timestamptz','NO'),
      -- cv_settings (8)
      ('cv_settings','id','int4','NO'),('cv_settings','headline','text','YES'),('cv_settings','summary','text','YES'),
      ('cv_settings','show_structured_cv','bool','NO'),('cv_settings','show_pdf_download','bool','NO'),('cv_settings','pdf_media_id','uuid','YES'),
      ('cv_settings','custom_sections','jsonb','NO'),('cv_settings','updated_at','timestamptz','NO')
  )
  SELECT
    string_agg(e.tbl || '.' || e.col || ' (attendu: ' || e.udt || ', nullable=' || e.nullable || ')', ', ')
  INTO v_missing_cols
  FROM expected_cols e
  LEFT JOIN information_schema.columns c
    ON c.table_schema = 'public'
   AND c.table_name = e.tbl
   AND c.column_name = e.col
   AND c.udt_name = e.udt
   AND c.is_nullable = e.nullable
  WHERE c.column_name IS NULL;

  IF v_missing_cols IS NOT NULL THEN
    RAISE EXCEPTION 'Structure préexistante incompatible — colonnes manquantes, type ou nullabilité incorrects : %', v_missing_cols;
  END IF;

  SELECT string_agg(c.table_name || '.' || c.column_name, ', ')
  INTO v_extra_cols
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
    AND c.table_name IN (
      'media_assets','site_profile','skill_categories','skills','projects',
      'educations','experiences','certifications','languages','cv_settings'
    )
    AND (c.table_name, c.column_name) NOT IN (
      ('media_assets','id'),('media_assets','bucket_id'),('media_assets','storage_path'),('media_assets','file_name'),('media_assets','alt_text'),('media_assets','mime_type'),('media_assets','size_bytes'),('media_assets','status'),('media_assets','last_error'),('media_assets','created_at'),('media_assets','updated_at'),
      ('site_profile','id'),('site_profile','full_name'),('site_profile','role_title'),('site_profile','hero_eyebrow'),('site_profile','tagline'),('site_profile','location'),('site_profile','hero_code_role'),('site_profile','hero_code_city'),('site_profile','hero_code_focus'),('site_profile','avatar_media_id'),('site_profile','about_eyebrow'),('site_profile','about_title'),('site_profile','about_paragraphs'),('site_profile','about_stats'),('site_profile','about_interests'),('site_profile','email'),('site_profile','phone'),('site_profile','whatsapp'),('site_profile','github_url'),('site_profile','linkedin_url'),('site_profile','updated_at'),
      ('skill_categories','id'),('skill_categories','slug'),('skill_categories','title'),('skill_categories','sort_order'),('skill_categories','is_visible'),('skill_categories','created_at'),('skill_categories','updated_at'),
      ('skills','id'),('skills','category_id'),('skills','name'),('skills','icon_key'),('skills','icon_media_id'),('skills','status'),('skills','sort_order'),('skills','is_visible'),('skills','show_on_cv'),('skills','created_at'),('skills','updated_at'),
      ('projects','id'),('projects','slug'),('projects','name'),('projects','description'),('projects','technologies'),('projects','status'),('projects','cover_media_id'),('projects','demo_url'),('projects','repo_url'),('projects','sort_order'),('projects','is_visible'),('projects','show_on_cv'),('projects','created_at'),('projects','updated_at'),
      ('educations','id'),('educations','title'),('educations','institution'),('educations','location'),('educations','duration_label'),('educations','period_label'),('educations','description'),('educations','sort_order'),('educations','is_visible'),('educations','show_on_cv'),('educations','created_at'),('educations','updated_at'),
      ('experiences','id'),('experiences','role_title'),('experiences','organization'),('experiences','location'),('experiences','duration_label'),('experiences','period_label'),('experiences','is_current'),('experiences','description'),('experiences','highlights'),('experiences','sort_order'),('experiences','is_visible'),('experiences','show_on_cv'),('experiences','created_at'),('experiences','updated_at'),
      ('certifications','id'),('certifications','name'),('certifications','issuer'),('certifications','issue_date_label'),('certifications','credential_id'),('certifications','credential_url'),('certifications','sort_order'),('certifications','is_visible'),('certifications','show_on_cv'),('certifications','created_at'),('certifications','updated_at'),
      ('languages','id'),('languages','name'),('languages','level_label'),('languages','sort_order'),('languages','is_visible'),('languages','show_on_cv'),('languages','created_at'),('languages','updated_at'),
      ('cv_settings','id'),('cv_settings','headline'),('cv_settings','summary'),('cv_settings','show_structured_cv'),('cv_settings','show_pdf_download'),('cv_settings','pdf_media_id'),('cv_settings','custom_sections'),('cv_settings','updated_at')
    );

  IF v_extra_cols IS NOT NULL THEN
    RAISE EXCEPTION 'Structure préexistante incompatible — colonnes surnuméraires détectées : %', v_extra_cols;
  END IF;

  -- Vérifier les 50 contraintes CHECK et UNIQUE nommées
  WITH expected_con(tbl, con_name, con_type) AS (
    VALUES
      ('media_assets','media_assets_bucket_check','c'),('media_assets','media_assets_storage_path_check','c'),
      ('media_assets','media_assets_file_name_check','c'),('media_assets','media_assets_alt_text_check','c'),
      ('media_assets','media_assets_mime_check','c'),('media_assets','media_assets_size_check','c'),
      ('media_assets','media_assets_status_check','c'),('media_assets','media_assets_bucket_path_unique','u'),
      ('site_profile','site_profile_singleton_check','c'),('site_profile','site_profile_full_name_check','c'),
      ('site_profile','site_profile_role_title_check','c'),('site_profile','site_profile_tagline_check','c'),
      ('site_profile','site_profile_location_check','c'),('site_profile','site_profile_paragraphs_array_check','c'),
      ('site_profile','site_profile_stats_array_check','c'),('site_profile','site_profile_interests_array_check','c'),
      ('site_profile','site_profile_email_check','c'),('site_profile','site_profile_phone_check','c'),
      ('site_profile','site_profile_whatsapp_check','c'),('site_profile','site_profile_github_url_check','c'),
      ('site_profile','site_profile_linkedin_url_check','c'),
      ('skill_categories','skill_categories_slug_key','u'),('skill_categories','skill_categories_slug_check','c'),
      ('skill_categories','skill_categories_title_check','c'),
      ('skills','skills_name_check','c'),('skills','skills_status_check','c'),('skills','skills_category_name_unique','u'),
      ('projects','projects_slug_key','u'),('projects','projects_slug_check','c'),('projects','projects_name_check','c'),
      ('projects','projects_description_check','c'),('projects','projects_status_check','c'),
      ('projects','projects_demo_url_check','c'),('projects','projects_repo_url_check','c'),
      ('educations','educations_title_check','c'),('educations','educations_institution_check','c'),
      ('educations','educations_description_check','c'),
      ('experiences','experiences_role_title_check','c'),('experiences','experiences_organization_check','c'),
      ('experiences','experiences_description_check','c'),
      ('certifications','certifications_name_check','c'),('certifications','certifications_issuer_check','c'),
      ('certifications','certifications_url_check','c'),
      ('languages','languages_name_key','u'),('languages','languages_name_check','c'),('languages','languages_level_check','c'),
      ('cv_settings','cv_settings_singleton_check','c'),('cv_settings','cv_settings_headline_check','c'),
      ('cv_settings','cv_settings_summary_check','c'),('cv_settings','cv_settings_custom_sections_check','c')
  )
  SELECT string_agg(e.tbl || '.' || e.con_name, ', ')
  INTO v_missing_constraints
  FROM expected_con e
  LEFT JOIN pg_catalog.pg_constraint pc
    ON pc.connamespace = 'public'::regnamespace
   AND pc.conrelid = ('public.' || e.tbl)::regclass
   AND pc.conname = e.con_name
   AND pc.contype = e.con_type
   AND pc.convalidated = true
  WHERE pc.oid IS NULL;

  IF v_missing_constraints IS NOT NULL THEN
    RAISE EXCEPTION 'Contraintes manquantes ou non validées sur des tables préexistantes : %', v_missing_constraints;
  END IF;

  -- Vérifier les 5 clés étrangères et leur règle ON DELETE ('r' = RESTRICT, 'n' = SET NULL)
  WITH expected_fk(tbl, con_name, ref_tbl, del_action) AS (
    VALUES
      ('site_profile', 'site_profile_avatar_media_id_fkey', 'media_assets',     'n'),
      ('skills',       'skills_category_id_fkey',           'skill_categories', 'r'),
      ('skills',       'skills_icon_media_id_fkey',         'media_assets',     'n'),
      ('projects',     'projects_cover_media_id_fkey',      'media_assets',     'n'),
      ('cv_settings',  'cv_settings_pdf_media_id_fkey',     'media_assets',     'n')
  )
  SELECT string_agg(e.tbl || '.' || e.con_name, ', ')
  INTO v_bad_fks
  FROM expected_fk e
  LEFT JOIN pg_catalog.pg_constraint pc
    ON pc.connamespace = 'public'::regnamespace
   AND pc.conrelid = ('public.' || e.tbl)::regclass
   AND pc.conname = e.con_name
   AND pc.contype = 'f'
   AND pc.confrelid = ('public.' || e.ref_tbl)::regclass
   AND pc.confdeltype = e.del_action
   AND pc.convalidated = true
  WHERE pc.oid IS NULL;

  IF v_bad_fks IS NOT NULL THEN
    RAISE EXCEPTION 'Clés étrangères absentes ou règle ON DELETE incompatible : %', v_bad_fks;
  END IF;

  -- Vérifier qu'aucune ligne préexistante ne viole la compatibilité bucket/MIME/statut des médias
  SELECT (
    (SELECT COUNT(*) FROM public.site_profile sp JOIN public.media_assets ma ON ma.id = sp.avatar_media_id
      WHERE ma.bucket_id <> 'portfolio-media' OR ma.mime_type NOT IN ('image/jpeg','image/png','image/webp','image/avif') OR ma.status <> 'active')
    +
    (SELECT COUNT(*) FROM public.skills sk JOIN public.media_assets ma ON ma.id = sk.icon_media_id
      WHERE ma.bucket_id <> 'portfolio-media' OR ma.mime_type NOT IN ('image/jpeg','image/png','image/webp','image/avif') OR ma.status <> 'active')
    +
    (SELECT COUNT(*) FROM public.projects pr JOIN public.media_assets ma ON ma.id = pr.cover_media_id
      WHERE ma.bucket_id <> 'portfolio-media' OR ma.mime_type NOT IN ('image/jpeg','image/png','image/webp','image/avif') OR ma.status <> 'active')
    +
    (SELECT COUNT(*) FROM public.cv_settings cv JOIN public.media_assets ma ON ma.id = cv.pdf_media_id
      WHERE ma.bucket_id <> 'portfolio-cv' OR ma.mime_type <> 'application/pdf' OR ma.status <> 'active')
  ) INTO v_invalid_media_refs;

  IF v_invalid_media_refs > 0 THEN
    RAISE EXCEPTION 'Données préexistantes incompatibles : % association(s) média violent bucket/MIME/statut.', v_invalid_media_refs;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. INDEX CMS (8 INDEX MÉTIER + 2 INDEX FK MÉDIA) & VÉRIFICATION STRUCTURELLE
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_media_assets_bucket_status_created
  ON public.media_assets (bucket_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_skill_categories_visible_sort
  ON public.skill_categories (is_visible, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_skills_category_visible_sort
  ON public.skills (category_id, is_visible, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_skills_icon_media_id
  ON public.skills (icon_media_id);
CREATE INDEX IF NOT EXISTS idx_projects_visible_sort
  ON public.projects (is_visible, sort_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_cover_media_id
  ON public.projects (cover_media_id);
CREATE INDEX IF NOT EXISTS idx_educations_visible_sort
  ON public.educations (is_visible, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_experiences_visible_sort
  ON public.experiences (is_visible, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_certifications_visible_sort
  ON public.certifications (is_visible, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_languages_visible_sort
  ON public.languages (is_visible, sort_order ASC);

-- Vérification structurelle des 10 index attendus via `pg_index`
DO $$
DECLARE
  v_bad_idx text;
BEGIN
  WITH expected_idx(tbl_name, idx_name, expected_cols, expected_dirs) AS (
    VALUES
      ('media_assets',     'idx_media_assets_bucket_status_created', ARRAY['bucket_id','status','created_at']::text[],       ARRAY['ASC','ASC','DESC']::text[]),
      ('skill_categories', 'idx_skill_categories_visible_sort',      ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
      ('skills',           'idx_skills_category_visible_sort',       ARRAY['category_id','is_visible','sort_order']::text[], ARRAY['ASC','ASC','ASC']::text[]),
      ('skills',           'idx_skills_icon_media_id',               ARRAY['icon_media_id']::text[],                         ARRAY['ASC']::text[]),
      ('projects',         'idx_projects_visible_sort',              ARRAY['is_visible','sort_order','created_at']::text[],  ARRAY['ASC','ASC','DESC']::text[]),
      ('projects',         'idx_projects_cover_media_id',            ARRAY['cover_media_id']::text[],                        ARRAY['ASC']::text[]),
      ('educations',       'idx_educations_visible_sort',            ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
      ('experiences',      'idx_experiences_visible_sort',           ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
      ('certifications',   'idx_certifications_visible_sort',        ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
      ('languages',        'idx_languages_visible_sort',             ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[])
  ),
  actual_idx AS (
    SELECT
      t.relname AS tbl_name,
      i.relname AS idx_name,
      am.amname AS am_name,
      ix.indisvalid,
      ix.indisready,
      (ix.indpred IS NOT NULL) AS is_partial,
      (ix.indexprs IS NOT NULL) AS has_exprs,
      (SELECT array_agg(a.attname::text ORDER BY k.ord)
       FROM generate_series(1, ix.indnkeyatts) AS k(ord)
       LEFT JOIN pg_catalog.pg_attribute a ON a.attrelid = t.oid AND a.attnum = ix.indkey[k.ord - 1]) AS cols,
      (SELECT array_agg(CASE WHEN (ix.indoption[k.ord - 1] & 1) = 1 THEN 'DESC' ELSE 'ASC' END ORDER BY k.ord)
       FROM generate_series(1, ix.indnkeyatts) AS k(ord)) AS dirs
    FROM pg_catalog.pg_index ix
    JOIN pg_catalog.pg_class t ON t.oid = ix.indrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = t.relnamespace AND n.nspname = 'public'
    JOIN pg_catalog.pg_class i ON i.oid = ix.indexrelid
    JOIN pg_catalog.pg_am am ON am.oid = i.relam
  )
  SELECT string_agg(e.idx_name, ', ')
  INTO v_bad_idx
  FROM expected_idx e
  LEFT JOIN actual_idx a
    ON a.tbl_name = e.tbl_name
   AND a.idx_name = e.idx_name
   AND a.am_name = 'btree'
   AND a.indisvalid
   AND a.indisready
   AND NOT a.is_partial
   AND NOT a.has_exprs
   AND a.cols = e.expected_cols
   AND a.dirs = e.expected_dirs
  WHERE a.idx_name IS NULL;

  IF v_bad_idx IS NOT NULL THEN
    RAISE EXCEPTION 'Index préexistant incompatible ou invalide : %', v_bad_idx;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. FONCTIONS DE SÉCURITÉ `SECURITY DEFINER` (AVEC `search_path` DURCI `..., pg_temp`)
-- Note : Toutes les fonctions lisant des colonnes protégées de `media_assets` (`status`)
-- ou la table `cv_settings` (interdite en SELECT direct à `anon`) sont `SECURITY DEFINER`
-- avec un `search_path` explicitement durci se terminant par `pg_temp`.
-- -----------------------------------------------------------------------------

-- 5.1 Helper RLS : détermine si un média `p_media_id` est actif et rattaché à un contenu public visible.
-- Évite que la politique RLS `media_assets_select` ne lise directement `cv_settings` sous le rôle `anon`
-- (ce qui provoquerait une erreur 42501 permission denied for table cv_settings).
CREATE OR REPLACE FUNCTION public.is_publicly_visible_media(p_media_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.media_assets ma
    WHERE ma.id = p_media_id
      AND ma.status = 'active'
      AND (
        EXISTS (SELECT 1 FROM public.site_profile sp WHERE sp.avatar_media_id = ma.id)
        OR EXISTS (SELECT 1 FROM public.projects p WHERE p.cover_media_id = ma.id AND p.is_visible = true)
        OR EXISTS (
          SELECT 1
          FROM public.skills s
          JOIN public.skill_categories sc ON sc.id = s.category_id
          WHERE s.icon_media_id = ma.id
            AND s.is_visible = true
            AND sc.is_visible = true
        )
        OR EXISTS (
          SELECT 1
          FROM public.cv_settings cv
          WHERE cv.id = 1
            AND cv.pdf_media_id = ma.id
            AND cv.show_pdf_download = true
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_publicly_visible_media(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_publicly_visible_media(uuid) TO anon, authenticated;

-- 5.2 Helper RLS Storage (CV privé) : vérifie si l'objet demandé dans `portfolio-cv` correspond
-- au PDF actif de `cv_settings` avec `show_pdf_download = true`.
-- Évite que la politique `storage.objects` n'échoue par manque de SELECT sur `cv_settings` ou `media_assets.status`.
CREATE OR REPLACE FUNCTION public.is_active_public_cv_object(p_bucket_id text, p_object_name text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT
    p_bucket_id = 'portfolio-cv'
    AND EXISTS (
      SELECT 1
      FROM public.cv_settings cv
      JOIN public.media_assets ma ON ma.id = cv.pdf_media_id
      WHERE cv.id = 1
        AND cv.show_pdf_download = true
        AND ma.status = 'active'
        AND ma.bucket_id = 'portfolio-cv'
        AND ma.storage_path = p_object_name
    );
$$;

REVOKE ALL ON FUNCTION public.is_active_public_cv_object(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_public_cv_object(text, text) TO anon, authenticated;

-- 5.3 Helper RLS Storage (Protection contre la suppression arbitraire d'un fichier encore utilisé) :
-- Autorise l'administrateur à supprimer un objet dans Storage UNIQUEMENT s'il s'agit :
--   - d'un véritable orphelin Storage (aucune ligne correspondante dans `media_assets`), OU
--   - d'un média en statut 'pending_upload', 'failed' ou 'pending_delete' ayant usage_count = 0.
CREATE OR REPLACE FUNCTION public.can_delete_storage_object(p_bucket_id text, p_object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_media_id uuid;
  v_status text;
  v_usage_count bigint;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN false;
  END IF;

  IF p_bucket_id NOT IN ('portfolio-media', 'portfolio-cv') THEN
    RETURN false;
  END IF;

  SELECT ma.id, ma.status
  INTO v_media_id, v_status
  FROM public.media_assets ma
  WHERE ma.bucket_id = p_bucket_id
    AND ma.storage_path = p_object_name;

  -- Orphelin Storage pur (aucune ligne en base) : suppression autorisée pour réconciliation admin
  IF v_media_id IS NULL THEN
    RETURN true;
  END IF;

  -- Un média encore 'active' ne peut pas être supprimé arbitrairement dans Storage
  IF v_status NOT IN ('pending_upload', 'failed', 'pending_delete') THEN
    RETURN false;
  END IF;

  SELECT (
    (SELECT COUNT(*) FROM public.site_profile WHERE avatar_media_id = v_media_id) +
    (SELECT COUNT(*) FROM public.skills WHERE icon_media_id = v_media_id) +
    (SELECT COUNT(*) FROM public.projects WHERE cover_media_id = v_media_id) +
    (SELECT COUNT(*) FROM public.cv_settings WHERE pdf_media_id = v_media_id)
  ) INTO v_usage_count;

  RETURN (v_usage_count = 0);
END;
$$;

REVOKE ALL ON FUNCTION public.can_delete_storage_object(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_delete_storage_object(text, text) TO authenticated;

-- 5.4 Trigger : Machine à états stricte de `media_assets.status`
CREATE OR REPLACE FUNCTION public.enforce_media_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, storage, pg_temp
AS $$
DECLARE
  v_object_exists boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending_upload' THEN
      RAISE EXCEPTION 'Création de média refusée : le statut initial doit obligatoirement être "pending_upload" (reçu: "%").',
        NEW.status
        USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.bucket_id <> OLD.bucket_id OR NEW.storage_path <> OLD.storage_path THEN
    RAISE EXCEPTION 'Modification de bucket_id ou storage_path interdite sur un média existant.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  IF OLD.status = 'pending_upload' AND NEW.status = 'active' THEN
    SELECT EXISTS (
      SELECT 1
      FROM storage.objects so
      WHERE so.bucket_id = NEW.bucket_id
        AND so.name = NEW.storage_path
    ) INTO v_object_exists;

    IF NOT v_object_exists THEN
      RAISE EXCEPTION 'Activation refusée : le fichier "%" est introuvable dans le bucket Storage "%".',
        NEW.storage_path, NEW.bucket_id
        USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  ELSIF OLD.status = 'pending_upload' AND NEW.status IN ('failed', 'pending_delete') THEN
    RETURN NEW;
  ELSIF OLD.status = 'failed' AND NEW.status IN ('pending_upload', 'pending_delete') THEN
    RETURN NEW;
  ELSIF OLD.status = 'active' AND NEW.status = 'pending_delete' THEN
    RETURN NEW;
  ELSE
    RAISE EXCEPTION 'Transition de statut média interdite : "%" -> "%".',
      OLD.status, NEW.status
      USING ERRCODE = '23514';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_media_status_transition() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enforce_media_status_transition() TO authenticated;

-- 5.5 Trigger : Compatibilité stricte (bucket + MIME + statut active)
-- SECURITY DEFINER obligatoire car la fonction lit `media_assets.status` (non accordée en SELECT direct à `authenticated`).
CREATE OR REPLACE FUNCTION public.enforce_media_bucket_compatibility()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_media_id uuid;
  v_expected_bucket text := TG_ARGV[0];
  v_col_name text := TG_ARGV[1];
  v_actual_bucket text;
  v_actual_mime text;
  v_actual_status text;
BEGIN
  EXECUTE format('SELECT ($1).%I', v_col_name) INTO v_media_id USING NEW;

  IF v_media_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT bucket_id, mime_type, status
  INTO v_actual_bucket, v_actual_mime, v_actual_status
  FROM public.media_assets
  WHERE id = v_media_id;

  IF v_actual_bucket IS NULL THEN
    RAISE EXCEPTION 'Le média % est introuvable dans media_assets.', v_media_id
      USING ERRCODE = '23503';
  END IF;

  IF v_actual_bucket <> v_expected_bucket THEN
    RAISE EXCEPTION 'Association média incompatible sur %.% : bucket attendu "%", reçu "%".',
      TG_TABLE_NAME, v_col_name, v_expected_bucket, v_actual_bucket
      USING ERRCODE = '23514';
  END IF;

  IF v_expected_bucket = 'portfolio-media'
     AND v_actual_mime NOT IN ('image/jpeg', 'image/png', 'image/webp', 'image/avif') THEN
    RAISE EXCEPTION 'Type MIME image incompatible sur %.% : reçu "%".',
      TG_TABLE_NAME, v_col_name, v_actual_mime
      USING ERRCODE = '23514';
  END IF;

  IF v_expected_bucket = 'portfolio-cv'
     AND v_actual_mime <> 'application/pdf' THEN
    RAISE EXCEPTION 'Type MIME PDF incompatible sur %.% : reçu "%".',
      TG_TABLE_NAME, v_col_name, v_actual_mime
      USING ERRCODE = '23514';
  END IF;

  IF v_actual_status <> 'active' THEN
    RAISE EXCEPTION 'Le média % doit avoir le statut "active" avant d''être associé (statut actuel: "%").',
      v_media_id, v_actual_status
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_media_bucket_compatibility() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enforce_media_bucket_compatibility() TO authenticated;

-- 5.6 Trigger : Interdiction de passer en `pending_delete` ou de supprimer un média si `usage_count > 0`
-- SECURITY DEFINER obligatoire pour vérifier toutes les tables clientes de façon fiable.
CREATE OR REPLACE FUNCTION public.enforce_media_not_in_use()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_target_id uuid;
  v_usage_count bigint;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_target_id := OLD.id;
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'pending_delete' AND OLD.status <> 'pending_delete' THEN
    v_target_id := NEW.id;
  ELSE
    RETURN NEW;
  END IF;

  SELECT (
    (SELECT COUNT(*) FROM public.site_profile WHERE avatar_media_id = v_target_id) +
    (SELECT COUNT(*) FROM public.skills WHERE icon_media_id = v_target_id) +
    (SELECT COUNT(*) FROM public.projects WHERE cover_media_id = v_target_id) +
    (SELECT COUNT(*) FROM public.cv_settings WHERE pdf_media_id = v_target_id)
  ) INTO v_usage_count;

  IF v_usage_count > 0 THEN
    RAISE EXCEPTION 'Suppression refusée : ce média est encore utilisé par % élément(s). Détachez les références avant de le supprimer.',
      v_usage_count
      USING ERRCODE = '23503';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_media_not_in_use() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enforce_media_not_in_use() TO authenticated;

-- -----------------------------------------------------------------------------
-- 6. ATTACHEMENT DES 16 TRIGGERS MÉTIER & VÉRIFICATION DE LEUR ÉTAT
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_media_assets_updated_at ON public.media_assets;
CREATE TRIGGER trg_media_assets_updated_at BEFORE UPDATE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_media_assets_status_transition ON public.media_assets;
CREATE TRIGGER trg_media_assets_status_transition BEFORE INSERT OR UPDATE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_status_transition();

DROP TRIGGER IF EXISTS trg_media_assets_not_in_use ON public.media_assets;
CREATE TRIGGER trg_media_assets_not_in_use BEFORE UPDATE OR DELETE ON public.media_assets
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_not_in_use();

DROP TRIGGER IF EXISTS trg_site_profile_updated_at ON public.site_profile;
CREATE TRIGGER trg_site_profile_updated_at BEFORE UPDATE ON public.site_profile
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_profile_media_compat ON public.site_profile;
CREATE TRIGGER trg_site_profile_media_compat BEFORE INSERT OR UPDATE OF avatar_media_id ON public.site_profile
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_bucket_compatibility('portfolio-media', 'avatar_media_id');

DROP TRIGGER IF EXISTS trg_skill_categories_updated_at ON public.skill_categories;
CREATE TRIGGER trg_skill_categories_updated_at BEFORE UPDATE ON public.skill_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_skills_updated_at ON public.skills;
CREATE TRIGGER trg_skills_updated_at BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_skills_media_compat ON public.skills;
CREATE TRIGGER trg_skills_media_compat BEFORE INSERT OR UPDATE OF icon_media_id ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_bucket_compatibility('portfolio-media', 'icon_media_id');

DROP TRIGGER IF EXISTS trg_projects_updated_at ON public.projects;
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_media_compat ON public.projects;
CREATE TRIGGER trg_projects_media_compat BEFORE INSERT OR UPDATE OF cover_media_id ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_bucket_compatibility('portfolio-media', 'cover_media_id');

DROP TRIGGER IF EXISTS trg_educations_updated_at ON public.educations;
CREATE TRIGGER trg_educations_updated_at BEFORE UPDATE ON public.educations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_experiences_updated_at ON public.experiences;
CREATE TRIGGER trg_experiences_updated_at BEFORE UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_certifications_updated_at ON public.certifications;
CREATE TRIGGER trg_certifications_updated_at BEFORE UPDATE ON public.certifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_languages_updated_at ON public.languages;
CREATE TRIGGER trg_languages_updated_at BEFORE UPDATE ON public.languages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_cv_settings_updated_at ON public.cv_settings;
CREATE TRIGGER trg_cv_settings_updated_at BEFORE UPDATE ON public.cv_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_cv_settings_media_compat ON public.cv_settings;
CREATE TRIGGER trg_cv_settings_media_compat BEFORE INSERT OR UPDATE OF pdf_media_id ON public.cv_settings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_media_bucket_compatibility('portfolio-cv', 'pdf_media_id');

-- -----------------------------------------------------------------------------
-- 7. FONCTIONS RPC PUBLIQUES & ADMIN (`SECURITY DEFINER`, `search_path` DURCI)
-- -----------------------------------------------------------------------------

-- 7.1 Lecture publique filtrée de `cv_settings` (0 argument)
CREATE OR REPLACE FUNCTION public.get_public_cv_settings()
RETURNS TABLE (
  headline text,
  summary text,
  show_structured_cv boolean,
  show_pdf_download boolean,
  pdf_media_id uuid,
  custom_sections jsonb,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT
    CASE WHEN cv.show_structured_cv THEN cv.headline ELSE NULL END AS headline,
    CASE WHEN cv.show_structured_cv THEN cv.summary ELSE NULL END AS summary,
    cv.show_structured_cv,
    cv.show_pdf_download,
    CASE
      WHEN cv.show_pdf_download
       AND EXISTS (
         SELECT 1 FROM public.media_assets ma
         WHERE ma.id = cv.pdf_media_id
           AND ma.status = 'active'
           AND ma.bucket_id = 'portfolio-cv'
       )
      THEN cv.pdf_media_id
      ELSE NULL
    END AS pdf_media_id,
    CASE
      WHEN cv.show_structured_cv THEN COALESCE(
        (
          SELECT jsonb_agg(sec ORDER BY (sec ->> 'sort_order')::integer ASC)
          FROM jsonb_array_elements(cv.custom_sections) AS sec
          WHERE (sec ->> 'is_visible')::boolean = true
        ),
        '[]'::jsonb
      )
      ELSE '[]'::jsonb
    END AS custom_sections,
    cv.updated_at
  FROM public.cv_settings cv
  WHERE cv.id = 1;
$$;

REVOKE ALL ON FUNCTION public.get_public_cv_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_cv_settings() TO anon, authenticated;

-- 7.2 Liste complète de la médiathèque (réservée à `public.is_admin()`)
CREATE OR REPLACE FUNCTION public.admin_list_media_assets()
RETURNS TABLE (
  id uuid,
  bucket_id text,
  storage_path text,
  file_name text,
  alt_text text,
  mime_type text,
  size_bytes bigint,
  status text,
  last_error text,
  created_at timestamptz,
  updated_at timestamptz,
  usage_count bigint,
  used_in text[]
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Accès refusé : fonction réservée aux administrateurs.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH refs AS (
    SELECT avatar_media_id AS m_id, 'Profil (avatar)'::text AS source FROM public.site_profile WHERE avatar_media_id IS NOT NULL
    UNION ALL
    SELECT icon_media_id AS m_id, ('Compétence : ' || s.name)::text AS source FROM public.skills s WHERE s.icon_media_id IS NOT NULL
    UNION ALL
    SELECT cover_media_id AS m_id, ('Projet : ' || p.name)::text AS source FROM public.projects p WHERE p.cover_media_id IS NOT NULL
    UNION ALL
    SELECT pdf_media_id AS m_id, 'CV (fichier PDF)'::text AS source FROM public.cv_settings WHERE pdf_media_id IS NOT NULL
  )
  SELECT
    ma.id,
    ma.bucket_id,
    ma.storage_path,
    ma.file_name,
    ma.alt_text,
    ma.mime_type,
    ma.size_bytes,
    ma.status,
    ma.last_error,
    ma.created_at,
    ma.updated_at,
    COUNT(r.m_id)::bigint AS usage_count,
    COALESCE(ARRAY_AGG(r.source) FILTER (WHERE r.source IS NOT NULL), '{}'::text[]) AS used_in
  FROM public.media_assets ma
  LEFT JOIN refs r ON r.m_id = ma.id
  GROUP BY ma.id
  ORDER BY ma.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_media_assets() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_media_assets() TO authenticated;

-- 7.3 Détachement explicite et confirmé des références d'un média (réservé à `public.is_admin()`)
CREATE OR REPLACE FUNCTION public.detach_media_references(p_media_id uuid)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_remaining bigint;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Accès refusé : fonction réservée aux administrateurs.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.site_profile SET avatar_media_id = NULL WHERE avatar_media_id = p_media_id;
  UPDATE public.skills SET icon_media_id = NULL WHERE icon_media_id = p_media_id;
  UPDATE public.projects SET cover_media_id = NULL WHERE cover_media_id = p_media_id;
  UPDATE public.cv_settings SET pdf_media_id = NULL WHERE pdf_media_id = p_media_id;

  SELECT (
    (SELECT COUNT(*) FROM public.site_profile WHERE avatar_media_id = p_media_id) +
    (SELECT COUNT(*) FROM public.skills WHERE icon_media_id = p_media_id) +
    (SELECT COUNT(*) FROM public.projects WHERE cover_media_id = p_media_id) +
    (SELECT COUNT(*) FROM public.cv_settings WHERE pdf_media_id = p_media_id)
  ) INTO v_remaining;

  RETURN v_remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.detach_media_references(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.detach_media_references(uuid) TO authenticated;

-- -----------------------------------------------------------------------------
-- 8. ACTIVATION RLS & PRIVILÈGES POSTGRESQL STRICTS PAR RÔLE ET PAR COLONNE
-- -----------------------------------------------------------------------------
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.educations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cv_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON
  public.media_assets,
  public.site_profile,
  public.skill_categories,
  public.skills,
  public.projects,
  public.educations,
  public.experiences,
  public.certifications,
  public.languages,
  public.cv_settings
FROM PUBLIC, anon, authenticated;

-- Exposition minimale des colonnes de `media_assets` : ni `anon` ni `authenticated` non-admin
-- ne peuvent faire de SELECT direct sur `size_bytes`, `status`, `last_error`, `created_at`, `updated_at`.
GRANT SELECT (id, bucket_id, storage_path, alt_text, file_name, mime_type)
  ON public.media_assets TO anon, authenticated;

GRANT INSERT (id, bucket_id, storage_path, file_name, alt_text, mime_type, size_bytes, status, last_error)
  ON public.media_assets TO authenticated;

GRANT UPDATE (alt_text, status, last_error)
  ON public.media_assets TO authenticated;

GRANT DELETE
  ON public.media_assets TO authenticated;

-- `cv_settings` : AUCUN privilège direct pour `anon` (lecture publique uniquement via `get_public_cv_settings()`)
GRANT SELECT, INSERT, UPDATE ON public.cv_settings TO authenticated;

-- Autres tables CMS
GRANT SELECT ON
  public.site_profile,
  public.skill_categories,
  public.skills,
  public.projects,
  public.educations,
  public.experiences,
  public.certifications,
  public.languages
TO anon;

GRANT SELECT, INSERT, UPDATE ON public.site_profile TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.skill_categories,
  public.skills,
  public.projects,
  public.educations,
  public.experiences,
  public.certifications,
  public.languages
TO authenticated;

-- -----------------------------------------------------------------------------
-- 9. POLITIQUES RLS SUR LES 11 TABLES CMS (AVEC HELPERS SECURITY DEFINER)
-- -----------------------------------------------------------------------------

-- `cms_migrations`
DROP POLICY IF EXISTS "cms_migrations_select_admin" ON public.cms_migrations;
CREATE POLICY "cms_migrations_select_admin" ON public.cms_migrations
  FOR SELECT TO authenticated USING (public.is_admin());

-- `media_assets` (délègue à `public.is_publicly_visible_media(id)` pour éviter 42501 sur `cv_settings`)
DROP POLICY IF EXISTS "media_assets_select" ON public.media_assets;
CREATE POLICY "media_assets_select" ON public.media_assets
  FOR SELECT TO anon, authenticated
  USING (public.is_admin() OR public.is_publicly_visible_media(id));

DROP POLICY IF EXISTS "media_assets_insert_admin" ON public.media_assets;
CREATE POLICY "media_assets_insert_admin" ON public.media_assets
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND status = 'pending_upload');

DROP POLICY IF EXISTS "media_assets_update_admin" ON public.media_assets;
CREATE POLICY "media_assets_update_admin" ON public.media_assets
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "media_assets_delete_admin" ON public.media_assets;
CREATE POLICY "media_assets_delete_admin" ON public.media_assets
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- `site_profile`
DROP POLICY IF EXISTS "site_profile_select_public" ON public.site_profile;
CREATE POLICY "site_profile_select_public" ON public.site_profile
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "site_profile_insert_admin" ON public.site_profile;
CREATE POLICY "site_profile_insert_admin" ON public.site_profile
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "site_profile_update_admin" ON public.site_profile;
CREATE POLICY "site_profile_update_admin" ON public.site_profile
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- `cv_settings` (accès direct réservé exclusivement à `public.is_admin()`)
DROP POLICY IF EXISTS "cv_settings_select_public" ON public.cv_settings;
DROP POLICY IF EXISTS "cv_settings_select_admin" ON public.cv_settings;
CREATE POLICY "cv_settings_select_admin" ON public.cv_settings
  FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "cv_settings_insert_admin" ON public.cv_settings;
CREATE POLICY "cv_settings_insert_admin" ON public.cv_settings
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "cv_settings_update_admin" ON public.cv_settings;
CREATE POLICY "cv_settings_update_admin" ON public.cv_settings
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- `skill_categories`
DROP POLICY IF EXISTS "skill_categories_select" ON public.skill_categories;
CREATE POLICY "skill_categories_select" ON public.skill_categories
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "skill_categories_insert_admin" ON public.skill_categories;
CREATE POLICY "skill_categories_insert_admin" ON public.skill_categories
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "skill_categories_update_admin" ON public.skill_categories;
CREATE POLICY "skill_categories_update_admin" ON public.skill_categories
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "skill_categories_delete_admin" ON public.skill_categories;
CREATE POLICY "skill_categories_delete_admin" ON public.skill_categories
  FOR DELETE TO authenticated USING (public.is_admin());

-- `skills` (visibilité hiérarchique : catégorie parente obligatoirement visible)
DROP POLICY IF EXISTS "skills_select" ON public.skills;
CREATE POLICY "skills_select" ON public.skills
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      is_visible = true
      AND EXISTS (
        SELECT 1
        FROM public.skill_categories sc
        WHERE sc.id = skills.category_id
          AND sc.is_visible = true
      )
    )
  );
DROP POLICY IF EXISTS "skills_insert_admin" ON public.skills;
CREATE POLICY "skills_insert_admin" ON public.skills
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "skills_update_admin" ON public.skills;
CREATE POLICY "skills_update_admin" ON public.skills
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "skills_delete_admin" ON public.skills;
CREATE POLICY "skills_delete_admin" ON public.skills
  FOR DELETE TO authenticated USING (public.is_admin());

-- `projects`
DROP POLICY IF EXISTS "projects_select" ON public.projects;
CREATE POLICY "projects_select" ON public.projects
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "projects_insert_admin" ON public.projects;
CREATE POLICY "projects_insert_admin" ON public.projects
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "projects_update_admin" ON public.projects;
CREATE POLICY "projects_update_admin" ON public.projects
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "projects_delete_admin" ON public.projects;
CREATE POLICY "projects_delete_admin" ON public.projects
  FOR DELETE TO authenticated USING (public.is_admin());

-- `educations`
DROP POLICY IF EXISTS "educations_select" ON public.educations;
CREATE POLICY "educations_select" ON public.educations
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "educations_insert_admin" ON public.educations;
CREATE POLICY "educations_insert_admin" ON public.educations
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "educations_update_admin" ON public.educations;
CREATE POLICY "educations_update_admin" ON public.educations
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "educations_delete_admin" ON public.educations;
CREATE POLICY "educations_delete_admin" ON public.educations
  FOR DELETE TO authenticated USING (public.is_admin());

-- `experiences`
DROP POLICY IF EXISTS "experiences_select" ON public.experiences;
CREATE POLICY "experiences_select" ON public.experiences
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "experiences_insert_admin" ON public.experiences;
CREATE POLICY "experiences_insert_admin" ON public.experiences
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "experiences_update_admin" ON public.experiences;
CREATE POLICY "experiences_update_admin" ON public.experiences
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "experiences_delete_admin" ON public.experiences;
CREATE POLICY "experiences_delete_admin" ON public.experiences
  FOR DELETE TO authenticated USING (public.is_admin());

-- `certifications`
DROP POLICY IF EXISTS "certifications_select" ON public.certifications;
CREATE POLICY "certifications_select" ON public.certifications
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "certifications_insert_admin" ON public.certifications;
CREATE POLICY "certifications_insert_admin" ON public.certifications
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "certifications_update_admin" ON public.certifications;
CREATE POLICY "certifications_update_admin" ON public.certifications
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "certifications_delete_admin" ON public.certifications;
CREATE POLICY "certifications_delete_admin" ON public.certifications
  FOR DELETE TO authenticated USING (public.is_admin());

-- `languages`
DROP POLICY IF EXISTS "languages_select" ON public.languages;
CREATE POLICY "languages_select" ON public.languages
  FOR SELECT TO anon, authenticated USING (is_visible = true OR public.is_admin());
DROP POLICY IF EXISTS "languages_insert_admin" ON public.languages;
CREATE POLICY "languages_insert_admin" ON public.languages
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "languages_update_admin" ON public.languages;
CREATE POLICY "languages_update_admin" ON public.languages
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "languages_delete_admin" ON public.languages;
CREATE POLICY "languages_delete_admin" ON public.languages
  FOR DELETE TO authenticated USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 10. BUCKETS STORAGE, POLITIQUES `storage.objects` & CONTRÔLE DES POLITIQUES INATTENDUES
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'portfolio-media',
    'portfolio-media',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
  ),
  (
    'portfolio-cv',
    'portfolio-cv',
    false,
    5242880,
    ARRAY['application/pdf']
  )
ON CONFLICT (id) DO NOTHING;

-- Vérification stricte des buckets (ne modifie jamais un bucket préexistant incompatible)
DO $$
DECLARE
  v_pub boolean;
  v_limit bigint;
  v_mimes text[];
BEGIN
  SELECT b.public, b.file_size_limit, b.allowed_mime_types
  INTO v_pub, v_limit, v_mimes
  FROM storage.buckets b
  WHERE b.id = 'portfolio-media';

  IF v_pub IS DISTINCT FROM true
     OR v_limit IS DISTINCT FROM 5242880
     OR v_mimes IS NULL
     OR 'image/svg+xml' = ANY(v_mimes)
     OR NOT (v_mimes <@ ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[])
     OR array_length(v_mimes, 1) <> 4 THEN
    RAISE EXCEPTION 'Bucket existant "portfolio-media" incompatible (public=%, limit=%, mimes=%).',
      v_pub, v_limit, v_mimes;
  END IF;

  SELECT b.public, b.file_size_limit, b.allowed_mime_types
  INTO v_pub, v_limit, v_mimes
  FROM storage.buckets b
  WHERE b.id = 'portfolio-cv';

  IF v_pub IS DISTINCT FROM false
     OR v_limit IS DISTINCT FROM 5242880
     OR v_mimes IS DISTINCT FROM ARRAY['application/pdf']::text[] THEN
    RAISE EXCEPTION 'Bucket existant "portfolio-cv" incompatible (public=%, limit=%, mimes=%).',
      v_pub, v_limit, v_mimes;
  END IF;
END;
$$;

-- Politiques Storage :
-- 1. Aucun SELECT général pour `anon` sur `portfolio-media` (empêche le listing `list()`).
-- 2. Pour le bucket privé `portfolio-cv`, SELECT autorisé uniquement via `is_active_public_cv_object()`.
-- 3. DELETE admin protégé par `can_delete_storage_object()` pour interdire la suppression arbitraire d'un fichier utilisé.
DROP POLICY IF EXISTS "storage_portfolio_public_read" ON storage.objects;

DROP POLICY IF EXISTS "storage_portfolio_admin_select" ON storage.objects;
CREATE POLICY "storage_portfolio_admin_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('portfolio-media', 'portfolio-cv')
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "storage_portfolio_cv_active_pdf_read" ON storage.objects;
CREATE POLICY "storage_portfolio_cv_active_pdf_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'portfolio-cv'
    AND public.is_active_public_cv_object(bucket_id, name)
  );

DROP POLICY IF EXISTS "storage_portfolio_admin_insert" ON storage.objects;
CREATE POLICY "storage_portfolio_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('portfolio-media', 'portfolio-cv') AND public.is_admin());

DROP POLICY IF EXISTS "storage_portfolio_admin_update" ON storage.objects;
CREATE POLICY "storage_portfolio_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id IN ('portfolio-media', 'portfolio-cv') AND public.is_admin())
  WITH CHECK (bucket_id IN ('portfolio-media', 'portfolio-cv') AND public.is_admin());

DROP POLICY IF EXISTS "storage_portfolio_admin_delete" ON storage.objects;
CREATE POLICY "storage_portfolio_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('portfolio-media', 'portfolio-cv')
    AND public.is_admin()
    AND public.can_delete_storage_object(bucket_id, name)
  );

-- Contrôle d'absence de politique RLS inattendue sur les 11 tables CMS et sur les 2 buckets Storage
DO $$
DECLARE
  v_unexpected_policies text;
BEGIN
  WITH allowed_policies(sch, tbl, pol) AS (
    VALUES
      ('public','cms_migrations','cms_migrations_select_admin'),
      ('public','media_assets','media_assets_select'),
      ('public','media_assets','media_assets_insert_admin'),
      ('public','media_assets','media_assets_update_admin'),
      ('public','media_assets','media_assets_delete_admin'),
      ('public','site_profile','site_profile_select_public'),
      ('public','site_profile','site_profile_insert_admin'),
      ('public','site_profile','site_profile_update_admin'),
      ('public','cv_settings','cv_settings_select_admin'),
      ('public','cv_settings','cv_settings_insert_admin'),
      ('public','cv_settings','cv_settings_update_admin'),
      ('public','skill_categories','skill_categories_select'),
      ('public','skill_categories','skill_categories_insert_admin'),
      ('public','skill_categories','skill_categories_update_admin'),
      ('public','skill_categories','skill_categories_delete_admin'),
      ('public','skills','skills_select'),
      ('public','skills','skills_insert_admin'),
      ('public','skills','skills_update_admin'),
      ('public','skills','skills_delete_admin'),
      ('public','projects','projects_select'),
      ('public','projects','projects_insert_admin'),
      ('public','projects','projects_update_admin'),
      ('public','projects','projects_delete_admin'),
      ('public','educations','educations_select'),
      ('public','educations','educations_insert_admin'),
      ('public','educations','educations_update_admin'),
      ('public','educations','educations_delete_admin'),
      ('public','experiences','experiences_select'),
      ('public','experiences','experiences_insert_admin'),
      ('public','experiences','experiences_update_admin'),
      ('public','experiences','experiences_delete_admin'),
      ('public','certifications','certifications_select'),
      ('public','certifications','certifications_insert_admin'),
      ('public','certifications','certifications_update_admin'),
      ('public','certifications','certifications_delete_admin'),
      ('public','languages','languages_select'),
      ('public','languages','languages_insert_admin'),
      ('public','languages','languages_update_admin'),
      ('public','languages','languages_delete_admin'),
      ('storage','objects','storage_portfolio_admin_select'),
      ('storage','objects','storage_portfolio_cv_active_pdf_read'),
      ('storage','objects','storage_portfolio_admin_insert'),
      ('storage','objects','storage_portfolio_admin_update'),
      ('storage','objects','storage_portfolio_admin_delete')
  )
  SELECT string_agg(p.schemaname || '.' || p.tablename || ':' || p.policyname, ', ')
  INTO v_unexpected_policies
  FROM pg_catalog.pg_policies p
  LEFT JOIN allowed_policies a
    ON a.sch = p.schemaname
   AND a.tbl = p.tablename
   AND a.pol = p.policyname
  WHERE (
      (p.schemaname = 'public' AND p.tablename IN (
        'cms_migrations','media_assets','site_profile','cv_settings','skill_categories',
        'skills','projects','educations','experiences','certifications','languages'
      ))
      OR (
        p.schemaname = 'storage'
        AND p.tablename = 'objects'
        AND (
          COALESCE(p.qual, '') ~* '(portfolio-media|portfolio-cv)'
          OR COALESCE(p.with_check, '') ~* '(portfolio-media|portfolio-cv)'
          OR p.policyname ~* 'portfolio'
        )
      )
    )
    AND a.pol IS NULL;

  IF v_unexpected_policies IS NOT NULL THEN
    RAISE EXCEPTION 'Politique(s) RLS inattendue(s) détectée(s) dans le périmètre CMS (risque d''élargissement de permissions) : %',
      v_unexpected_policies;
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 11. SEED INITIAL STRICTEMENT FIDÈLE À `src/data/` & ENREGISTREMENT DE LA MIGRATION
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  v_frontend uuid;
  v_backend uuid;
  v_databases uuid;
  v_tools uuid;
BEGIN
  -- 11.1 `site_profile` (copie exacte de `src/data/site.js`, `src/sections/Hero.jsx` et `src/data/about.js`)
  INSERT INTO public.site_profile (
    id, full_name, role_title, hero_eyebrow, tagline, location,
    hero_code_role, hero_code_city, hero_code_focus,
    about_eyebrow, about_title, about_paragraphs, about_stats, about_interests,
    email, phone, whatsapp, github_url, linkedin_url
  )
  VALUES (
    1,
    'Pape Mamadou Seck DIEYE',
    'Développeur Web et Mobile',
    'Bonjour, je suis',
    'Je transforme des idées en solutions numériques modernes et utiles.',
    'Dakar, Sénégal',
    'Web & Mobile',
    'Dakar',
    'Solutions numériques',
    'À propos',
    'Un parcours tourné vers le développement',
    jsonb_build_array(
      'Je suis Pape Mamadou Seck DIEYE, développeur Web et Mobile passionné par la conception et le développement de solutions numériques. J''aime transformer des idées en applications utiles, modernes et accessibles.',
      'Étudiant en Licence 2 BCGS à l''UCAD, j''ai suivi une formation de 10 mois à l''Orange Digital Center / Sonatel Academy et effectué 3 mois en maintenance informatique à l''ISEP de Diamniadio. Je cherche constamment à améliorer mes compétences et à relever de nouveaux défis techniques.'
    ),
    jsonb_build_array(
      jsonb_build_object('value', 'L2', 'label', 'Licence BCGS, UCAD'),
      jsonb_build_object('value', '10 mois', 'label', 'Formation, Orange Digital Center / Sonatel Academy'),
      jsonb_build_object('value', '3 mois', 'label', 'Maintenance informatique, ISEP de Diamniadio'),
      jsonb_build_object('value', '4', 'label', 'Projets présentés dans ce portfolio')
    ),
    jsonb_build_array(
      jsonb_build_object('icon', 'Globe', 'title', 'Développement Web', 'text', 'Concevoir des interfaces claires et des backends solides pour des applications utiles au quotidien.'),
      jsonb_build_object('icon', 'Smartphone', 'title', 'Développement Mobile', 'text', 'Apporter mes projets sur mobile, avec des usages simples et accessibles.'),
      jsonb_build_object('icon', 'Lightbulb', 'title', 'Solutions numériques', 'text', 'Partir d''un besoin réel et le transformer en une solution concrète, moderne et durable.')
    ),
    NULL, NULL, NULL, 'https://github.com/M2129', NULL
  )
  ON CONFLICT (id) DO NOTHING;

  -- 11.2 `cv_settings` (aucune donnée inventée)
  INSERT INTO public.cv_settings (
    id, headline, summary, show_structured_cv, show_pdf_download, pdf_media_id, custom_sections
  )
  VALUES (
    1, 'Développeur Web et Mobile', NULL, true, true, NULL, '[]'::jsonb
  )
  ON CONFLICT (id) DO NOTHING;

  -- 11.3 `skill_categories` & `skills` (copie exacte de `src/data/skills.js`)
  INSERT INTO public.skill_categories (slug, title, sort_order)
  VALUES
    ('frontend', 'Frontend', 1),
    ('backend', 'Backend', 2),
    ('databases', 'Bases de données', 3),
    ('tools', 'Outils', 4)
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_frontend FROM public.skill_categories WHERE slug = 'frontend';
  SELECT id INTO v_backend FROM public.skill_categories WHERE slug = 'backend';
  SELECT id INTO v_databases FROM public.skill_categories WHERE slug = 'databases';
  SELECT id INTO v_tools FROM public.skill_categories WHERE slug = 'tools';

  INSERT INTO public.skills (category_id, name, icon_key, status, sort_order)
  VALUES
    (v_frontend, 'HTML5', 'html5', 'active', 1),
    (v_frontend, 'CSS3', 'css', 'active', 2),
    (v_frontend, 'JavaScript', 'javascript', 'active', 3),
    (v_frontend, 'React', 'react', 'active', 4),
    (v_frontend, 'Vue.js', 'vuedotjs', 'learning', 5),
    (v_backend, 'PHP', 'php', 'active', 1),
    (v_backend, 'Laravel', 'laravel', 'active', 2),
    (v_backend, 'Node.js', 'nodedotjs', 'active', 3),
    (v_backend, 'TypeScript', 'typescript', 'learning', 4),
    (v_databases, 'MySQL', 'mysql', 'active', 1),
    (v_databases, 'SQLite', 'sqlite', 'active', 2),
    (v_tools, 'Git', 'git', 'active', 1),
    (v_tools, 'GitHub', 'github', 'active', 2),
    (v_tools, 'Docker', 'docker', 'active', 3),
    (v_tools, 'VS Code', 'vscode', 'active', 4),
    (v_tools, 'Figma', 'figma', 'active', 5)
  ON CONFLICT (category_id, name) DO NOTHING;

  -- 11.4 `projects` (copie exacte de `src/data/projects.js`)
  INSERT INTO public.projects (slug, name, description, technologies, status, cover_media_id, demo_url, repo_url, sort_order)
  VALUES
    ('rose-pay', 'Rose Pay', 'Application de portefeuille numérique permettant les dépôts, retraits et transferts entre utilisateurs.', ARRAY['Laravel', 'Vue.js'], NULL, NULL, NULL, NULL, 1),
    ('cours-en-ligne', 'Application de cours en ligne', 'Backend d''une plateforme de formation en ligne avec authentification et gestion des utilisateurs.', ARRAY['Node.js', 'TypeScript', 'Express', 'MySQL'], NULL, NULL, NULL, NULL, 2),
    ('reservation-salles', 'Réservation de salles', 'Application de gestion et réservation de salles.', ARRAY['Laravel', 'MySQL', 'Docker'], NULL, NULL, NULL, NULL, 3),
    ('yoon-covoiturage', 'Yoon Covoiturage', 'Application de covoiturage.', ARRAY['PHP', 'JavaScript', 'Tailwind CSS'], NULL, NULL, NULL, NULL, 4)
  ON CONFLICT (slug) DO NOTHING;

  -- 11.5 `educations` & `experiences` (copie exacte de `src/data/journey.js`)
  INSERT INTO public.educations (title, institution, duration_label, sort_order)
  SELECT v.title, v.institution, v.duration_label, v.sort_order
  FROM (
    VALUES
      ('Licence 2 BCGS', 'Université Cheikh Anta Diop de Dakar', NULL::text, 1),
      ('Formation de 10 mois', 'Orange Digital Center / Sonatel Academy', '10 mois'::text, 2)
  ) AS v(title, institution, duration_label, sort_order)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.educations e WHERE e.title = v.title AND e.institution = v.institution
  );

  INSERT INTO public.experiences (role_title, organization, duration_label, sort_order)
  SELECT v.role_title, v.organization, v.duration_label, v.sort_order
  FROM (
    VALUES
      ('Maintenance informatique', 'ISEP de Diamniadio', '3 mois'::text, 1)
  ) AS v(role_title, organization, duration_label, sort_order)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.experiences ex WHERE ex.role_title = v.role_title AND ex.organization = v.organization
  );

  -- 11.6 Enregistrer la migration comme appliquée
  INSERT INTO public.cms_migrations (version) VALUES ('001_cms_initial_migration');
END;
$$;

COMMIT;
