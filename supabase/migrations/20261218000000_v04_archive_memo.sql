-- Claude版 v0.4：クエストを「しまう」・1行日誌を任意に（書くと XP+5）・server_now の安全設定
--
-- 【変えたルール】（src/config/rewards.ts と同じ値にすること）
--   1行日誌 …… 必須 → 任意。書いたときだけ XP +5（MEMO_BONUS_XP）
--   宝箱・アイテムのルールは v0.3 のまま


-- ===== 1) クエストを一覧から「しまう」（記録は残す） =====
alter table public.quests add column is_archived boolean not null default false;
grant update (is_archived) on public.quests to authenticated;


-- ===== 2) しまったクエストに、また挑戦・予約したら一覧に戻す =====
create or replace function public.ensure_quest(p_uid uuid, p_title text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.quests (user_id, title)
  values (p_uid, p_title)
  on conflict (user_id, title) do update set title = excluded.title, is_archived = false
  returning id into v_id;
  return v_id;
end;
$$;
revoke execute on function public.ensure_quest(uuid, text) from public, anon, authenticated;


-- ===== 3) 報酬を受け取る：1行日誌を任意にする（書けば XP+5） =====
create or replace function public.claim_reward(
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
  v_uid        uuid := auth.uid();
  v_s          public.quest_sessions;
  v_memo       text := nullif(btrim(coalesce(p_memo, '')), '');
  v_sec        integer;
  v_chest      text;
  v_xp         integer;
  v_memo_bonus integer;
  v_honest     boolean := false;
  v_bonus      boolean;
  v_rolls      integer[];  -- [★1, ★2, ★3] の重みを3つずつ並べたもの
  v_items      json[] := '{}';
  v_drop       json;
  v_slot       text;
  v_decor      jsonb;
  v_profile    public.profiles;
  i            integer;
begin
  select * into v_s
    from public.quest_sessions
   where id = p_session_id and user_id = v_uid
     and ended_at is not null and claimed_at is null
   for update;
  if not found then raise exception '受け取れる報酬が見つかりません'; end if;

  -- 1行日誌は任意。書くなら50文字まで
  if v_memo is not null and char_length(v_memo) > 50 then
    raise exception '1行日誌は50文字までです';
  end if;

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
      'xp', v_profile.xp, 'items', '[]'::json, 'reservation_bonus', false,
      'memo_bonus_xp', 0, 'decor', v_profile.decor);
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

  -- 日誌を書いたら XP+5
  v_memo_bonus := case when v_memo is not null then 5 else 0 end;
  v_xp := v_xp + v_memo_bonus;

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
    'memo_bonus_xp', v_memo_bonus, 'decor', v_profile.decor);
end;
$$;

revoke execute on function public.claim_reward(uuid, text, integer) from public, anon;
grant execute on function public.claim_reward(uuid, text, integer) to authenticated;


-- ===== 4) server_now の search_path を固定する（Supabase のセキュリティ診断の指摘） =====
alter function public.server_now() set search_path = '';
