-- Claude版 v0.3：アイテム図鑑・ホームの飾り・モンスター図鑑
--
--   items        … アイテムの一覧（ID・飾り場所・レア度）。絵や名前は画面側の src/config/items.ts
--   user_items   … 自分が持っているアイテムと個数（重なるほどレベルアップ）
--   profiles.decor        … ホームの飾り（飾り場所 → アイテムID）
--   quest_sessions.monster_no … 挑戦ごとに出てきたモンスター（モンスター図鑑に使う）
--
-- 【宝箱のルール】（src/config/rewards.ts と同じ値にすること）
--   木（1〜29分）  …… XP 20、アイテム1個（★1:70 / ★2:25 / ★3:5）
--   銀（30〜59分） …… XP 25、アイテム1個（★1:45 / ★2:40 / ★3:15）
--   金（60分〜）   …… XP 30、アイテム2個（★1:30 / ★2:45 / ★3:25 を2回）
--   予約達成 ……… おまけでもう1個（木と同じ出やすさ）
--   レベル ………… 1個でLv1、3個でLv2、6個でLv3（最大）


-- ===== アイテムの一覧 =====
create table public.items (
  id     text primary key,
  slot   text not null check (slot in ('sky', 'tent', 'banner', 'fireside', 'lamp', 'pet')),
  rarity smallint not null check (rarity between 1 and 3)
);

insert into public.items (id, slot, rarity) values
  ('sky-star', 'sky', 1), ('sky-comet', 'sky', 2), ('sky-moon', 'sky', 3),
  ('tent-cloth', 'tent', 1), ('tent-triangle', 'tent', 2), ('tent-castle', 'tent', 3),
  ('banner-stick', 'banner', 1), ('banner-flag', 'banner', 2), ('banner-gold', 'banner', 3),
  ('fire-kettle', 'fireside', 1), ('fire-marshmallow', 'fireside', 2), ('fire-pot', 'fireside', 3),
  ('lamp-candle', 'lamp', 1), ('lamp-lantern', 'lamp', 2), ('lamp-garland', 'lamp', 3),
  ('pet-pebble', 'pet', 1), ('pet-slime', 'pet', 2), ('pet-dragon', 'pet', 3);

alter table public.items enable row level security;
create policy "アイテムの一覧はだれでも読める" on public.items for select to authenticated using (true);
grant select on public.items to authenticated;


