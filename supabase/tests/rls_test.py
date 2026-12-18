"""
Privacy-rule tests for the Supabase migrations, run against a throwaway local
Postgres (pgserver), with small stand-ins for Supabase's auth and storage.

Run:  python3 supabase/tests/rls_test.py
Needs: pip install pgserver
"""

import glob
import os
import sys
import tempfile
import uuid

import subprocess

import pgserver
from pgserver.postgres_server import POSTGRES_BIN_PATH

HERE = os.path.dirname(os.path.abspath(__file__))
MIGRATIONS = sorted(glob.glob(os.path.join(HERE, "..", "migrations", "*.sql")))

# Minimal stand-ins for what Supabase provides.
SUPABASE_STUBS = """
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema extensions;
-- pgcrypto isn't bundled with pgserver; this stand-in returns random bytes too.
create function extensions.gen_random_bytes(n int) returns bytea language sql volatile as
  $$ select substring(decode(replace(gen_random_uuid()::text, '-', '') ||
       replace(gen_random_uuid()::text, '-', ''), 'hex') from 1 for n) $$;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable security definer as
  $$ select jsonb_build_object('email', (select email from auth.users where id = auth.uid())) $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean,
  file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(),
  bucket_id text, name text, owner uuid, metadata jsonb, created_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as
  $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema public, auth, storage, extensions to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
grant execute on all functions in schema storage to anon, authenticated;
"""

# Supabase grants the app's roles access to storage. Table access in public
# comes only from the migrations, as on a new Supabase project.
GRANTS = """
grant select, insert, update, delete on storage.objects to authenticated;
"""

failures = []


def check(name, cond):
    print(("  ok   " if cond else "  FAIL ") + name)
    if not cond:
        failures.append(name)


