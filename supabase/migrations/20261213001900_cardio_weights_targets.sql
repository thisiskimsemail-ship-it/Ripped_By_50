-- Two new weekly goals replace "longer sessions": sessions of 30 minutes or
-- more of cardio (walk, run, swim, ride, row), and of weights. The old
-- long_sessions column stays for history but is no longer scored.
alter table public.weekly_targets
	add column cardio_sessions smallint not null default 2 check (cardio_sessions between 0 and 14),
	add column weights_sessions smallint not null default 2 check (weights_sessions between 0 and 14);
