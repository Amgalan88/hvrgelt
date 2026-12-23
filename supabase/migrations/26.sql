-- ============================================================
--  hvrgelt — Migration 26: Үйлчлүүлэгч захиалга үүсгэж чадахгүй байсныг засна
--  Supabase Dashboard → SQL Editor → хуулж RUN дарна. Дахин ажиллуулж болно.
-- ============================================================
--
--  orders.payment_status анхны утга нь 'хүлээгдэж байна' (migration 14).
--  guard_order (22, 24, 25) хоосон биш утга бүрийг татгалздаг байсан тул
--  үйлчлүүлэгчийн захиалга бүр алдаа өгч байв. Анхны утгыг зөвшөөрнө,
--  бусад утгыг ('төлөгдсөн' г.м.) урьдын адил зөвхөн сервер тавина.
-- ============================================================

create or replace function public.guard_order() returns trigger
language plpgsql as $$
declare
  t jsonb;
  base numeric; min_km numeric; incl numeric; km numeric; floor_price numeric;
begin
  if public.is_staff() or auth.role() = 'service_role' then return new; end if;

  if tg_op = 'INSERT' then
    if not exists (
      select 1 from customers c where c.id = new.customer_id and c.phone_verified_at is not null
    ) then
      raise exception 'Утасны дугаараа баталгаажуулна уу';
    end if;
    if new.status not in ('шинэ', 'төлбөр хүлээж байна') then raise exception 'Буруу төлөв'; end if;
    if coalesce(new.payment_status, '') not in ('', 'хүлээгдэж байна') then raise exception 'Төлбөрийн төлөвийг сервер тавина'; end if;
    if new.status = 'төлбөр хүлээж байна' then
      if new.from_lat is null or new.to_lat is null then raise exception 'Байршилгүй захиалгын үнийг оператор тавина'; end if;
      select value::jsonb into t from settings where key = 'tariff_goods';
      base   := coalesce((t ->> 'base')::numeric, 1500);
      min_km := least(
        coalesce((t ->> 'perKm')::numeric, 1500),
        coalesce((t ->> 'perKm2')::numeric, 1200),
        coalesce((t ->> 'perKm3')::numeric, 1000));
      incl   := coalesce((t ->> 'includedKm')::numeric, 0);
      km := 2 * 6371 * asin(sqrt(
              power(sin(radians(new.to_lat - new.from_lat) / 2), 2) +
              cos(radians(new.from_lat)) * cos(radians(new.to_lat)) * power(sin(radians(new.to_lng - new.from_lng) / 2), 2)));
      floor_price := (base + min_km * greatest(0, km - incl)) * 0.9;
      if new.price < floor_price then raise exception 'Үнэ буруу байна'; end if;
    end if;
    return new;
  end if;

  if new.price is distinct from old.price or new.distance is distinct from old.distance
     or new.payment_status is distinct from old.payment_status or new.payment_method is distinct from old.payment_method
     or new.paid_at is distinct from old.paid_at or new.customer_id is distinct from old.customer_id then
    raise exception 'Энэ талбарыг өөрчлөх эрхгүй';
  end if;

  if public.app_role() = 'customer' then
    if new.status is distinct from old.status and not (
         (old.status = 'үнэ батлах' and new.status = 'төлбөр хүлээж байна')
      or (new.status = 'цуцлагдсан' and old.status in ('шинэ', 'үнэ батлах', 'төлбөр хүлээж байна', 'жолооч хайж байна', 'томилогдсон'))
    ) then raise exception 'Төлвийг ингэж өөрчлөх боломжгүй'; end if;
    if new.courier_id is distinct from old.courier_id and new.status <> 'цуцлагдсан' then raise exception 'Хүргэгчийг оператор томилно'; end if;
  elsif public.app_role() = 'courier' then
    if old.status = 'жолооч хайж байна' and new.status = 'томилогдсон' then
      if not exists (
        select 1 from couriers c where c.id = public.app_uid() and c.phone_verified_at is not null
      ) then
        raise exception 'Утасны дугаараа баталгаажуулна уу';
      end if;
    end if;
    if new.status is distinct from old.status and not (
         (old.status = 'жолооч хайж байна' and new.status = 'томилогдсон' and old.courier_id is null and new.courier_id = public.app_uid())
      or (old.status = 'томилогдсон' and new.status = 'авсан')
      or (old.status = 'авсан' and new.status = 'хүргэгдсэн')
    ) then raise exception 'Төлвийг ингэж өөрчлөх боломжгүй'; end if;
  else
    raise exception 'Эрхгүй';
  end if;
  return new;
end $$;
