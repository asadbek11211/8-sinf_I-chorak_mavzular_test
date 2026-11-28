# Kompyuter savodxonligi (8-sinf) — Netlify + Supabase joylash qo‘llanmasi

## 1. Supabase bazasini tayyorlash
Mavjud Supabase loyihangizdagi **SQL Editor** da `supabase_schema.sql` faylini ishga tushiring (`ks_users` va `ks_attempts` jadvallari yaratiladi, DRF Academy jadvallariga tegmaydi).

## 2. GitHub va Netlify ga joylash
1. GitHub da yangi repozitoriy ochib, ushbu papkadagi barcha fayllarni (jumladan `src/` papkasini ham) yuklang.
2. Netlify da **Add new site -> Import an existing project -> GitHub** orqali ulang.
3. **Environment variables** ga qo‘shing:
   - `VITE_SUPABASE_URL` = Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = Supabase Publishable key (`sb_publishable_...`)
4. **Deploy** bosing!

## Standart Mentor kirishi
- Login: `mentor`
- Parol: `mentor2026`
