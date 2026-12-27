-- ═══════════════════════════════════════════════════════════════════
-- 27.sql — ХАЯГИЙН ДУУТ ТАЙЛБАР
--
--  Supabase → SQL Editor → бүгдийг хуулж Run. Дахин ажиллуулахад аюулгүй.
--
--  • orders.from_voice_url — авах хаягийн дуут тайлбар (30 секунд хүртэл)
--  • orders.to_voice_url   — хүргэх хаягийн дуут тайлбар
--
--  Апп энэ migration-гүйгээр ч ажиллана: "Дуут тайлбар" хэсэг л харагдахгүй.
-- ═══════════════════════════════════════════════════════════════════

begin;

alter table orders add column if not exists from_voice_url text;
alter table orders add column if not exists to_voice_url   text;

-- Зөвхөн аудио холбоос / богино бичлэг (хэт том өгөгдөл оруулахаас сэргийлнэ)
alter table orders drop constraint if exists orders_voice_ok;
alter table orders add constraint orders_voice_ok check (
  (from_voice_url is null or (length(from_voice_url) <= 700000 and from_voice_url ~ '^(https://|data:audio/)'))
  and
  (to_voice_url is null or (length(to_voice_url) <= 700000 and to_voice_url ~ '^(https://|data:audio/)'))
);

commit;

-- API шинэ баганыг шууд таньна
notify pgrst, 'reload schema';

-- Шалгах — хоёул ✅ гарвал амжилттай
select c.name as "юу",
       case when exists (select 1 from information_schema.columns
                          where table_schema = 'public' and table_name = 'orders' and column_name = c.name)
            then '✅' else '❌' end as "төлөв"
  from (values ('from_voice_url'), ('to_voice_url')) as c(name);
