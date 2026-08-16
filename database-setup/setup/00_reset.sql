-- 00_reset.sql
-- Kiosk — Paperless Career Fair Platform
--
-- Wipes everything so you can start the setup over from scratch.
-- ONLY run this if something went wrong and you want a clean database.
-- It deletes all tables and all data in the public schema.
--
-- Works on any PostgreSQL provider: Neon, Supabase, Railway, Aiven, local.

drop schema if exists public cascade;
create schema public;

-- Restore the default grant. Harmless if the role set differs by provider.
grant all on schema public to public;
