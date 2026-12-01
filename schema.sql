create table profiles(id uuid primary key references auth.users on delete cascade, role text not null default 'student');
create table tests(id bigint generated always as identity primary key, title text not null, minutes int not null default 180, published boolean not null default false);
create table questions(id bigint generated always as identity primary key, test_id bigint not null references tests on delete cascade, n int not null, part text, q text not null, options jsonb not null, multi boolean not null default false, marks numeric not null default 1, neg numeric not null default 0);
create table answer_keys(question_id bigint primary key references questions on delete cascade, answer jsonb not null, sol text);
create table attempts(id bigint generated always as identity primary key, user_id uuid not null default auth.uid(), test_id bigint references tests on delete cascade, answers jsonb, score numeric, max_score numeric, result jsonb, created_at timestamptz default now());
alter table profiles enable row level security; alter table tests enable row level security; alter table questions enable row level security; alter table answer_keys enable row level security; alter table attempts enable row level security;
create function is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create policy p_read on profiles for select using (id=auth.uid() or is_admin());
create policy t_read on tests for select using (published or is_admin());
create policy t_admin on tests for all using (is_admin()) with check (is_admin());
create policy q_read on questions for select using (is_admin() or exists(select 1 from tests t where t.id=test_id and t.published));
create policy q_admin on questions for all using (is_admin()) with check (is_admin());
create policy k_admin on answer_keys for all using (is_admin()) with check (is_admin());
create policy a_read on attempts for select using (user_id=auth.uid() or is_admin());
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id) values(new.id); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
-- Students never see answers until they submit; scoring happens here on the server.
create function submit_attempt(p_test bigint, p_ans jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare r record; s numeric:=0; m numeric:=0; res jsonb:='[]'; ua text[]; ca text[]; st text; d numeric;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if not exists(select 1 from tests where id=p_test and (published or is_admin())) then raise exception 'test not available'; end if;
  for r in select q.id,q.marks,q.neg,k.answer,k.sol from questions q join answer_keys k on k.question_id=q.id where q.test_id=p_test order by q.n loop
    m:=m+r.marks;
    select coalesce(array_agg(x order by x),'{}') into ua from jsonb_array_elements_text(coalesce(p_ans->r.id::text,'[]'::jsonb)) x;
    select coalesce(array_agg(x order by x),'{}') into ca from jsonb_array_elements_text(r.answer) x;
    if cardinality(ua)=0 then st:='skipped'; d:=0;
    elsif ua=ca then st:='correct'; d:=r.marks;
    else st:='wrong'; d:=-abs(r.neg); end if;
    s:=s+d;
    res:=res||jsonb_build_array(jsonb_build_object('id',r.id,'status',st,'answer',r.answer,'sol',r.sol));
  end loop;
  insert into attempts(user_id,test_id,answers,score,max_score,result) values(auth.uid(),p_test,p_ans,s,m,res);
  return jsonb_build_object('score',s,'max',m,'result',res);
end $$;
grant execute on function submit_attempt(bigint,jsonb) to authenticated;
