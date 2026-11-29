-- =============================================================================
-- SCRIPT 2 (`002_cms_verification.sql`) : AUDIT & VÉRIFICATION EN LECTURE SEULE
-- Projet : CMS Portfolio Supabase — Pape Mamadou Seck DIEYE
--
-- Garanties strictes :
--   1. 100 % LECTURE SEULE : exclusivement 10 requêtes SELECT sur les catalogues
--      système (pg_catalog, information_schema, storage.buckets).
--   2. Aucune instruction DDL/DML (INSERT, UPDATE, DELETE, CREATE, ALTER, DROP,
--      TRUNCATE, GRANT, REVOKE) et aucun appel de fonction métier.
--   3. Compatible AVANT et APRÈS la migration `001_cms_initial_migration.sql` :
--      aucune référence directe à un objet potentiellement absent.
--   4. Limité au périmètre CMS : les objets étrangers au CMS ne sont pas signalés
--      comme des erreurs CMS.
-- =============================================================================


-- =============================================================================
-- CONTRÔLE 1 : TABLES DU PÉRIMÈTRE PORTFOLIO/CMS & ÉTAT RLS (ACTIVÉ / FORCÉ)
-- Périmètre exact : 2 tables socles + 1 table témoin migration + 10 tables CMS (13 tables).
-- =============================================================================
WITH expected_cms_tables(table_name, role_category) AS (
  VALUES
    ('admin_users',      'CORE_EXISTING'),
    ('contact_messages', 'CORE_EXISTING'),
    ('cms_migrations',   'CMS_META'),
    ('media_assets',     'CMS_TARGET'),
    ('site_profile',     'CMS_TARGET'),
    ('skill_categories', 'CMS_TARGET'),
    ('skills',           'CMS_TARGET'),
    ('projects',         'CMS_TARGET'),
    ('educations',       'CMS_TARGET'),
    ('experiences',      'CMS_TARGET'),
    ('certifications',   'CMS_TARGET'),
    ('languages',        'CMS_TARGET'),
    ('cv_settings',      'CMS_TARGET')
),
actual_public_tables AS (
  SELECT
    c.relname AS table_name,
    pg_catalog.pg_get_userbyid(c.relowner) AS table_owner,
    c.relrowsecurity AS rls_enabled,
    c.relforcerowsecurity AS rls_forced
  FROM pg_catalog.pg_class c
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
)
SELECT
  '01_TABLES_AND_RLS' AS check_section,
  e.table_name,
  e.role_category AS category,
  (a.table_name IS NOT NULL) AS exists_in_db,
  a.table_owner,
  COALESCE(a.rls_enabled, false) AS rls_enabled,
  COALESCE(a.rls_forced, false) AS rls_forced,
  CASE
    WHEN a.table_name IS NULL
      THEN 'ABSENT : Table attendue non encore créée'
    WHEN NOT a.rls_enabled
      THEN 'CRITIQUE : Table présente mais RLS DÉSACTIVÉ (relrowsecurity = false)'
    ELSE 'OK : Table présente et RLS activé'
  END AS diagnostic
FROM expected_cms_tables e
LEFT JOIN actual_public_tables a ON a.table_name = e.table_name
ORDER BY
  CASE e.role_category
    WHEN 'CORE_EXISTING' THEN 1
    WHEN 'CMS_META' THEN 2
    ELSE 3
  END,
  e.table_name;