-- ===== 持っているアイテム =====
create table public.user_items (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  item_id      text not null references public.items (id),
  count        integer not null default 1 check (count >= 1),
  first_got_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.user_items enable row level security;
create policy "自分のアイテムを読める" on public.user_items for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.user_items to authenticated;
-- 増やすのは claim_reward 関数だけ


-- ===== ホームの飾り・出てきたモンスター =====
alter table public.profiles add column decor jsonb not null default '{}'::jsonb;
-- decor は画面から直接書き換えさせず、set_decor 関数（持っているかを確認する）だけで変える

alter table public.quest_sessions add column monster_no smallint check (monster_no between 1 and 3);


-- ===== 関数 =====

-- （内部用）個数からレベルを出す
create or replace function public.item_level(p_count integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select (case when p_count >= 1 then 1 else 0 end)
       + (case when p_count >= 3 then 1 else 0 end)
       + (case when p_count >= 6 then 1 else 0 end);
$$;


-- （内部用）重みにしたがってアイテムを1つ選ぶ
create or replace function public.roll_item(p_w1 integer, p_w2 integer, p_w3 integer)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_x      double precision := random() * (p_w1 + p_w2 + p_w3);
  v_rarity smallint;
  v_id     text;
begin
  if v_x < p_w1 then v_rarity := 1;
  elsif v_x < p_w1 + p_w2 then v_rarity := 2;
  else v_rarity := 3;
  end if;
  select id into v_id from public.items where rarity = v_rarity order by random() limit 1;
  return v_id;
end;
$$;
revoke execute on function public.roll_item(integer, integer, integer) from public, anon, authenticated;


-- （内部用）アイテムを1個あげて、結果（初めてか・レベルが上がったか）を返す
create or replace function public.give_item(p_uid uuid, p_item_id text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.user_items (user_id, item_id)
  values (p_uid, p_item_id)
  on conflict (user_id, item_id) do update set count = public.user_items.count + 1
  returning count into v_count;

  return json_build_object(
    'item_id', p_item_id,
    'count', v_count,
    'is_new', v_count = 1,
    'leveled_up', public.item_level(v_count) > public.item_level(v_count - 1));
end;
$$;
revoke execute on function public.give_item(uuid, text) from public, anon, authenticated;


-- クエストに挑戦：モンスターをランダムに決めて記録するように作り直す（ほかは前と同じ）
create or replace function public.start_quest(p_title text, p_today date)
returns public.quest_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_title text := btrim(p_title);
  v_quest uuid;
  v_res   uuid;
  v_row   public.quest_sessions;
begin
  if v_uid is null then raise exception 'ログインしていません'; end if;
  if v_title = '' or char_length(v_title) > 50 then
    raise exception 'クエスト名は1〜50文字で入力してください';
  end if;
  if exists (select 1 from public.quest_sessions where user_id = v_uid and ended_at is null) then
    raise exception 'すでにクエストに挑戦中です';
  end if;

  v_quest := public.ensure_quest(v_uid, v_title);

  select id into v_res
    from public.quest_reservations
   where user_id = v_uid and quest_id = v_quest
     and scheduled_date = p_today and fulfilled_at is null
   order by created_at
   limit 1;

  insert into public.quest_sessions (user_id, quest_id, reservation_id, monster_no)
  values (v_uid, v_quest, v_res, 1 + floor(random() * 3)::smallint)
  returning * into v_row;

  update public.quests
     set attempt_count = attempt_count + 1, last_attempted_at = v_row.started_at
   where id = v_quest;
  update public.profiles set last_active_at = now() where id = v_uid;

  return v_row;
end;
$$;


-- 報酬を受け取る：宝箱からアイテムが出るように作り直す
drop function if exists public.claim_reward(uuid, text, integer);

create function public.claim_reward(
  p_session_id   uuid,
  p_memo         text default null,
  p_declared_sec integer default null
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_s       public.quest_sessions;
  v_memo    text := nullif(btrim(coalesce(p_memo, '')), '');
  v_sec     integer;
  v_chest   text;
  v_xp      integer;
  v_honest  boolean := false;
  v_bonus   boolean;
  v_rolls   integer[];  -- [★1, ★2, ★3] の重みを3つずつ並べたもの
  v_items   json[] := '{}';
  v_drop    json;
  v_slot    text;
  v_decor   jsonb;
  v_profile public.profiles;
  i         integer;
begin
  select * into v_s
    from public.quest_sessions
   where id = p_session_id and user_id = v_uid
     and ended_at is not null and claimed_at is null
   for update;
  if not found then raise exception '受け取れる報酬が見つかりません'; end if;

  v_sec := coalesce(v_s.recorded_duration_sec, 0);

  -- 1分未満：報酬なしで閉じる
  if v_sec < 60 then
    update public.quest_sessions
       set declared_duration_sec = v_sec, memo_log = v_memo,
           reward_rarity = 'none', earned_xp = 0, claimed_at = now()
     where id = p_session_id;
    select * into v_profile from public.profiles where id = v_uid;
    return json_build_object(
      'earned_xp', 0, 'chest', 'none', 'honest', false, 'declared_sec', v_sec,
      'xp', v_profile.xp, 'items', '[]'::json, 'reservation_bonus', false, 'decor', v_profile.decor);
  end if;

  -- 1行日誌は必須
  if v_memo is null or char_length(v_memo) > 50 then
    raise exception '1行冒険日誌を1〜50文字で書いてください';
  end if;

  -- 自動帰還のときだけ、自己申告で作業時間を短くできる（1分〜記録時間の範囲）
  if v_s.is_auto_returned and p_declared_sec is not null then
    v_sec := greatest(60, least(p_declared_sec, v_sec));
    v_honest := v_sec < v_s.recorded_duration_sec;
  end if;

  -- 宝箱（作業時間で決まる）と、アイテムを引く回数・出やすさ
  if v_sec >= 3600 then
    v_chest := 'gold'; v_xp := 30; v_rolls := array[30, 45, 25, 30, 45, 25];
  elsif v_sec >= 1800 then
    v_chest := 'silver'; v_xp := 25; v_rolls := array[45, 40, 15];
  else
    v_chest := 'wood'; v_xp := 20; v_rolls := array[70, 25, 5];
  end if;

  -- 予約を達成した挑戦なら、おまけでもう1回
  v_bonus := v_s.reservation_id is not null;
  if v_bonus then v_rolls := v_rolls || array[70, 25, 5]; end if;

  -- アイテムを引く。空いている飾り場所には、自動で飾る
  select decor into v_decor from public.profiles where id = v_uid for update;
  for i in 0 .. (array_length(v_rolls, 1) / 3) - 1 loop
    v_drop := public.give_item(
      v_uid,
      public.roll_item(v_rolls[i * 3 + 1], v_rolls[i * 3 + 2], v_rolls[i * 3 + 3]));
    v_items := v_items || v_drop;
    select slot into v_slot from public.items where id = v_drop ->> 'item_id';
    if not (v_decor ? v_slot) then
      v_decor := v_decor || jsonb_build_object(v_slot, v_drop ->> 'item_id');
    end if;
  end loop;

  update public.quest_sessions
     set declared_duration_sec = v_sec, memo_log = v_memo, reward_rarity = v_chest,
         earned_xp = v_xp, claimed_at = now()
   where id = p_session_id;

  update public.quests
     set total_duration_sec = total_duration_sec + v_sec
   where id = v_s.quest_id;

  update public.profiles
     set xp = xp + v_xp, decor = v_decor, last_active_at = now()
   where id = v_uid
  returning * into v_profile;

  return json_build_object(
    'earned_xp', v_xp, 'chest', v_chest, 'honest', v_honest, 'declared_sec', v_sec,
    'xp', v_profile.xp, 'items', array_to_json(v_items), 'reservation_bonus', v_bonus,
    'decor', v_profile.decor);
end;
$$;

revoke execute on function public.claim_reward(uuid, text, integer) from public, anon;
grant execute on function public.claim_reward(uuid, text, integer) to authenticated;


-- ホームの飾り場所にアイテムを置く（p_item_id が null なら外す）。持っているものしか置けない
create or replace function public.set_decor(p_slot text, p_item_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_decor jsonb;
begin
  if v_uid is null then raise exception 'ログインしていません'; end if;
  if p_slot not in ('sky', 'tent', 'banner', 'fireside', 'lamp', 'pet') then
    raise exception '飾り場所が正しくありません';
  end if;

  if p_item_id is null then
    update public.profiles set decor = decor - p_slot where id = v_uid returning decor into v_decor;
    return v_decor;
  end if;

  if not exists (
    select 1
      from public.user_items ui
      join public.items it on it.id = ui.item_id
     where ui.user_id = v_uid and ui.item_id = p_item_id and it.slot = p_slot
  ) then
    raise exception 'そのアイテムはここに飾れません';
  end if;

  update public.profiles
     set decor = decor || jsonb_build_object(p_slot, p_item_id)
   where id = v_uid
  returning decor into v_decor;
  return v_decor;
end;
$$;

revoke execute on function public.set_decor(text, text) from public, anon;
grant execute on function public.set_decor(text, text) to authenticated;
