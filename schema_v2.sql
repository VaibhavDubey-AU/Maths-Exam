-- Run AFTER schema.sql (safe on a fresh project or one that already ran schema.sql).
alter table profiles add column name text;
alter table questions add column topic text;
alter table attempts add column started_at timestamptz default now(), add column deadline timestamptz,
  add column submitted boolean not null default true, add column late boolean not null default false;

create or replace function new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,name) values(new.id, coalesce(nullif(new.raw_user_meta_data->>'name',''),'Student')); return new; end $$;

drop function submit_attempt(bigint,jsonb);  -- replaced by start_attempt + finish_attempt (server-side timing)

create function start_attempt(p_test bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare a attempts; mins int;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select minutes into mins from tests where id=p_test and (published or is_admin());
  if mins is null then raise exception 'test not available'; end if;
  select * into a from attempts where user_id=auth.uid() and test_id=p_test and not submitted and deadline>now() order by id desc limit 1;
  if a.id is null then
    insert into attempts(user_id,test_id,answers,submitted,started_at,deadline)
    values(auth.uid(),p_test,'{}',false,now(),now()+make_interval(mins=>mins)) returning * into a;
  end if;
  return jsonb_build_object('attempt_id',a.id,'seconds_left',greatest(0,extract(epoch from a.deadline-now())::int));
end $$;

create function finish_attempt(p_attempt bigint, p_ans jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare a attempts; r record; s numeric:=0; m numeric:=0; res jsonb:='[]'; ua text[]; ca text[]; st text; d numeric; lt boolean;
begin
  select * into a from attempts where id=p_attempt and user_id=auth.uid() and not submitted;
  if a.id is null then raise exception 'attempt not found or already submitted'; end if;
  for r in select q.id,q.topic,q.marks,q.neg,k.answer,k.sol from questions q join answer_keys k on k.question_id=q.id where q.test_id=a.test_id order by q.n loop
    m:=m+r.marks;
    select coalesce(array_agg(x order by x),'{}') into ua from jsonb_array_elements_text(coalesce(p_ans->r.id::text,'[]'::jsonb)) x;
    select coalesce(array_agg(x order by x),'{}') into ca from jsonb_array_elements_text(r.answer) x;
    if cardinality(ua)=0 then st:='skipped'; d:=0;
    elsif ua=ca then st:='correct'; d:=r.marks;
    else st:='wrong'; d:=-abs(r.neg); end if;
    s:=s+d;
    res:=res||jsonb_build_array(jsonb_build_object('id',r.id,'topic',r.topic,'status',st,'answer',r.answer,'sol',r.sol));
  end loop;
  lt:=now()>a.deadline+interval '90 seconds';  -- submitted after the time limit: kept, but excluded from the leaderboard
  update attempts set answers=p_ans,score=s,max_score=m,result=res,submitted=true,late=lt where id=p_attempt;
  return jsonb_build_object('score',s,'max',m,'late',lt,'result',res);
end $$;

create function leaderboard(p_test bigint) returns table(rank bigint, name text, score numeric, max_score numeric, me boolean)
language sql security definer stable set search_path=public as $$
  select rank() over (order by b.score desc), coalesce(p.name,'Student'), b.score, b.max_score, b.user_id=auth.uid()
  from (select distinct on (user_id) user_id,score,max_score from attempts where test_id=p_test and submitted and not late order by user_id,score desc) b
  join profiles p on p.id=b.user_id order by 1 limit 50 $$;

create function my_topic_stats() returns table(topic text, correct bigint, wrong bigint, skipped bigint) language sql stable as $$
  select coalesce(r->>'topic','Untagged'), count(*) filter (where r->>'status'='correct'), count(*) filter (where r->>'status'='wrong'), count(*) filter (where r->>'status'='skipped')
  from attempts a, jsonb_array_elements(a.result) r where a.user_id=auth.uid() and a.submitted group by 1 $$;

grant execute on function start_attempt(bigint), finish_attempt(bigint,jsonb), leaderboard(bigint), my_topic_stats() to authenticated;