def main():
    tmp = tempfile.mkdtemp(prefix="ripped-rls-")
    srv = pgserver.get_server(tmp, cleanup_mode="delete")
    srv.psql("create database t;")

    def psql(command):
        """Run psql, returning stdout and stderr together (errors included)."""
        r = subprocess.run([str(POSTGRES_BIN_PATH / "psql"), srv.get_uri()], input=command.encode(),
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        return r.stdout.decode("utf-8")

    def sql(q, uid=None, role="authenticated"):
        """Run as a signed-in user (uid) under the authenticated role."""
        prefix = ""
        if uid is not None:
            prefix = f"set role {role}; set test.uid = '{uid}';"
        out = psql(f"\\c t\n{prefix}\n{q}")
        return out

    def rows(q, uid):
        out = sql(f"\\pset tuples_only on\n\\pset format unaligned\n{q}", uid)
        lines = [l for l in out.splitlines() if l and not l.startswith(("You are now", "Tuples", "Output format", "SET"))]
        return lines

    def fails(q, uid):
        out = sql(q, uid)
        return "ERROR" in out

    psql("\\c t\n" + SUPABASE_STUBS)
    for m in MIGRATIONS:
        out = psql("\\c t\n\\set ON_ERROR_STOP on\n" + open(m).read())
        if "ERROR" in out:
            print(out)
            sys.exit(f"Migration failed: {os.path.basename(m)}")
    psql("\\c t\n" + GRANTS)
    print(f"Applied {len(MIGRATIONS)} migration(s)\n")

    kim, kate, stranger = (str(uuid.uuid4()) for _ in range(3))
    sql(f"insert into auth.users (id, email) values ('{kim}','k@x'),('{kate}','c@x'),('{stranger}','s@x');")

    print("Sign-up")
    check("everyone gets a profile row", sql("\\pset tuples_only on\nselect count(*) from public.profiles").strip().splitlines()[-1].strip() == "3")
    check("new profiles default to Melbourne and mild roast",
          rows("select time_zone || ' ' || roast_level from public.profiles where id = auth.uid()", kim) == ["Australia/Melbourne mild"])

    print("Groups and invites")
    gid = rows("select id from public.create_group('Kim and Kate')", kim)[0]
    code = rows(f"select invite_code from public.groups where id = '{gid}'", kim)[0]
    check("invite code is 8 easy-to-read characters", len(code) == 8 and not set(code) & set("0O1IL+/=") and code == code.upper())
    check("creator is the owner", rows(f"select role from public.group_members where group_id='{gid}'", kim) == ["owner"])
    check("a stranger can't see the group", rows("select count(*) from public.groups", stranger) == ["0"])
    check("Kate can preview the invite before joining", rows(f"select group_name from public.preview_invite('{code.lower()}')", kate) == ["Kim and Kate"])
    check("signed-out visitors can't preview invites", rows(f"select count(*) from public.preview_invite('{code}')", "") == ["0"])
    check("a wrong code doesn't join anything", fails("select public.join_group('NOTACODE')", kate))
    rows(f"select public.join_group('{code}')", kate)
    check("Kate joins with the code", rows("select count(*) from public.group_members", kate) == ["2"])
    rows(f"select public.join_group('{code}')", kate)
    check("joining twice is harmless", rows("select count(*) from public.group_members", kate) == ["2"])
    check("you can't add yourself to a group directly",
          fails(f"insert into public.group_members (group_id, user_id) values ('{gid}', '{stranger}')", stranger))
    check("only the owner can reset the invite", fails(f"select public.reset_invite_code('{gid}')", kate))
    new_code = rows(f"select public.reset_invite_code('{gid}')", kim)[0]
    check("resetting changes the code", new_code != code and len(new_code) == 8)
    check("the old code stops working", fails(f"select public.join_group('{code}')", stranger))

    print("Profiles")
    check("groupmates see each other's profiles", rows("select count(*) from public.profiles", kim) == ["2"])
    check("a stranger sees only their own profile", rows("select count(*) from public.profiles", stranger) == ["1"])
    sql(f"update public.profiles set display_name = 'Hacked' where id = '{kim}'", kate)
    check("you can't edit someone else's profile",
          rows(f"select coalesce(nullif(display_name, ''), '(blank)') from public.profiles where id='{kim}'", kim) == ["(blank)"])
    sql("update public.profiles set display_name = 'Kate' where id = auth.uid()", kate)
    check("you can edit your own", rows("select display_name from public.profiles where id = auth.uid()", kate) == ["Kate"])
    check("passes per week stays between 0 and 2", fails("update public.profiles set passes_per_week = 3 where id = auth.uid()", kate))

    print("Seasons")
    sql(f"insert into public.seasons (group_id, name, start_date, end_date, team_goal_days) values ('{gid}', 'Season 1', '2026-12-14', '2027-03-14', 150)", kim)
    check("members see the season", rows("select name from public.seasons", kate) == ["Season 1"])
    check("strangers don't", rows("select count(*) from public.seasons", stranger) == ["0"])
    check("strangers can't add a season to the group",
          fails(f"insert into public.seasons (group_id, name, start_date, end_date) values ('{gid}', 'X', '2027-01-01', '2027-02-01')", stranger))
    check("a season must end after it starts",
          fails(f"insert into public.seasons (group_id, name, start_date, end_date) values ('{gid}', 'X', '2027-02-01', '2027-01-01')", kim))

    print("Weekly targets")
    sql("insert into public.weekly_targets (user_id, week_start, active_days, long_sessions, whole_food_days) values (auth.uid(), '2026-12-14', 7, 4, 5)", kim)
    check("Kate can see Kim's targets", rows("select active_days from public.weekly_targets", kate) == ["7"])
    check("a stranger can't", rows("select count(*) from public.weekly_targets", stranger) == ["0"])
    check("you can't set targets for someone else",
          fails(f"insert into public.weekly_targets (user_id, week_start) values ('{kim}', '2026-12-21')", kate))
    check("weeks must start on a Monday",
          fails("insert into public.weekly_targets (user_id, week_start) values (auth.uid(), '2026-12-15')", kim))

    print("Profile photos")
    sql(f"insert into storage.objects (bucket_id, name) values ('avatars', '{kim}/me.jpg')", kim)
    check("you can upload to your own folder", rows("select count(*) from storage.objects", kim) == ["1"])
    check("you can't upload into someone else's folder",
          fails(f"insert into storage.objects (bucket_id, name) values ('avatars', '{kim}/fake.jpg')", kate))
    check("groupmates can see your photo", rows("select count(*) from storage.objects", kate) == ["1"])
    check("strangers can't", rows("select count(*) from storage.objects", stranger) == ["0"])

    print("Group banner")
    sql(f"update public.groups set banner_path = '{gid}/banner.jpg' where id = '{gid}'", kate)
    check("a member who isn't the owner can't change the group row",
          rows(f"select coalesce(banner_path, '(none)') from public.groups where id='{gid}'", kim) == ["(none)"])
    sql(f"update public.groups set banner_path = '{gid}/banner.jpg' where id = '{gid}'", kim)
    check("the owner can set the banner", rows(f"select banner_path from public.groups where id='{gid}'", kate) == [f"{gid}/banner.jpg"])
    sql(f"insert into storage.objects (bucket_id, name) values ('group-media', '{gid}/banner.jpg')", kim)
    check("members can see the banner file", rows("select count(*) from storage.objects where bucket_id='group-media'", kate) == ["1"])
    check("strangers can't", rows("select count(*) from storage.objects where bucket_id='group-media'", stranger) == ["0"])
    check("strangers can't upload into the group's folder",
          fails(f"insert into storage.objects (bucket_id, name) values ('group-media', '{gid}/x.jpg')", stranger))

    print("\nVideos")
    sql(f"insert into storage.objects (bucket_id, name, metadata) values ('videos', '{kim}/a.mp4', '{{\"size\": 1000}}')", kim)
    check("you can upload a video to your own folder", rows("select count(*) from storage.objects where bucket_id='videos'", kim) == ["1"])
    check("you can't upload into someone else's folder",
          fails(f"insert into storage.objects (bucket_id, name) values ('videos', '{kim}/b.mp4')", kate))
    check("groupmates can see your video", rows("select count(*) from storage.objects where bucket_id='videos'", kate) == ["1"])
    check("strangers can't", rows("select count(*) from storage.objects where bucket_id='videos'", stranger) == ["0"])
    check("nobody signed in can list old videos for deleting", fails("select * from public.old_videos(60)", kim))

    print("\nLogging")
    T = "public.my_today()"
    check("Kim logs a session for today",
          not fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T}, 'yoga', 30)", kim))
    check("...and for two days ago",
          not fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T} - 2, 'walk', 20)", kim))
    check("...but not three days ago",
          fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T} - 3, 'walk', 20)", kim))
    check("...or tomorrow",
          fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T} + 1, 'walk', 20)", kim))
    check("you can't log for someone else",
          fails(f"insert into public.activities (id, user_id, date, type, minutes) values (gen_random_uuid(), '{kate}', {T}, 'run', 20)", kim))
    check("minutes must be sensible", fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T}, 'run', 0)", kim))
    check("unknown types are refused", fails(f"insert into public.activities (id, date, type, minutes) values (gen_random_uuid(), {T}, 'napping', 20)", kim))
    check("Kate sees Kim's sessions", rows("select count(*) from public.activities", kate) == ["2"])
    check("a stranger doesn't", rows("select count(*) from public.activities", stranger) == ["0"])
    sql("update public.activities set minutes = 99", kate)
    check("Kate can't change Kim's session", rows("select count(*) from public.activities where minutes = 99", kim) == ["0"])
    sql("delete from public.activities", kate)
    check("...or delete it", rows("select count(*) from public.activities", kim) == ["2"])
    sql("update public.activities set minutes = 45 where type = 'yoga'", kim)
    check("Kim can edit her own", rows("select minutes from public.activities where type = 'yoga'", kim) == ["45"])
    check("check-ins: Kate checks in for today",
          not fails(f"insert into public.check_ins (date, energy, whole_foods) values ({T}, 4, 'yes')", kate))
    check("energy must be 1 to 5", fails(f"insert into public.check_ins (date, energy) values ({T} - 1, 6)", kate))
    check("Kim sees Kate's check-in", rows("select whole_foods from public.check_ins", kim) == ["yes"])
    check("a stranger doesn't", rows("select count(*) from public.check_ins", stranger) == ["0"])
    check("rest days: Kate takes yesterday off", not fails(f"insert into public.rest_days (date) values ({T} - 1)", kate))
    check("Kim sees it", rows("select count(*) from public.rest_days", kim) == ["1"])
    check("you can't take a rest day for someone else",
          fails(f"insert into public.rest_days (user_id, date) values ('{kate}', {T})", kim))
    sql(f"insert into storage.objects (bucket_id, name) values ('log-photos', '{kim}/a.jpg')", kim)
    check("Kate sees Kim's session photo", rows("select count(*) from storage.objects where bucket_id='log-photos'", kate) == ["1"])
    check("strangers can't", rows("select count(*) from storage.objects where bucket_id='log-photos'", stranger) == ["0"])
    check("you can't put photos in someone else's folder",
          fails(f"insert into storage.objects (bucket_id, name) values ('log-photos', '{kate}/b.jpg')", kim))
    check("signed-out visitors see no sessions", "ERROR" in sql("select count(*) from public.activities", "", role="anon"))

    print("\nFeed")
    check("Kim posts a fit check",
          not fails("insert into public.fit_checks (id, photo_path, caption) values (gen_random_uuid(), 'x/fit.jpg', 'New jeans')", kim))
    check("Kate sees it", rows("select caption from public.fit_checks", kate) == ["New jeans"])
    check("a stranger doesn't", rows("select count(*) from public.fit_checks", stranger) == ["0"])
    check("you can't post a fit check as someone else",
          fails(f"insert into public.fit_checks (id, user_id, photo_path) values (gen_random_uuid(), '{kate}', 'x.jpg')", kim))
    sql("delete from public.fit_checks", kate)
    check("Kate can't delete Kim's fit check", rows("select count(*) from public.fit_checks", kim) == ["1"])
    check("Kate reacts to Kim's post",
          not fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('fit', 'a', '{kim}', 'fire')", kate))
    check("unknown reactions are refused",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('fit', 'a', '{kim}', 'boo')", kate))
    check("a stranger can't react to Kim's post",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('fit', 'a', '{kim}', 'fire')", stranger))
    check("you can't react as someone else",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, user_id, kind) values ('fit', 'a', '{kim}', '{kate}', 'clap')", kim))
    check("a groupmate can like a comment",
          not fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('comment', '00000000-0000-0000-0000-000000000001', '{kim}', 'laugh')", kate))
    check("a stranger can't like a comment",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('comment', '00000000-0000-0000-0000-000000000001', '{kim}', 'laugh')", stranger))
    check("the new emoji work as likes",
          not fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('comment', '00000000-0000-0000-0000-000000000001', '{kim}', 'unicorn')", kate))
    check("the rooster works as a like",
          not fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('comment', '00000000-0000-0000-0000-000000000001', '{kim}', 'rooster')", kate))
    check("a made-up reaction is refused",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('comment', '00000000-0000-0000-0000-000000000001', '{kim}', 'chicken')", kate))
    check("a groupmate can like a chat message",
          not fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('message', '00000000-0000-0000-0000-000000000002', '{kim}', 'heart')", kate))
    check("a stranger can't like a chat message",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('message', '00000000-0000-0000-0000-000000000002', '{kim}', 'heart')", stranger))
    check("only known kinds of thing can be liked",
          fails(f"insert into public.reactions (target_kind, target_id, owner_id, kind) values ('profile', 'x', '{kim}', 'fire')", kate))
    check("Kim sees the reaction", rows("select kind from public.reactions where target_kind = 'fit'", kim) == ["fire"])
    check("a stranger doesn't", rows("select count(*) from public.reactions", stranger) == ["0"])
    sql("delete from public.reactions", kim)
    check("Kim can't remove Kate's reaction", rows("select count(*) from public.reactions where target_kind = 'fit'", kate) == ["1"])
    check("Kate comments on Kim's post",
          not fails(f"insert into public.comments (target_kind, target_id, owner_id, body) values ('fit', 'a', '{kim}', 'Love it')", kate))
    check("empty comments are refused",
          fails(f"insert into public.comments (target_kind, target_id, owner_id, body) values ('fit', 'a', '{kim}', '')", kate))
    check("a stranger can't comment",
          fails(f"insert into public.comments (target_kind, target_id, owner_id, body) values ('fit', 'a', '{kim}', 'hi')", stranger))
    check("Kim reads the comment", rows("select body from public.comments", kim) == ["Love it"])
    check("a stranger can't", rows("select count(*) from public.comments", stranger) == ["0"])
    sql("delete from public.comments", kim)
    check("Kim can't delete Kate's comment", rows("select count(*) from public.comments", kate) == ["1"])
    fid = rows("select id from public.fit_checks", kim)[0]
    sql(f"insert into public.comments (target_kind, target_id, owner_id, body) values ('fit', '{fid}', '{kim}', 'Nice')", kate)
    sql("delete from public.fit_checks", kim)
    check("deleting a post removes its comments", rows(f"select count(*) from public.comments where target_id = '{fid}'", kate) == ["0"])
    # Coach Chet comments on posts. Only the server can comment as him.
    check("Kate can't comment as Coach Chet",
          fails(f"insert into public.comments (target_kind, target_id, owner_id, user_id, coach, body) values ('fit', 'x1', '{kim}', null, true, 'hi')", kate))
    check("...or mark her own comment as his",
          fails(f"insert into public.comments (target_kind, target_id, owner_id, coach, body) values ('fit', 'x1', '{kim}', true, 'hi')", kate))
    sql(f"insert into public.comments (target_kind, target_id, owner_id, user_id, coach, body) values ('fit', 'x1', '{kim}', null, true, 'That is a look.')", None)
    check("Kate sees Coach Chet's comment", rows("select count(*) from public.comments where coach", kate) == ["1"])
    check("a stranger doesn't", rows("select count(*) from public.comments where coach", stranger) == ["0"])
    sql("delete from public.comments where coach", kim)
    check("Kim can't delete Coach Chet's comment", rows("select count(*) from public.comments where coach", kim) == ["1"])
    sql("delete from public.comments where coach", None)
    # "From Chet": each person's own list of what Coach Chet has told them.
    sql(f"insert into public.chet_notes (user_id, title, body, url) values ('{kim}', 'Coach Chet', 'Kate logged a walk.', '/feed')", None)
    check("Kim sees her own note from Chet", rows("select body from public.chet_notes", kim) == ["Kate logged a walk."])
    check("Kate can't see Kim's notes", rows("select count(*) from public.chet_notes", kate) == ["0"])
    check("Kim can't write a note herself",
          fails(f"insert into public.chet_notes (user_id, title, body) values ('{kim}', 'Coach Chet', 'Made up')", kim))
    check("Kim can mark it read", not fails("update public.chet_notes set read_at = now()", kim))
    check("...but can't change what it says", fails("update public.chet_notes set body = 'Changed'", kim))
    sql("update public.chet_notes set read_at = null", kate)
    check("Kate can't mark Kim's note unread", rows("select count(*) from public.chet_notes where read_at is not null", kim) == ["1"])
    check("signed-out visitors see no notes", "ERROR" in sql("select count(*) from public.chet_notes", "", role="anon"))
    check("signed-out visitors see no comments", "ERROR" in sql("select count(*) from public.comments", "", role="anon"))

    print("\nNotifications")
    check("Kim registers her phone",
          not fails("insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push.example/kim', 'k', 'a')", kim))
    check("Kim sees her own phone", rows("select count(*) from public.push_subscriptions", kim) == ["1"])
    check("Kate can't see Kim's phone, even in the same group", rows("select count(*) from public.push_subscriptions", kate) == ["0"])
    check("you can't register a phone for someone else",
          fails(f"insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values ('https://push.example/x', '{kate}', 'k', 'a')", kim))
    sql("delete from public.push_subscriptions", kate)
    check("Kate can't remove Kim's phone", rows("select count(*) from public.push_subscriptions", kim) == ["1"])
    check("nobody reads the sent list", fails("select count(*) from public.notifications_sent", kim))
    check("nobody writes to the sent list", fails("insert into public.notifications_sent (key) values ('x')", kim))
    check("signed-out visitors see no phones", "ERROR" in sql("select count(*) from public.push_subscriptions", "", role="anon"))

    print("\nApple Health link")
    key1 = rows("select public.create_health_link()", kim)[0]
    check("Kim gets a long key", len(key1) == 64)
    check("the key itself isn't stored", rows(f"select count(*) from public.health_links where token_hash = '{key1}'", None) == ["0"])
    check("Kim sees when her link was made", rows("select count(*) from public.health_links where created_at is not null", kim) == ["1"])
    check("...but can't read the stored hash", fails("select token_hash from public.health_links", kim))
    check("Kate can't see Kim's link", rows("select count(*) from public.health_links", kate) == ["0"])
    hash1 = rows("select token_hash from public.health_links", None)[0]
    key2 = rows("select public.create_health_link()", kim)[0]
    hash2 = rows("select token_hash from public.health_links", None)
    check("a new key replaces the old one", key2 != key1 and hash2 != [hash1] and len(hash2) == 1)
    check("nobody can write a link directly", fails(f"insert into public.health_links (user_id, token_hash) values ('{kate}', 'x')", kate))
    sql("delete from public.health_links", kate)
    check("Kate can't turn off Kim's link", rows("select count(*) from public.health_links", kim) == ["1"])
    sql("delete from public.health_links", kim)
    check("Kim can turn hers off", rows("select count(*) from public.health_links", kim) == ["0"])
    check("signed-out visitors can't make a key", "ERROR" in sql("select public.create_health_link()", "", role="anon"))

    print("\nChat")
    m1, m2 = str(uuid.uuid4()), str(uuid.uuid4())
    sql(f"insert into public.messages (id, group_id, body) values ('{m1}', '{gid}', 'Walk tomorrow?')", kim)
    sql(f"insert into public.messages (id, group_id, body) values ('{m2}', '{gid}', 'Yes. 7am.')", kate)
    check("Kim sees both messages", rows("select count(*) from public.messages", kim) == ["2"])
    check("Kate sees both messages", rows("select count(*) from public.messages", kate) == ["2"])
    check("a stranger sees none", rows("select count(*) from public.messages", stranger) == ["0"])
    check("a stranger can't post to the group",
          fails(f"insert into public.messages (id, group_id, body) values ('{uuid.uuid4()}', '{gid}', 'hi')", stranger))
    check("nobody can post as someone else",
          fails(f"insert into public.messages (id, group_id, user_id, body) values ('{uuid.uuid4()}', '{gid}', '{kim}', 'hi')", kate))
    check("an empty message is refused",
          fails(f"insert into public.messages (id, group_id) values ('{uuid.uuid4()}', '{gid}')", kim))
    check("a photo with no words is fine",
          not fails(f"insert into public.messages (id, group_id, photo_path) values ('{uuid.uuid4()}', '{gid}', '{kim}/chat-x.jpg')", kim))
    sql(f"delete from public.messages where id = '{m1}'", kate)
    check("Kate can't delete Kim's message", rows(f"select count(*) from public.messages where id = '{m1}'", kim) == ["1"])
    sql(f"delete from public.messages where id = '{m1}'", kim)
    check("Kim can delete her own", rows(f"select count(*) from public.messages where id = '{m1}'", kim) == ["0"])
    check("messages can't be edited", fails(f"update public.messages set body = 'changed' where id = '{m2}'", kate))
    sql(f"insert into public.chat_reads (group_id) values ('{gid}')", kim)
    check("Kim sees her own read marker", rows("select count(*) from public.chat_reads", kim) == ["1"])
    check("Kate can't see Kim's read marker", rows("select count(*) from public.chat_reads", kate) == ["0"])
    check("a stranger can't set a marker for the group",
          fails(f"insert into public.chat_reads (group_id) values ('{gid}')", stranger))
    # Coach Chet posts in the chat. Only the server can speak as him.
    check("Kim can't post as Coach Chet",
          fails(f"insert into public.messages (id, group_id, user_id, coach, body) values ('{uuid.uuid4()}', '{gid}', null, true, 'hi')", kim))
    check("...or mark her own message as his",
          fails(f"insert into public.messages (id, group_id, coach, body) values ('{uuid.uuid4()}', '{gid}', true, 'hi')", kim))
    c1 = uuid.uuid4()
    sql(f"insert into public.messages (id, group_id, user_id, coach, body) values ('{c1}', '{gid}', null, true, 'Proud of this group.')", None)
    check("Kate sees Coach Chet's message", rows(f"select count(*) from public.messages where id = '{c1}'", kate) == ["1"])
    check("a stranger doesn't", rows(f"select count(*) from public.messages where id = '{c1}'", stranger) == ["0"])
    sql(f"delete from public.messages where id = '{c1}'", kim)
    check("Kim can't delete Coach Chet's message", rows(f"select count(*) from public.messages where id = '{c1}'", kim) == ["1"])
    sql("delete from public.messages", None)

    print("\nReminders")
    check("the scheduler's key exists", rows("select count(*) from public.cron_keys", None) == ["1"])
    check("Kim can't read the scheduler's key", fails("select * from public.cron_keys", kim))
    check("signed-out visitors can't either", "ERROR" in sql("select * from public.cron_keys", "", role="anon"))
    sql("update public.profiles set nudges_on = false, nudge_first = '17:30' where id = auth.uid()", kim)
    check("Kim can change her own reminders", rows(f"select nudges_on::text || ' ' || nudge_first::text from public.profiles where id = '{kim}'", kim) == ["false 17:30:00"])
    sql(f"update public.profiles set nudges_on = false where id = '{kate}'", kim)
    check("...but not Kate's", rows(f"select nudges_on::text from public.profiles where id = '{kate}'", kate) == ["true"])

    print("\nTough week")
    sql("update public.profiles set tough_week_until = '2026-12-20' where id = auth.uid()", kim)
    check("Kim can switch her tough week on", rows(f"select tough_week_until::text from public.profiles where id = '{kim}'", kim) == ["2026-12-20"])
    sql(f"update public.profiles set tough_week_until = '2026-12-20' where id = '{kate}'", kim)
    check("...but not Kate's", rows(f"select coalesce(tough_week_until::text, 'off') from public.profiles where id = '{kate}'", kate) == ["off"])
    check("a stranger can't see it", rows(f"select tough_week_until from public.profiles where id = '{kim}'", stranger) == [])

    print("\nAI Coach Chet")
    sql("update public.profiles set dog_name = 'Nala' where id = auth.uid()", kim)
    check("Kim can tell Chet her dog's name", rows(f"select dog_name from public.profiles where id = '{kim}'", kim) == ["Nala"])
    sql(f"update public.profiles set dog_name = 'Rex' where id = '{kate}'", kim)
    check("...but can't name Kate's dog", rows(f"select dog_name from public.profiles where id = '{kate}'", kate) != ["Rex"])
    check("AI Chet is off until you switch it on", rows(f"select ai_coach from public.profiles where id = '{kim}'", kim) == ["f"])
    sql("update public.profiles set ai_coach = true where id = auth.uid()", kim)
    check("Kim can switch it on for herself", rows(f"select ai_coach from public.profiles where id = '{kim}'", kim) == ["t"])
    sql(f"update public.profiles set ai_coach = true where id = '{kate}'", kim)
    check("...but not for Kate", rows(f"select ai_coach from public.profiles where id = '{kate}'", kate) == ["f"])
    psql(f"\\c t\ninsert into public.coach_lines (user_id, date, slot, line) values ('{kim}', '2026-12-14', 'done', 'A line for Kim.');")
    check("Kim can read her own line", rows("select line from public.coach_lines", kim) == ["A line for Kim."])
    check("Kate can't read Kim's line", rows("select count(*) from public.coach_lines", kate) == ["0"])
    check("nobody signed in can write a line themselves",
          fails(f"insert into public.coach_lines (user_id, date, slot, line) values ('{kim}', '2026-12-14', 'rest', 'Mine.')", kim))
    check("...or change one", "UPDATE 1" not in sql("update public.coach_lines set line = 'Changed.'", kim))

    print("\nPreset photos")
    sql("insert into public.preset_photos (email, kind, path) values ('c@x','avatar','kate.jpg'),"
        "('k@x','avatar','kim.jpg'),('k@x','banner','banner.jpg');"
        "insert into storage.objects (bucket_id, name) values ('presets','kate.jpg'),('presets','kim.jpg'),('presets','banner.jpg');")
    check("Kate finds her own preset photo", rows("select public.my_preset_photo('avatar')", kate) == ["kate.jpg"])
    check("Kate can open her own preset file",
          rows("select name from storage.objects where bucket_id='presets'", kate) == ["kate.jpg"])
    check("...but not Kim's photo or banner",
          rows("select count(*) from storage.objects where bucket_id='presets' and name<>'kate.jpg'", kate) == ["0"])
    check("Kim finds her banner preset", rows("select public.my_preset_photo('banner')", kim) == ["banner.jpg"])
    check("Kate has no banner preset", rows("select coalesce(public.my_preset_photo('banner'), 'none')", kate) == ["none"])
    check("a stranger finds no preset", rows("select coalesce(public.my_preset_photo('avatar'), 'none')", stranger) == ["none"])
    check("a stranger can't open any preset file",
          rows("select count(*) from storage.objects where bucket_id='presets'", stranger) == ["0"])
    check("nobody reads the preset list directly", fails("select count(*) from public.preset_photos", kim))
    check("signed-out visitors can't look up presets",
          "ERROR" in sql("select public.my_preset_photo('avatar')", "", role="anon"))
    check("you can't add your own preset entry",
          fails("insert into public.preset_photos (email, kind, path) values ('s@x','avatar','x.jpg')", stranger))

    print("Leaving")
    sql(f"delete from public.group_members where user_id = auth.uid() and group_id = '{gid}'", kate)
    check("after leaving, Kate no longer sees the group", rows("select count(*) from public.groups", kate) == ["0"])
    check("...or Kim's profile", rows("select count(*) from public.profiles", kate) == ["1"])

    print()
    if failures:
        sys.exit(f"{len(failures)} check(s) failed")
    print("All privacy checks passed")


if __name__ == "__main__":
    main()
