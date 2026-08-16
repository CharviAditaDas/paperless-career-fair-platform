-- 04_set_demo_password.sql
-- Kiosk — Paperless Career Fair Platform
--
-- Sets one password across every seeded demo account.
-- The demo data ships with the password  KioskDemo#2026
-- Run this to replace it with your own before sharing the URL.
--
-- 1. Change 'YourNewPassword#2026' below to whatever you want.
-- 2. Run the whole file.
--
-- pgcrypto's bcrypt output is the same format the application verifies
-- against, so this is a genuine password change, not a workaround.

create extension if not exists pgcrypto;

update public.users
set password_hash = crypt('YourNewPassword#2026', gen_salt('bf', 12));

-- Confirms every account was updated and no plaintext slipped through.
select count(*) as accounts_updated,
       count(*) filter (where password_hash like '$2%') as properly_hashed
from public.users;