-- =============================================================================
-- CONTRÔLE 2 : PRIVILÈGES SQL (ACL DIRECTES PUBLIC + PRIVILÈGES EFFECTIFS `has_*_privilege`)
-- Évalue les privilèges effectifs (incluant l'héritage de rôles via `pg_auth_members`)
-- de `anon` et `authenticated` sur les 13 tables du périmètre.
-- =============================================================================
WITH target_tables(table_name) AS (
  VALUES
    ('admin_users'), ('contact_messages'), ('cms_migrations'),
    ('media_assets'), ('site_profile'), ('skill_categories'), ('skills'),
    ('projects'), ('educations'), ('experiences'), ('certifications'),
    ('languages'), ('cv_settings')
),
existing_tables AS (
  SELECT t.table_name, c.oid AS rel_oid, c.relacl, c.relowner
  FROM target_tables t
  JOIN pg_catalog.pg_class c ON c.relname = t.table_name
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  WHERE c.relkind IN ('r', 'p')
),
audited_roles(role_name) AS (
  VALUES ('anon'), ('authenticated')
),
role_memberships AS (
  SELECT
    r.role_name,
    string_agg(parent_role.rolname, ', ' ORDER BY parent_role.rolname) AS inherited_roles
  FROM audited_roles r
  JOIN pg_catalog.pg_roles child_role ON child_role.rolname = r.role_name
  LEFT JOIN pg_catalog.pg_auth_members m ON m.member = child_role.oid
  LEFT JOIN pg_catalog.pg_roles parent_role ON parent_role.oid = m.roleid
  GROUP BY r.role_name
),
effective_privileges AS (
  SELECT
    et.table_name,
    r.role_name AS grantee,
    rm.inherited_roles,
    EXISTS (
      SELECT 1
      FROM pg_catalog.aclexplode(COALESCE(et.relacl, pg_catalog.acldefault('r', et.relowner))) acl
      WHERE acl.grantee = 0::oid
    ) AS has_direct_public_table_acl,
    pg_catalog.has_table_privilege(r.role_name, et.rel_oid, 'SELECT') AS effective_table_select,
    pg_catalog.has_table_privilege(r.role_name, et.rel_oid, 'INSERT') AS effective_table_insert,
    pg_catalog.has_table_privilege(r.role_name, et.rel_oid, 'UPDATE') AS effective_table_update,
    pg_catalog.has_table_privilege(r.role_name, et.rel_oid, 'DELETE') AS effective_table_delete,
    pg_catalog.has_table_privilege(r.role_name, et.rel_oid, 'TRUNCATE') AS effective_table_truncate,
    col_privs.selectable_columns,
    col_privs.exposes_internal_media_cols
  FROM existing_tables et
  CROSS JOIN audited_roles r
  LEFT JOIN role_memberships rm ON rm.role_name = r.role_name
  CROSS JOIN LATERAL (
    SELECT
      string_agg(a.attname, ', ' ORDER BY a.attname)
        FILTER (WHERE pg_catalog.has_column_privilege(r.role_name, et.rel_oid, a.attnum, 'SELECT')) AS selectable_columns,
      COALESCE(
        bool_or(
          a.attname IN ('size_bytes', 'status', 'last_error', 'created_at', 'updated_at')
          AND pg_catalog.has_column_privilege(r.role_name, et.rel_oid, a.attnum, 'SELECT')
        ),
        false
      ) AS exposes_internal_media_cols
    FROM pg_catalog.pg_attribute a
    WHERE a.attrelid = et.rel_oid
      AND a.attnum > 0
      AND NOT a.attisdropped
  ) col_privs
)
SELECT
  '02_PRIVILEGES' AS check_section,
  table_name,
  grantee,
  inherited_roles,
  has_direct_public_table_acl,
  effective_table_select,
  effective_table_insert,
  effective_table_update,
  effective_table_delete,
  effective_table_truncate,
  CASE
    WHEN table_name IN ('media_assets', 'cv_settings', 'admin_users', 'cms_migrations')
      THEN COALESCE(selectable_columns, '<NONE>')
    WHEN effective_table_select THEN '<ALL_COLUMNS_VIA_TABLE_SELECT>'
    ELSE COALESCE(selectable_columns, '<NONE>')
  END AS effective_selectable_columns,
  CASE
    WHEN has_direct_public_table_acl
      THEN 'CRITIQUE : Une ACL directe au pseudo-rôle PUBLIC existe sur la table'
    WHEN table_name = 'media_assets' AND effective_table_select
      THEN 'CRITIQUE : SELECT accordé au niveau table entière sur media_assets (contourne la restriction par colonne)'
    WHEN table_name = 'media_assets' AND exposes_internal_media_cols
      THEN 'CRITIQUE : Le rôle peut lire au moins une colonne interne de media_assets (size_bytes, status, last_error, created_at ou updated_at)'
    WHEN table_name = 'cv_settings' AND grantee = 'anon'
         AND (effective_table_select OR selectable_columns IS NOT NULL OR effective_table_insert OR effective_table_update OR effective_table_delete)
      THEN 'CRITIQUE : anon possède un privilège effectif direct sur cv_settings (expose custom_sections masquées)'
    WHEN table_name = 'admin_users'
         AND (effective_table_select OR selectable_columns IS NOT NULL OR effective_table_insert OR effective_table_update OR effective_table_delete)
      THEN 'CRITIQUE : Privilège effectif direct sur admin_users (seule la fonction SECURITY DEFINER is_admin() doit y accéder)'
    WHEN table_name <> 'contact_messages' AND grantee = 'anon'
         AND (effective_table_insert OR effective_table_update OR effective_table_delete OR effective_table_truncate)
      THEN 'CRITIQUE : anon possède un droit d''écriture (INSERT/UPDATE/DELETE/TRUNCATE) sur une table CMS'
    WHEN effective_table_truncate
      THEN 'AVERTISSEMENT : Privilège TRUNCATE accordé (non filtré par RLS — à révoquer)'
    WHEN inherited_roles IS NOT NULL
      THEN 'INFO : Privilèges conformes (rôles hérités : ' || inherited_roles || ' — déjà inclus dans has_*_privilege)'
    ELSE 'OK : Privilèges SQL effectifs conformes (soumis aux politiques RLS)'
  END AS diagnostic
FROM effective_privileges
ORDER BY table_name, grantee;


-- =============================================================================
-- CONTRÔLE 3 : VÉRIFICATION DES 5 CLÉS ÉTRANGÈRES ATTENDUES & CATALOGUE DES CONTRAINTES
-- Partie 3A : Compare les 5 clés étrangères CMS attendues (colonnes sources, cible, ON DELETE, validation).
-- Partie 3B : Liste toutes les contraintes PK, FK, UNIQUE, CHECK et NOT NULL des 13 tables du périmètre.
-- =============================================================================
WITH expected_foreign_keys(source_table, constraint_name, source_cols, target_table, target_cols, expected_on_delete) AS (
  VALUES
    ('site_profile', 'site_profile_avatar_media_id_fkey', ARRAY['avatar_media_id']::text[], 'media_assets',     ARRAY['id']::text[], 'SET NULL'),
    ('skills',       'skills_category_id_fkey',           ARRAY['category_id']::text[],     'skill_categories', ARRAY['id']::text[], 'RESTRICT'),
    ('skills',       'skills_icon_media_id_fkey',         ARRAY['icon_media_id']::text[],   'media_assets',     ARRAY['id']::text[], 'SET NULL'),
    ('projects',     'projects_cover_media_id_fkey',      ARRAY['cover_media_id']::text[],  'media_assets',     ARRAY['id']::text[], 'SET NULL'),
    ('cv_settings',  'cv_settings_pdf_media_id_fkey',     ARRAY['pdf_media_id']::text[],    'media_assets',     ARRAY['id']::text[], 'SET NULL')
),
cms_tables(table_name) AS (
  VALUES
    ('admin_users'), ('contact_messages'), ('cms_migrations'),
    ('media_assets'), ('site_profile'), ('skill_categories'), ('skills'),
    ('projects'), ('educations'), ('experiences'), ('certifications'),
    ('languages'), ('cv_settings')
),
actual_foreign_keys AS (
  SELECT
    src.relname AS source_table,
    con.conname AS constraint_name,
    (
      SELECT array_agg(a.attname::text ORDER BY u.ord)
      FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
      JOIN pg_catalog.pg_attribute a ON a.attrelid = src.oid AND a.attnum = u.attnum
    ) AS actual_source_cols,
    tgt.relname::text AS actual_target_table,
    (
      SELECT array_agg(a.attname::text ORDER BY u.ord)
      FROM unnest(con.confkey) WITH ORDINALITY AS u(attnum, ord)
      JOIN pg_catalog.pg_attribute a ON a.attrelid = tgt.oid AND a.attnum = u.attnum
    ) AS actual_target_cols,
    CASE con.confdeltype
      WHEN 'a' THEN 'NO ACTION'
      WHEN 'r' THEN 'RESTRICT'
      WHEN 'c' THEN 'CASCADE'
      WHEN 'n' THEN 'SET NULL'
      WHEN 'd' THEN 'SET DEFAULT'
      ELSE con.confdeltype::text
    END AS actual_on_delete,
    con.convalidated AS is_validated,
    pg_catalog.pg_get_constraintdef(con.oid, true) AS full_definition
  FROM pg_catalog.pg_constraint con
  JOIN pg_catalog.pg_class src ON src.oid = con.conrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = src.relnamespace AND n.nspname = 'public'
  JOIN cms_tables ct ON ct.table_name = src.relname
  JOIN pg_catalog.pg_class tgt ON tgt.oid = con.confrelid
  WHERE con.contype = 'f'
),
all_actual_constraints AS (
  SELECT
    c.relname AS table_name,
    con.conname AS constraint_name,
    CASE con.contype
      WHEN 'p' THEN 'PRIMARY KEY'
      WHEN 'f' THEN 'FOREIGN KEY'
      WHEN 'u' THEN 'UNIQUE'
      WHEN 'c' THEN 'CHECK'
      ELSE con.contype::text
    END AS constraint_type,
    con.convalidated AS is_validated,
    ref.relname AS referenced_table,
    CASE con.confdeltype
      WHEN 'a' THEN 'NO ACTION'
      WHEN 'r' THEN 'RESTRICT'
      WHEN 'c' THEN 'CASCADE'
      WHEN 'n' THEN 'SET NULL'
      WHEN 'd' THEN 'SET DEFAULT'
      ELSE NULL
    END AS fk_on_delete,
    pg_catalog.pg_get_constraintdef(con.oid, true) AS full_definition
  FROM pg_catalog.pg_constraint con
  JOIN pg_catalog.pg_class c ON c.oid = con.conrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  JOIN cms_tables t ON t.table_name = c.relname
  LEFT JOIN pg_catalog.pg_class ref ON ref.oid = con.confrelid
  UNION ALL
  SELECT
    c.relname AS table_name,
    a.attname || '_not_null' AS constraint_name,
    'NOT NULL'::text AS constraint_type,
    true AS is_validated,
    NULL::text AS referenced_table,
    NULL::text AS fk_on_delete,
    format('COLUMN %I IS NOT NULL', a.attname) AS full_definition
  FROM pg_catalog.pg_attribute a
  JOIN pg_catalog.pg_class c ON c.oid = a.attrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  JOIN cms_tables t ON t.table_name = c.relname
  WHERE a.attnum > 0
    AND NOT a.attisdropped
    AND a.attnotnull
)
SELECT
  '03A_EXPECTED_FOREIGN_KEYS' AS check_section,
  COALESCE(e.source_table, a.source_table) AS table_name,
  'FOREIGN KEY'::text AS constraint_type,
  COALESCE(e.constraint_name, a.constraint_name) AS constraint_name,
  COALESCE(a.is_validated, false) AS is_validated,
  COALESCE(a.actual_target_table, e.target_table) AS referenced_table,
  COALESCE(a.actual_on_delete, 'ABSENT (attendu: ' || e.expected_on_delete || ')') AS fk_on_delete,
  COALESCE(
    a.full_definition,
    format('Attendu: (%s) REFERENCES public.%I(%s) ON DELETE %s',
      array_to_string(e.source_cols, ', '), e.target_table, array_to_string(e.target_cols, ', '), e.expected_on_delete)
  ) AS full_definition,
  CASE
    WHEN a.constraint_name IS NULL
      THEN 'ABSENT : Clé étrangère attendue non encore créée'
    WHEN e.constraint_name IS NULL
      THEN 'AVERTISSEMENT : Clé étrangère supplémentaire détectée dans le périmètre CMS'
    WHEN NOT a.is_validated
      THEN 'CRITIQUE : Clé étrangère présente mais NON VALIDÉE (convalidated = false)'
    WHEN a.actual_source_cols IS DISTINCT FROM e.source_cols
      THEN format('ERREUR : Colonnes sources %s différentes de l''attendu %s', a.actual_source_cols, e.source_cols)
    WHEN a.actual_target_table IS DISTINCT FROM e.target_table
      OR a.actual_target_cols IS DISTINCT FROM e.target_cols
      THEN format('ERREUR : Cible %s(%s) différente de l''attendu %s(%s)',
        a.actual_target_table, a.actual_target_cols, e.target_table, e.target_cols)
    WHEN a.actual_on_delete IS DISTINCT FROM e.expected_on_delete
      THEN format('ERREUR : Règle ON DELETE "%s" différente de l''attendu "%s"', a.actual_on_delete, e.expected_on_delete)
    ELSE 'OK : Clé étrangère présente, validée et conforme'
  END AS diagnostic
FROM expected_foreign_keys e
FULL OUTER JOIN actual_foreign_keys a
  ON a.source_table = e.source_table
 AND a.constraint_name = e.constraint_name
UNION ALL
SELECT
  '03B_ALL_CATALOG_CONSTRAINTS' AS check_section,
  ac.table_name,
  ac.constraint_type,
  ac.constraint_name,
  ac.is_validated,
  ac.referenced_table,
  ac.fk_on_delete,
  ac.full_definition,
  CASE
    WHEN NOT ac.is_validated THEN 'CRITIQUE : Contrainte NON VALIDÉE'
    ELSE 'OK'
  END AS diagnostic
FROM all_actual_constraints ac
ORDER BY check_section, table_name, constraint_type, constraint_name;


-- =============================================================================
-- CONTRÔLE 4 : STRUCTURE EXACTE DES 10 INDEX CMS & COUVERTURE ORDONNÉE DES CLÉS ÉTRANGÈRES
-- Aligné exactement sur les 10 index créés par Script 1 (8 index métier + 2 index FK média).
-- Limité au périmètre des 10 tables CMS.
-- =============================================================================
WITH expected_cms_indexes(table_name, expected_name, expected_am, expected_cols, expected_dirs) AS (
  VALUES
    ('media_assets',     'idx_media_assets_bucket_status_created', 'btree', ARRAY['bucket_id','status','created_at']::text[],       ARRAY['ASC','ASC','DESC']::text[]),
    ('skill_categories', 'idx_skill_categories_visible_sort',      'btree', ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
    ('skills',           'idx_skills_category_visible_sort',       'btree', ARRAY['category_id','is_visible','sort_order']::text[], ARRAY['ASC','ASC','ASC']::text[]),
    ('skills',           'idx_skills_icon_media_id',               'btree', ARRAY['icon_media_id']::text[],                         ARRAY['ASC']::text[]),
    ('projects',         'idx_projects_visible_sort',              'btree', ARRAY['is_visible','sort_order','created_at']::text[],  ARRAY['ASC','ASC','DESC']::text[]),
    ('projects',         'idx_projects_cover_media_id',            'btree', ARRAY['cover_media_id']::text[],                        ARRAY['ASC']::text[]),
    ('educations',       'idx_educations_visible_sort',            'btree', ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
    ('experiences',      'idx_experiences_visible_sort',           'btree', ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
    ('certifications',   'idx_certifications_visible_sort',        'btree', ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[]),
    ('languages',        'idx_languages_visible_sort',             'btree', ARRAY['is_visible','sort_order']::text[],               ARRAY['ASC','ASC']::text[])
),
cms_table_filter(table_name) AS (
  VALUES
    ('media_assets'), ('site_profile'), ('skill_categories'), ('skills'),
    ('projects'), ('educations'), ('experiences'), ('certifications'),
    ('languages'), ('cv_settings')
),
actual_index_structure AS (
  SELECT
    t.relname AS table_name,
    i.relname AS index_name,
    am.amname AS access_method,
    ix.indisunique AS is_unique,
    ix.indisprimary AS is_primary,
    ix.indisvalid AS is_valid,
    ix.indisready AS is_ready,
    (ix.indpred IS NOT NULL) AS is_partial,
    (ix.indexprs IS NOT NULL) AS has_expressions,
    key_info.key_cols AS actual_cols,
    key_info.key_dirs AS actual_dirs,
    pg_catalog.pg_get_indexdef(ix.indexrelid) AS full_indexdef
  FROM pg_catalog.pg_index ix
  JOIN pg_catalog.pg_class t ON t.oid = ix.indrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = t.relnamespace AND n.nspname = 'public'
  JOIN cms_table_filter tf ON tf.table_name = t.relname
  JOIN pg_catalog.pg_class i ON i.oid = ix.indexrelid
  JOIN pg_catalog.pg_am am ON am.oid = i.relam
  CROSS JOIN LATERAL (
    SELECT
      array_agg(COALESCE(a.attname::text, '<expr>') ORDER BY k.ord) AS key_cols,
      array_agg(CASE WHEN (ix.indoption[k.ord - 1] & 1) = 1 THEN 'DESC' ELSE 'ASC' END ORDER BY k.ord) AS key_dirs
    FROM generate_series(1, ix.indnkeyatts) AS k(ord)
    LEFT JOIN pg_catalog.pg_attribute a
      ON a.attrelid = t.oid
     AND a.attnum = ix.indkey[k.ord - 1]
  ) key_info
),
fk_definitions AS (
  SELECT
    c.oid AS table_oid,
    c.relname AS table_name,
    con.conname AS fk_name,
    ref.relname AS referenced_table,
    (
      SELECT array_agg(u.attnum::smallint ORDER BY u.ord)
      FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
    ) AS fk_attnums_ordered,
    (
      SELECT array_agg(u.attnum::smallint ORDER BY u.attnum)
      FROM unnest(con.conkey) AS u(attnum)
    ) AS fk_attnums_sorted,
    array_length(con.conkey, 1) AS fk_col_count,
    (
      SELECT array_agg(a.attname::text ORDER BY u.ord)
      FROM unnest(con.conkey) WITH ORDINALITY AS u(attnum, ord)
      JOIN pg_catalog.pg_attribute a ON a.attrelid = c.oid AND a.attnum = u.attnum
    ) AS fk_col_names
  FROM pg_catalog.pg_constraint con
  JOIN pg_catalog.pg_class c ON c.oid = con.conrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  JOIN cms_table_filter tf ON tf.table_name = c.relname
  JOIN pg_catalog.pg_class ref ON ref.oid = con.confrelid
  WHERE con.contype = 'f'
),
fk_index_coverage AS (
  SELECT
    fk.table_name,
    fk.fk_name,
    fk.referenced_table,
    fk.fk_col_names,
    exact_cov.exact_indexes,
    permuted_cov.permuted_indexes
  FROM fk_definitions fk
  LEFT JOIN LATERAL (
    SELECT string_agg(i.relname, ', ' ORDER BY i.relname) AS exact_indexes
    FROM pg_catalog.pg_index ix
    JOIN pg_catalog.pg_class i ON i.oid = ix.indexrelid
    JOIN pg_catalog.pg_am am ON am.oid = i.relam
    WHERE ix.indrelid = fk.table_oid
      AND ix.indisvalid
      AND ix.indisready
      AND ix.indpred IS NULL
      AND ix.indexprs IS NULL
      AND am.amname = 'btree'
      AND ix.indnkeyatts >= fk.fk_col_count
      AND (
        SELECT array_agg(ix.indkey[g - 1]::smallint ORDER BY g)
        FROM generate_series(1, fk.fk_col_count) AS g
      ) = fk.fk_attnums_ordered
  ) exact_cov ON true
  LEFT JOIN LATERAL (
    SELECT string_agg(i.relname, ', ' ORDER BY i.relname) AS permuted_indexes
    FROM pg_catalog.pg_index ix
    JOIN pg_catalog.pg_class i ON i.oid = ix.indexrelid
    JOIN pg_catalog.pg_am am ON am.oid = i.relam
    WHERE ix.indrelid = fk.table_oid
      AND ix.indisvalid
      AND ix.indisready
      AND ix.indpred IS NULL
      AND ix.indexprs IS NULL
      AND am.amname = 'btree'
      AND ix.indnkeyatts >= fk.fk_col_count
      AND (
        SELECT array_agg(ix.indkey[g - 1]::smallint ORDER BY g)
        FROM generate_series(1, fk.fk_col_count) AS g
      ) <> fk.fk_attnums_ordered
      AND (
        SELECT array_agg(ix.indkey[g - 1]::smallint ORDER BY ix.indkey[g - 1])
        FROM generate_series(1, fk.fk_col_count) AS g
      ) = fk.fk_attnums_sorted
  ) permuted_cov ON true
)
SELECT
  '04A_CMS_INDEX_STRUCTURE' AS check_section,
  COALESCE(e.table_name, a.table_name) AS table_name,
  COALESCE(e.expected_name, a.index_name) AS index_or_fk_name,
  a.is_unique,
  a.is_valid,
  a.is_partial,
  a.actual_cols,
  a.actual_dirs,
  a.full_indexdef AS details,
  CASE
    WHEN e.expected_name IS NOT NULL AND a.index_name IS NULL
      THEN 'ABSENT : Index CMS attendu non encore créé'
    WHEN e.expected_name IS NOT NULL AND (NOT a.is_valid OR NOT a.is_ready)
      THEN 'CRITIQUE : Index présent mais INVALIDE ou NON PRÊT'
    WHEN e.expected_name IS NOT NULL AND (a.is_partial OR a.has_expressions)
      THEN 'ERREUR : Index partiel ou fonctionnel alors qu''un index complet sur colonnes est attendu'
    WHEN e.expected_name IS NOT NULL AND a.access_method IS DISTINCT FROM e.expected_am
      THEN format('ERREUR : Méthode d''accès "%s" différente de "%s"', a.access_method, e.expected_am)
    WHEN e.expected_name IS NOT NULL AND a.actual_cols IS DISTINCT FROM e.expected_cols
      THEN format('ERREUR : Ordre ou liste des colonnes clés %s différents de l''attendu %s', a.actual_cols, e.expected_cols)
    WHEN e.expected_name IS NOT NULL AND a.actual_dirs IS DISTINCT FROM e.expected_dirs
      THEN format('ERREUR : Directions de tri %s différentes de l''attendu %s', a.actual_dirs, e.expected_dirs)
    ELSE 'OK : Index valide, non partiel, colonnes et ordre conformes'
  END AS diagnostic
FROM expected_cms_indexes e
FULL OUTER JOIN actual_index_structure a
  ON a.table_name = e.table_name AND a.index_name = e.expected_name
UNION ALL
SELECT
  '04B_FK_INDEX_COVERAGE' AS check_section,
  fk.table_name,
  fk.fk_name AS index_or_fk_name,
  NULL::boolean AS is_unique,
  (fk.exact_indexes IS NOT NULL OR fk.permuted_indexes IS NOT NULL) AS is_valid,
  false AS is_partial,
  fk.fk_col_names AS actual_cols,
  NULL::text[] AS actual_dirs,
  format('Cible: public.%I — exact_prefix: %s | permuted_prefix: %s',
    fk.referenced_table,
    COALESCE(fk.exact_indexes, 'AUCUN'),
    COALESCE(fk.permuted_indexes, 'AUCUN')) AS details,
  CASE
    WHEN fk.exact_indexes IS NOT NULL
      THEN 'OK : Clé étrangère couverte dans l''ordre exact des colonnes par un index B-tree valide et non partiel'
    WHEN fk.permuted_indexes IS NOT NULL
      THEN 'AVERTISSEMENT : Clé étrangère composite couverte par un préfixe permuté (ordre des colonnes différent)'
    WHEN fk.table_name IN ('site_profile', 'cv_settings')
      THEN 'INFO : Clé étrangère sur table singleton (1 ligne) sans index dédié'
    ELSE 'AVERTISSEMENT : Clé étrangère non couverte par un index B-tree valide non partiel'
  END AS diagnostic
FROM fk_index_coverage fk
ORDER BY check_section, table_name, index_or_fk_name;


-- =============================================================================
-- CONTRÔLE 5 : LES 16 TRIGGERS MÉTIER DES 10 TABLES CMS (TIMING, ÉVÉNEMENTS, FONCTION, ARGUMENTS, ÉTAT)
-- Limité strictement aux 10 tables CMS (hors triggers internes PostgreSQL).
-- =============================================================================
WITH cms_only_tables(table_name) AS (
  VALUES
    ('media_assets'), ('site_profile'), ('skill_categories'), ('skills'),
    ('projects'), ('educations'), ('experiences'), ('certifications'),
    ('languages'), ('cv_settings')
),
expected_triggers(table_name, trigger_name, expected_timing, expected_events, expected_function, expected_args) AS (
  VALUES
    ('media_assets',     'trg_media_assets_updated_at',        'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('media_assets',     'trg_media_assets_status_transition', 'BEFORE', 'INSERT OR UPDATE',  'enforce_media_status_transition',    ''),
    ('media_assets',     'trg_media_assets_not_in_use',        'BEFORE', 'UPDATE OR DELETE',  'enforce_media_not_in_use',           ''),
    ('site_profile',     'trg_site_profile_updated_at',        'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('site_profile',     'trg_site_profile_media_compat',      'BEFORE', 'INSERT OR UPDATE',  'enforce_media_bucket_compatibility', 'portfolio-media, avatar_media_id'),
    ('skill_categories', 'trg_skill_categories_updated_at',    'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('skills',           'trg_skills_updated_at',              'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('skills',           'trg_skills_media_compat',            'BEFORE', 'INSERT OR UPDATE',  'enforce_media_bucket_compatibility', 'portfolio-media, icon_media_id'),
    ('projects',         'trg_projects_updated_at',            'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('projects',         'trg_projects_media_compat',          'BEFORE', 'INSERT OR UPDATE',  'enforce_media_bucket_compatibility', 'portfolio-media, cover_media_id'),
    ('educations',       'trg_educations_updated_at',          'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('experiences',      'trg_experiences_updated_at',         'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('certifications',   'trg_certifications_updated_at',      'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('languages',        'trg_languages_updated_at',           'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('cv_settings',      'trg_cv_settings_updated_at',         'BEFORE', 'UPDATE',            'set_updated_at',                     ''),
    ('cv_settings',      'trg_cv_settings_media_compat',       'BEFORE', 'INSERT OR UPDATE',  'enforce_media_bucket_compatibility', 'portfolio-cv, pdf_media_id')
),
actual_triggers AS (
  SELECT
    c.relname AS table_name,
    t.tgname AS trigger_name,
    CASE
      WHEN (t.tgtype & 2) <> 0 THEN 'BEFORE'
      WHEN (t.tgtype & 64) <> 0 THEN 'INSTEAD OF'
      ELSE 'AFTER'
    END AS actual_timing,
    array_to_string(
      ARRAY[
        CASE WHEN (t.tgtype & 4) <> 0 THEN 'INSERT' END,
        CASE WHEN (t.tgtype & 16) <> 0 THEN 'UPDATE' END,
        CASE WHEN (t.tgtype & 8) <> 0 THEN 'DELETE' END,
        CASE WHEN (t.tgtype & 32) <> 0 THEN 'TRUNCATE' END
      ],
      ' OR '
    ) AS actual_events,
    p.proname AS actual_function,
    CASE
      WHEN t.tgnargs > 0 THEN
        array_to_string(
          array_remove(string_to_array(encode(t.tgargs, 'escape'), E'\\000'), ''),
          ', '
        )
      ELSE ''
    END AS actual_args,
    t.tgenabled AS tgenabled_code,
    CASE t.tgenabled
      WHEN 'O' THEN 'ENABLED (Origin/Local)'
      WHEN 'A' THEN 'ENABLED (Always)'
      WHEN 'R' THEN 'REPLICA_ONLY'
      WHEN 'D' THEN 'DISABLED'
      ELSE t.tgenabled::text
    END AS trigger_status,
    pg_catalog.pg_get_triggerdef(t.oid, true) AS full_trigger_def
  FROM pg_catalog.pg_trigger t
  JOIN pg_catalog.pg_class c ON c.oid = t.tgrelid
  JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace AND n.nspname = 'public'
  JOIN cms_only_tables ct ON ct.table_name = c.relname
  JOIN pg_catalog.pg_proc p ON p.oid = t.tgfoid
  WHERE NOT t.tgisinternal
)
SELECT
  '05_TRIGGERS' AS check_section,
  COALESCE(e.table_name, a.table_name) AS table_name,
  COALESCE(e.trigger_name, a.trigger_name) AS trigger_name,
  e.expected_timing,
  a.actual_timing,
  e.expected_events,
  a.actual_events,
  e.expected_function,
  a.actual_function,
  e.expected_args,
  a.actual_args,
  a.trigger_status,
  a.full_trigger_def,
  CASE
    WHEN a.trigger_name IS NULL
      THEN 'ABSENT : Trigger CMS attendu non encore créé'
    WHEN e.trigger_name IS NULL
      THEN 'AVERTISSEMENT : Trigger supplémentaire non prévu sur cette table CMS'
    WHEN a.tgenabled_code = 'D'
      THEN 'CRITIQUE : Trigger présent mais DÉSACTIVÉ (tgenabled = D)'
    WHEN a.tgenabled_code = 'R'
      THEN 'CRITIQUE : Trigger en mode REPLICA_ONLY (inactif lors des requêtes normales)'
    WHEN a.actual_timing IS DISTINCT FROM e.expected_timing
      OR a.actual_events IS DISTINCT FROM e.expected_events
      THEN format('ERREUR : Timing/événements "%s %s" différents de l''attendu "%s %s"',
        a.actual_timing, a.actual_events, e.expected_timing, e.expected_events)
    WHEN a.actual_function IS DISTINCT FROM e.expected_function
      THEN format('ERREUR : Fonction cible "%s" différente de l''attendu "%s"', a.actual_function, e.expected_function)
    WHEN a.actual_args IS DISTINCT FROM e.expected_args
      THEN format('ERREUR : Arguments du trigger "%s" différents de l''attendu "%s"', a.actual_args, e.expected_args)
    ELSE 'OK : Trigger actif et conforme (timing, événements, fonction et arguments)'
  END AS diagnostic
FROM expected_triggers e
FULL OUTER JOIN actual_triggers a
  ON a.table_name = e.table_name AND a.trigger_name = e.trigger_name
ORDER BY table_name, trigger_name;


-- =============================================================================
-- CONTRÔLE 6 : POLITIQUES RLS (13 TABLES DU PÉRIMÈTRE & `storage.objects` DES 2 BUCKETS CMS)
-- Distingue explicitement les vérifications STRUCTURELLES (présence des politiques attendues,
-- absence de politique inattendue ou dangereuse) des vérifications SÉMANTIQUES (qui requièrent
-- une inspection manuelle et des tests réels via l'API sous rôles anon/authenticated).
-- =============================================================================
WITH cms_tables_scope(table_name) AS (
  VALUES
    ('admin_users'), ('contact_messages'), ('cms_migrations'),
    ('media_assets'), ('site_profile'), ('skill_categories'), ('skills'),
    ('projects'), ('educations'), ('experiences'), ('certifications'),
    ('languages'), ('cv_settings')
),
expected_cms_policies(schemaname, tablename, policyname, expected_cmd) AS (
  VALUES
    ('public','cms_migrations','cms_migrations_select_admin','SELECT'),
    ('public','media_assets','media_assets_select','SELECT'),
    ('public','media_assets','media_assets_insert_admin','INSERT'),
    ('public','media_assets','media_assets_update_admin','UPDATE'),
    ('public','media_assets','media_assets_delete_admin','DELETE'),
    ('public','site_profile','site_profile_select_public','SELECT'),
    ('public','site_profile','site_profile_insert_admin','INSERT'),
    ('public','site_profile','site_profile_update_admin','UPDATE'),
    ('public','cv_settings','cv_settings_select_admin','SELECT'),
    ('public','cv_settings','cv_settings_insert_admin','INSERT'),
    ('public','cv_settings','cv_settings_update_admin','UPDATE'),
    ('public','skill_categories','skill_categories_select','SELECT'),
    ('public','skill_categories','skill_categories_insert_admin','INSERT'),
    ('public','skill_categories','skill_categories_update_admin','UPDATE'),
    ('public','skill_categories','skill_categories_delete_admin','DELETE'),
    ('public','skills','skills_select','SELECT'),
    ('public','skills','skills_insert_admin','INSERT'),
    ('public','skills','skills_update_admin','UPDATE'),
    ('public','skills','skills_delete_admin','DELETE'),
    ('public','projects','projects_select','SELECT'),
    ('public','projects','projects_insert_admin','INSERT'),
    ('public','projects','projects_update_admin','UPDATE'),
    ('public','projects','projects_delete_admin','DELETE'),
    ('public','educations','educations_select','SELECT'),
    ('public','educations','educations_insert_admin','INSERT'),
    ('public','educations','educations_update_admin','UPDATE'),
    ('public','educations','educations_delete_admin','DELETE'),
    ('public','experiences','experiences_select','SELECT'),
    ('public','experiences','experiences_insert_admin','INSERT'),
    ('public','experiences','experiences_update_admin','UPDATE'),
    ('public','experiences','experiences_delete_admin','DELETE'),
    ('public','certifications','certifications_select','SELECT'),
    ('public','certifications','certifications_insert_admin','INSERT'),
    ('public','certifications','certifications_update_admin','UPDATE'),
    ('public','certifications','certifications_delete_admin','DELETE'),
    ('public','languages','languages_select','SELECT'),
    ('public','languages','languages_insert_admin','INSERT'),
    ('public','languages','languages_update_admin','UPDATE'),
    ('public','languages','languages_delete_admin','DELETE'),
    ('storage','objects','storage_portfolio_admin_select','SELECT'),
    ('storage','objects','storage_portfolio_cv_active_pdf_read','SELECT'),
    ('storage','objects','storage_portfolio_admin_insert','INSERT'),
    ('storage','objects','storage_portfolio_admin_update','UPDATE'),
    ('storage','objects','storage_portfolio_admin_delete','DELETE')
),
relevant_policies AS (
  SELECT
    p.schemaname,
    p.tablename,
    p.policyname,
    p.permissive,
    p.roles,
    p.cmd,
    p.qual AS using_expression,
    p.with_check AS with_check_expression,
    (
      COALESCE(p.qual, '') ~* '\mis_admin\s*\('
      OR COALESCE(p.with_check, '') ~* '\mis_admin\s*\('
    ) AS calls_is_admin_directly
  FROM pg_catalog.pg_policies p
  WHERE (
      p.schemaname = 'public'
      AND p.tablename IN (SELECT table_name FROM cms_tables_scope)
    )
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
SELECT
  '06_RLS_POLICIES' AS check_section,
  COALESCE(e.schemaname, p.schemaname) AS schemaname,
  COALESCE(e.tablename, p.tablename) AS tablename,
  COALESCE(e.policyname, p.policyname) AS policyname,
  p.permissive,
  p.roles,
  COALESCE(p.cmd, e.expected_cmd) AS cmd,
  p.using_expression,
  p.with_check_expression,
  CASE
    WHEN p.policyname IS NULL
      THEN 'ABSENT (structurel) : Politique CMS attendue non encore créée'
    WHEN e.policyname IS NULL AND p.tablename NOT IN ('admin_users', 'contact_messages')
      THEN 'AVERTISSEMENT (structurel) : Politique inattendue dans le périmètre CMS — vérifier qu''elle n''élargit pas les accès par OR'
    WHEN p.schemaname = 'storage' AND p.tablename = 'objects'
         AND p.cmd IN ('SELECT', 'ALL')
         AND ('anon' = ANY(p.roles) OR 'public' = ANY(p.roles))
         AND COALESCE(p.using_expression, '') ~* 'portfolio-media'
      THEN 'CRITIQUE : Politique Storage autorisant anon à lister (SELECT) les objets de portfolio-media'
    WHEN p.schemaname = 'storage' AND p.tablename = 'objects'
         AND p.cmd IN ('SELECT', 'ALL')
         AND ('anon' = ANY(p.roles) OR 'public' = ANY(p.roles))
         AND COALESCE(p.using_expression, '') ~* 'portfolio-cv'
         AND COALESCE(p.using_expression, '') !~* '(is_active_public_cv_object|show_pdf_download)'
      THEN 'CRITIQUE : Politique Storage sur portfolio-cv autorisant anon sans vérification du PDF actif'
    WHEN p.schemaname = 'storage' AND p.tablename = 'objects'
         AND p.cmd = 'DELETE'
         AND COALESCE(p.using_expression, '') !~* 'can_delete_storage_object'
      THEN 'AVERTISSEMENT : Politique DELETE Storage sans garde-fou can_delete_storage_object() (risque de suppression d''un fichier utilisé)'
    WHEN p.schemaname = 'public' AND p.tablename = 'cv_settings'
         AND p.cmd IN ('SELECT', 'ALL')
         AND ('anon' = ANY(p.roles) OR 'public' = ANY(p.roles) OR NOT p.calls_is_admin_directly)
      THEN 'CRITIQUE : Politique SELECT sur cv_settings accessible aux non-admins (expose custom_sections masquées)'
    WHEN p.schemaname = 'public' AND p.tablename = 'media_assets'
         AND p.cmd IN ('SELECT', 'ALL')
         AND trim(COALESCE(p.using_expression, '')) IN ('true', '(true)')
      THEN 'CRITIQUE : Politique SELECT USING (true) sur media_assets (expose les médias non publiés)'
    WHEN p.cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
         AND p.tablename <> 'contact_messages'
         AND ('anon' = ANY(p.roles) OR 'public' = ANY(p.roles))
      THEN 'CRITIQUE : Politique d''écriture accordée à anon ou public hors contact_messages'
    WHEN p.cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
         AND p.tablename NOT IN ('contact_messages', 'admin_users')
         AND NOT p.calls_is_admin_directly
      THEN 'AVERTISSEMENT (sémantique) : Politique d''écriture sans appel direct à is_admin() — inspection manuelle requise'
    ELSE 'OK (structurel) : Politique présente et conforme — validation sémantique à confirmer par tests API anon/authenticated'
  END AS diagnostic
FROM expected_cms_policies e
FULL OUTER JOIN relevant_policies p
  ON p.schemaname = e.schemaname
 AND p.tablename = e.tablename
 AND p.policyname = e.policyname
ORDER BY schemaname, tablename, cmd, policyname;


-- =============================================================================
-- CONTRÔLE 7 : LES 12 FONCTIONS SQL DU PÉRIMÈTRE (SIGNATURES, SURCHARGES, PROPRIÉTAIRE,
--              SECURITY DEFINER, `search_path` DURCI AVEC `pg_temp`, DROITS EXECUTE)
-- Note : ordre SQL strict respecté (`LEFT JOIN LATERAL` placé AVANT `WHERE`).
-- =============================================================================
WITH expected_functions(proname, expected_arg_types, must_be_secdef, allow_public_or_anon_exec) AS (
  VALUES
    ('is_admin',                           '',           true,  true),
    ('is_publicly_visible_media',          'uuid',       true,  true),
    ('is_active_public_cv_object',         'text, text', true,  true),
    ('can_delete_storage_object',          'text, text', true,  false),
    ('get_public_cv_settings',             '',           true,  true),
    ('admin_list_media_assets',            '',           true,  false),
    ('detach_media_references',            'uuid',       true,  false),
    ('enforce_media_status_transition',    '',           true,  false),
    ('enforce_media_bucket_compatibility', '',           true,  false),
    ('enforce_media_not_in_use',           '',           true,  false),
    ('is_valid_cv_custom_sections',        'jsonb',      false, true),
    ('set_updated_at',                     '',           false, false)
),
actual_functions AS (
  SELECT
    p.oid AS fn_oid,
    p.proname,
    pg_catalog.oidvectortypes(p.proargtypes) AS arg_types_only,
    pg_catalog.pg_get_function_identity_arguments(p.oid) AS identity_args,
    pg_catalog.pg_get_userbyid(p.proowner) AS owner_role,
    r.rolsuper AS owner_is_superuser,
    p.prosecdef AS is_security_definer,
    p.provolatile AS volatility_code,
    sp.raw_search_path,
    sp.schemas_array,
    pg_catalog.pg_get_functiondef(p.oid) AS full_definition,
    EXISTS (
      SELECT 1
      FROM pg_catalog.aclexplode(COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))) acl
      WHERE acl.grantee = 0::oid AND acl.privilege_type = 'EXECUTE'
    ) AS exec_public_acl,
    pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE') AS exec_anon_effective,
    pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE') AS exec_authenticated_effective
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace AND n.nspname = 'public'
  JOIN pg_catalog.pg_roles r ON r.oid = p.proowner
  LEFT JOIN LATERAL (
    SELECT
      regexp_replace(cfg, '^search_path=', '') AS raw_search_path,
      ARRAY(
        SELECT trim(both ' "' from s)
        FROM unnest(string_to_array(regexp_replace(cfg, '^search_path=', ''), ',')) AS s
      ) AS schemas_array
    FROM unnest(COALESCE(p.proconfig, '{}'::text[])) AS cfg
    WHERE cfg LIKE 'search_path=%'
    LIMIT 1
  ) sp ON true
  WHERE p.prokind = 'f'
),
unexpected_overloads AS (
  SELECT
    e.proname,
    string_agg(a.arg_types_only, ' | ' ORDER BY a.arg_types_only) AS extra_signatures
  FROM expected_functions e
  JOIN actual_functions a
    ON a.proname = e.proname
   AND a.arg_types_only <> e.expected_arg_types
  GROUP BY e.proname
),
evaluated_functions AS (
  SELECT
    e.proname AS function_name,
    e.expected_arg_types,
    a.arg_types_only AS actual_arg_types,
    a.identity_args AS actual_identity_args,
    uo.extra_signatures AS unexpected_overload_signatures,
    (a.fn_oid IS NOT NULL) AS exists_in_db,
    a.owner_role,
    (a.owner_role IN ('postgres', 'supabase_admin') OR COALESCE(a.owner_is_superuser, false)) AS has_trusted_owner,
    e.must_be_secdef,
    e.allow_public_or_anon_exec,
    a.is_security_definer,
    a.raw_search_path,
    CASE
      WHEN a.raw_search_path IS NULL THEN false
      WHEN trim(both ' "' from a.raw_search_path) = '' THEN true
      WHEN array_length(a.schemas_array, 1) >= 2
           AND a.schemas_array[array_length(a.schemas_array, 1)] = 'pg_temp'
           AND a.schemas_array[1] <> 'pg_temp'
           AND NOT ('pg_temp' = ANY(a.schemas_array[1 : array_length(a.schemas_array, 1) - 1]))
           AND a.schemas_array <@ ARRAY['pg_catalog', 'public', 'storage', 'pg_temp']::text[]
        THEN true
      ELSE false
    END AS has_hardened_search_path,
    a.exec_public_acl,
    a.exec_anon_effective,
    a.exec_authenticated_effective,
    a.full_definition
  FROM expected_functions e
  LEFT JOIN actual_functions a
    ON a.proname = e.proname
   AND a.arg_types_only = e.expected_arg_types
  LEFT JOIN unexpected_overloads uo
    ON uo.proname = e.proname
)
SELECT
  '07_FUNCTIONS' AS check_section,
  function_name,
  expected_arg_types,
  actual_arg_types,
  actual_identity_args,
  unexpected_overload_signatures,
  exists_in_db,
  owner_role,
  has_trusted_owner,
  is_security_definer,
  must_be_secdef AS expected_security_definer,
  raw_search_path,
  has_hardened_search_path,
  exec_public_acl,
  exec_anon_effective,
  exec_authenticated_effective,
  CASE
    WHEN NOT exists_in_db
      THEN 'ABSENT : Fonction attendue (types d''arguments: "' || expected_arg_types || '") non encore créée'
    WHEN unexpected_overload_signatures IS NOT NULL
      THEN 'AVERTISSEMENT : Surcharge(s) inattendue(s) détectée(s) : ' || unexpected_overload_signatures
    WHEN is_security_definer AND NOT has_trusted_owner
      THEN format('CRITIQUE : Fonction SECURITY DEFINER détenue par un rôle non fiable ("%s")', owner_role)
    WHEN must_be_secdef AND NOT is_security_definer
      THEN 'CRITIQUE : Cette fonction doit être SECURITY DEFINER'
    WHEN is_security_definer AND NOT has_hardened_search_path
      THEN format('CRITIQUE : search_path="%s" non sécurisé (exigé : schémas de confiance uniquement et pg_temp explicitement en dernière position)', COALESCE(raw_search_path, 'NULL'))
    WHEN NOT allow_public_or_anon_exec AND (exec_public_acl OR exec_anon_effective)
      THEN 'CRITIQUE : Fonction interne ou d''administration exécutable par PUBLIC ou anon'
    ELSE 'OK : Signature, propriétaire, SECURITY DEFINER, search_path durci et droits EXECUTE conformes'
  END AS diagnostic,
  full_definition
FROM evaluated_functions
ORDER BY function_name;


-- =============================================================================
-- CONTRÔLE 8 : SUPABASE STORAGE (`portfolio-media` & `portfolio-cv`)
-- =============================================================================
WITH expected_buckets(bucket_id, expected_public, expected_limit, expected_mimes) AS (
  VALUES
    ('portfolio-media', true,  5242880::bigint, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']::text[]),
    ('portfolio-cv',    false, 5242880::bigint, ARRAY['application/pdf']::text[])
),
bucket_policies AS (
  SELECT
    b.bucket_id,
    COUNT(p.policyname) AS matching_policies_count,
    string_agg(p.policyname || ' [' || p.cmd || ']', ', ' ORDER BY p.policyname) AS policies_summary
  FROM expected_buckets b
  LEFT JOIN pg_catalog.pg_policies p
    ON p.schemaname = 'storage'
   AND p.tablename = 'objects'
   AND (
     COALESCE(p.qual, '') ~* ('\m' || b.bucket_id || '\M')
     OR COALESCE(p.with_check, '') ~* ('\m' || b.bucket_id || '\M')
   )
  GROUP BY b.bucket_id
)
SELECT
  '08_STORAGE_BUCKETS' AS check_section,
  e.bucket_id,
  (b.id IS NOT NULL) AS exists_in_storage,
  b.public AS actual_public,
  e.expected_public,
  b.file_size_limit AS actual_size_limit,
  e.expected_limit,
  b.allowed_mime_types AS actual_mime_types,
  e.expected_mimes,
  bp.matching_policies_count,
  bp.policies_summary,
  CASE
    WHEN b.id IS NULL
      THEN 'ABSENT : Bucket Storage non encore créé'
    WHEN b.public IS DISTINCT FROM e.expected_public
      THEN format('CRITIQUE : Visibilité public=%s (attendu: %s)', b.public, e.expected_public)
    WHEN b.file_size_limit IS DISTINCT FROM e.expected_limit
      THEN format('ERREUR : file_size_limit=%s (attendu: %s = 5 Mo)', b.file_size_limit, e.expected_limit)
    WHEN 'image/svg+xml' = ANY(COALESCE(b.allowed_mime_types, '{}'::text[]))
      THEN 'CRITIQUE : image/svg+xml est autorisé dans le bucket (risque XSS stocké)'
    WHEN b.allowed_mime_types IS NULL
         OR NOT (b.allowed_mime_types @> e.expected_mimes AND b.allowed_mime_types <@ e.expected_mimes)
      THEN 'ERREUR : Liste allowed_mime_types absente ou différente de la liste attendue'
    WHEN COALESCE(bp.matching_policies_count, 0) = 0
      THEN 'AVERTISSEMENT : Bucket présent mais aucune politique RLS sur storage.objects ne le mentionne'
    ELSE 'OK : Bucket et configuration conformes'
  END AS diagnostic
FROM expected_buckets e
LEFT JOIN storage.buckets b ON b.id = e.bucket_id
LEFT JOIN bucket_policies bp ON bp.bucket_id = e.bucket_id
ORDER BY e.bucket_id;


-- =============================================================================
-- CONTRÔLE 9 : RPC PUBLIQUE `public.get_public_cv_settings()` (0 ARGUMENT, MÊME RÈGLE `search_path`)
-- Note : ordre SQL strict respecté (`LEFT JOIN LATERAL` placé AVANT `WHERE`).
-- =============================================================================
WITH target_rpc AS (
  SELECT
    p.oid AS fn_oid,
    p.proname,
    p.pronargs,
    pg_catalog.oidvectortypes(p.proargtypes) AS arg_types_only,
    pg_catalog.pg_get_function_result(p.oid) AS return_type,
    pg_catalog.pg_get_userbyid(p.proowner) AS owner_role,
    r.rolsuper AS owner_is_superuser,
    p.prosecdef AS is_security_definer,
    p.provolatile AS volatility_code,
    sp.raw_search_path,
    sp.schemas_array,
    pg_catalog.pg_get_functiondef(p.oid) AS full_definition,
    EXISTS (
      SELECT 1
      FROM pg_catalog.aclexplode(COALESCE(p.proacl, pg_catalog.acldefault('f', p.proowner))) acl
      WHERE acl.grantee = 0::oid AND acl.privilege_type = 'EXECUTE'
    ) AS exec_public_acl,
    pg_catalog.has_function_privilege('anon', p.oid, 'EXECUTE') AS exec_anon_effective,
    pg_catalog.has_function_privilege('authenticated', p.oid, 'EXECUTE') AS exec_authenticated_effective
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace AND n.nspname = 'public'
  JOIN pg_catalog.pg_roles r ON r.oid = p.proowner
  LEFT JOIN LATERAL (
    SELECT
      regexp_replace(cfg, '^search_path=', '') AS raw_search_path,
      ARRAY(
        SELECT trim(both ' "' from s)
        FROM unnest(string_to_array(regexp_replace(cfg, '^search_path=', ''), ',')) AS s
      ) AS schemas_array
    FROM unnest(COALESCE(p.proconfig, '{}'::text[])) AS cfg
    WHERE cfg LIKE 'search_path=%'
    LIMIT 1
  ) sp ON true
  WHERE p.prokind = 'f'
    AND p.proname = 'get_public_cv_settings'
    AND p.pronargs = 0
    AND pg_catalog.oidvectortypes(p.proargtypes) = ''
),
evaluated_rpc AS (
  SELECT
    t.*,
    (t.owner_role IN ('postgres', 'supabase_admin') OR COALESCE(t.owner_is_superuser, false)) AS has_trusted_owner,
    CASE
      WHEN t.raw_search_path IS NULL THEN false
      WHEN trim(both ' "' from t.raw_search_path) = '' THEN true
      WHEN array_length(t.schemas_array, 1) >= 2
           AND t.schemas_array[array_length(t.schemas_array, 1)] = 'pg_temp'
           AND t.schemas_array[1] <> 'pg_temp'
           AND NOT ('pg_temp' = ANY(t.schemas_array[1 : array_length(t.schemas_array, 1) - 1]))
           AND t.schemas_array <@ ARRAY['pg_catalog', 'public', 'storage', 'pg_temp']::text[]
        THEN true
      ELSE false
    END AS has_hardened_search_path
  FROM target_rpc t
),
overloads AS (
  SELECT
    COUNT(*) AS overload_count,
    string_agg(pg_catalog.oidvectortypes(p.proargtypes), ' | ') AS overload_signatures
  FROM pg_catalog.pg_proc p
  JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace AND n.nspname = 'public'
  WHERE p.prokind = 'f'
    AND p.proname = 'get_public_cv_settings'
    AND p.pronargs > 0
)
SELECT
  '09_PUBLIC_RPC_ZERO_ARG' AS check_section,
  'public.get_public_cv_settings()' AS rpc_signature,
  (t.fn_oid IS NOT NULL) AS exists_zero_arg_function,
  ov.overload_count AS unexpected_overloads_count,
  ov.overload_signatures,
  t.owner_role,
  t.has_trusted_owner,
  t.return_type,
  t.is_security_definer,
  (t.volatility_code = 's') AS is_stable_read_only,
  t.raw_search_path,
  t.has_hardened_search_path,
  t.exec_public_acl,
  t.exec_anon_effective,
  t.exec_authenticated_effective,
  'NOTE : SQL Editor s''exécute sous postgres. Un test API réel avec VITE_SUPABASE_PUBLISHABLE_KEY (anon) est obligatoire pour prouver le filtrage.' AS verification_boundary,
  CASE
    WHEN t.fn_oid IS NULL
      THEN 'ABSENT : La fonction public.get_public_cv_settings() sans argument n''existe pas encore'
    WHEN ov.overload_count > 0
      THEN 'ERREUR : Surcharge(s) avec arguments détectée(s) : ' || ov.overload_signatures
    WHEN NOT t.is_security_definer
      THEN 'CRITIQUE : get_public_cv_settings() doit être SECURITY DEFINER car la table cv_settings est interdite à anon'
    WHEN NOT t.has_trusted_owner
      THEN format('CRITIQUE : Fonction SECURITY DEFINER détenue par un rôle non fiable ("%s")', t.owner_role)
    WHEN NOT t.has_hardened_search_path
      THEN format('CRITIQUE : search_path="%s" non sécurisé', COALESCE(t.raw_search_path, 'NULL'))
    WHEN t.exec_public_acl
      THEN 'AVERTISSEMENT : EXECUTE est encore accordé à PUBLIC (préférer anon, authenticated uniquement)'
    WHEN NOT t.exec_anon_effective OR NOT t.exec_authenticated_effective
      THEN 'ERREUR : Le droit EXECUTE effectif n''est pas accordé à la fois à anon et authenticated'
    WHEN t.full_definition !~* 'is_visible'
      THEN 'CRITIQUE : La définition de get_public_cv_settings() ne semble pas filtrer custom_sections sur is_visible'
    ELSE 'OK (structurel) : Signature 0-argument unique, propriétaire fiable, SECURITY DEFINER, search_path durci et EXECUTE conformes'
  END AS diagnostic
FROM overloads ov
LEFT JOIN evaluated_rpc t ON true;


-- =============================================================================
-- CONTRÔLE 10 : COHÉRENCE EXHAUSTIVE DES 117 COLONNES DES 10 TABLES CMS & POLITIQUES DEFAULT
-- Total exact : 11 + 21 + 7 + 11 + 14 + 12 + 14 + 11 + 8 + 8 = 117 colonnes.
-- Politiques `default_policy` :
--   - 'REQUIRED_EXACT' : valeur par défaut exacte obligatoire
--   - 'REQUIRED_ANY'   : valeur par défaut technique obligatoire (gen_random_uuid(), now())
--   - 'NONE'           : aucune valeur par défaut ne doit exister (actual_default IS NULL)
-- =============================================================================
WITH expected_schema(table_name, column_name, expected_udt, expected_nullable, default_policy, expected_default_pattern) AS (
  VALUES
    -- 1. media_assets (11)
    ('media_assets','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('media_assets','bucket_id','text','NO','NONE',NULL),
    ('media_assets','storage_path','text','NO','NONE',NULL),
    ('media_assets','file_name','text','NO','NONE',NULL),
    ('media_assets','alt_text','text','NO','REQUIRED_EXACT','^''''::text$'),
    ('media_assets','mime_type','text','NO','NONE',NULL),
    ('media_assets','size_bytes','int8','NO','NONE',NULL),
    ('media_assets','status','text','NO','REQUIRED_EXACT','^''pending_upload''::text$'),
    ('media_assets','last_error','text','YES','NONE',NULL),
    ('media_assets','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('media_assets','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 2. site_profile (21)
    ('site_profile','id','int4','NO','REQUIRED_EXACT','^1$'),
    ('site_profile','full_name','text','NO','NONE',NULL),
    ('site_profile','role_title','text','NO','NONE',NULL),
    ('site_profile','hero_eyebrow','text','NO','NONE',NULL),
    ('site_profile','tagline','text','NO','NONE',NULL),
    ('site_profile','location','text','NO','NONE',NULL),
    ('site_profile','hero_code_role','text','NO','NONE',NULL),
    ('site_profile','hero_code_city','text','NO','NONE',NULL),
    ('site_profile','hero_code_focus','text','NO','NONE',NULL),
    ('site_profile','avatar_media_id','uuid','YES','NONE',NULL),
    ('site_profile','about_eyebrow','text','NO','NONE',NULL),
    ('site_profile','about_title','text','NO','NONE',NULL),
    ('site_profile','about_paragraphs','jsonb','NO','REQUIRED_EXACT','^''\[\]''::jsonb$'),
    ('site_profile','about_stats','jsonb','NO','REQUIRED_EXACT','^''\[\]''::jsonb$'),
    ('site_profile','about_interests','jsonb','NO','REQUIRED_EXACT','^''\[\]''::jsonb$'),
    ('site_profile','email','text','YES','NONE',NULL),
    ('site_profile','phone','text','YES','NONE',NULL),
    ('site_profile','whatsapp','text','YES','NONE',NULL),
    ('site_profile','github_url','text','YES','NONE',NULL),
    ('site_profile','linkedin_url','text','YES','NONE',NULL),
    ('site_profile','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 3. skill_categories (7)
    ('skill_categories','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('skill_categories','slug','text','NO','NONE',NULL),
    ('skill_categories','title','text','NO','NONE',NULL),
    ('skill_categories','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('skill_categories','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('skill_categories','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('skill_categories','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 4. skills (11)
    ('skills','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('skills','category_id','uuid','NO','NONE',NULL),
    ('skills','name','text','NO','NONE',NULL),
    ('skills','icon_key','text','YES','NONE',NULL),
    ('skills','icon_media_id','uuid','YES','NONE',NULL),
    ('skills','status','text','NO','REQUIRED_EXACT','^''active''::text$'),
    ('skills','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('skills','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('skills','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('skills','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('skills','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 5. projects (14)
    ('projects','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('projects','slug','text','NO','NONE',NULL),
    ('projects','name','text','NO','NONE',NULL),
    ('projects','description','text','NO','NONE',NULL),
    ('projects','technologies','_text','NO','REQUIRED_EXACT','^''\{\}''::text\[\]$'),
    ('projects','status','text','YES','NONE',NULL),
    ('projects','cover_media_id','uuid','YES','NONE',NULL),
    ('projects','demo_url','text','YES','NONE',NULL),
    ('projects','repo_url','text','YES','NONE',NULL),
    ('projects','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('projects','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('projects','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('projects','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('projects','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 6. educations (12)
    ('educations','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('educations','title','text','NO','NONE',NULL),
    ('educations','institution','text','NO','NONE',NULL),
    ('educations','location','text','YES','NONE',NULL),
    ('educations','duration_label','text','YES','NONE',NULL),
    ('educations','period_label','text','YES','NONE',NULL),
    ('educations','description','text','YES','NONE',NULL),
    ('educations','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('educations','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('educations','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('educations','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('educations','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 7. experiences (14)
    ('experiences','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('experiences','role_title','text','NO','NONE',NULL),
    ('experiences','organization','text','NO','NONE',NULL),
    ('experiences','location','text','YES','NONE',NULL),
    ('experiences','duration_label','text','YES','NONE',NULL),
    ('experiences','period_label','text','YES','NONE',NULL),
    ('experiences','is_current','bool','NO','REQUIRED_EXACT','^false$'),
    ('experiences','description','text','YES','NONE',NULL),
    ('experiences','highlights','_text','NO','REQUIRED_EXACT','^''\{\}''::text\[\]$'),
    ('experiences','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('experiences','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('experiences','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('experiences','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('experiences','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 8. certifications (11)
    ('certifications','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('certifications','name','text','NO','NONE',NULL),
    ('certifications','issuer','text','NO','NONE',NULL),
    ('certifications','issue_date_label','text','YES','NONE',NULL),
    ('certifications','credential_id','text','YES','NONE',NULL),
    ('certifications','credential_url','text','YES','NONE',NULL),
    ('certifications','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('certifications','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('certifications','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('certifications','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('certifications','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 9. languages (8)
    ('languages','id','uuid','NO','REQUIRED_ANY','^gen_random_uuid\(\)$'),
    ('languages','name','text','NO','NONE',NULL),
    ('languages','level_label','text','NO','NONE',NULL),
    ('languages','sort_order','int4','NO','REQUIRED_EXACT','^0$'),
    ('languages','is_visible','bool','NO','REQUIRED_EXACT','^true$'),
    ('languages','show_on_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('languages','created_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    ('languages','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$'),
    -- 10. cv_settings (8)
    ('cv_settings','id','int4','NO','REQUIRED_EXACT','^1$'),
    ('cv_settings','headline','text','YES','NONE',NULL),
    ('cv_settings','summary','text','YES','NONE',NULL),
    ('cv_settings','show_structured_cv','bool','NO','REQUIRED_EXACT','^true$'),
    ('cv_settings','show_pdf_download','bool','NO','REQUIRED_EXACT','^true$'),
    ('cv_settings','pdf_media_id','uuid','YES','NONE',NULL),
    ('cv_settings','custom_sections','jsonb','NO','REQUIRED_EXACT','^''\[\]''::jsonb$'),
    ('cv_settings','updated_at','timestamptz','NO','REQUIRED_ANY','^(now\(\)|CURRENT_TIMESTAMP)$')
),
actual_columns AS (
  SELECT
    c.table_name,
    c.column_name,
    c.udt_name AS actual_udt,
    c.is_nullable AS actual_nullable,
    c.column_default AS actual_default
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
    AND c.table_name IN (
      'media_assets','site_profile','skill_categories','skills','projects',
      'educations','experiences','certifications','languages','cv_settings'
    )
)
SELECT
  '10_SCHEMA_COHERENCE_117_COLS' AS check_section,
  COUNT(*) OVER () AS total_rows_evaluated,
  COALESCE(e.table_name, a.table_name) AS table_name,
  COALESCE(e.column_name, a.column_name) AS column_name,
  e.expected_udt,
  a.actual_udt,
  e.expected_nullable,
  a.actual_nullable,
  e.default_policy,
  e.expected_default_pattern,
  a.actual_default,
  CASE
    WHEN a.column_name IS NULL
      THEN 'ABSENT : Table ou colonne attendue non encore créée'
    WHEN e.column_name IS NULL
      THEN 'ERREUR : Colonne surnuméraire inattendue présente dans la table'
    WHEN a.actual_udt IS DISTINCT FROM e.expected_udt
      THEN format('ERREUR : Type actuel "%s" différent du type attendu "%s"', a.actual_udt, e.expected_udt)
    WHEN a.actual_nullable IS DISTINCT FROM e.expected_nullable
      THEN format('ERREUR : Nullabilité actuelle "%s" différente de "%s"', a.actual_nullable, e.expected_nullable)
    WHEN e.default_policy = 'NONE' AND a.actual_default IS NOT NULL
      THEN format('ERREUR : Valeur DEFAULT inattendue "%s" (politique NONE)', a.actual_default)
    WHEN e.default_policy IN ('REQUIRED_EXACT', 'REQUIRED_ANY') AND a.actual_default IS NULL
      THEN format('ERREUR : Valeur DEFAULT obligatoire manquante (pattern: %s)', e.expected_default_pattern)
    WHEN e.default_policy IN ('REQUIRED_EXACT', 'REQUIRED_ANY') AND a.actual_default !~* e.expected_default_pattern
      THEN format('ERREUR : Valeur DEFAULT "%s" non conforme au pattern "%s"', a.actual_default, e.expected_default_pattern)
    ELSE 'OK'
  END AS diagnostic
FROM expected_schema e
FULL OUTER JOIN actual_columns a
  ON a.table_name = e.table_name AND a.column_name = e.column_name
ORDER BY
  CASE WHEN a.column_name IS NULL THEN 1 WHEN e.column_name IS NULL THEN 0 ELSE 2 END,
  COALESCE(e.table_name, a.table_name),
  COALESCE(e.column_name, a.column_name);
