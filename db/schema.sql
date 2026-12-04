CREATE TABLE IF NOT EXISTS state_meta (
  key TEXT PRIMARY KEY,
  version BIGINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO state_meta(key) VALUES ('main') ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  session_version INTEGER NOT NULL DEFAULT 0,
  avatar TEXT NOT NULL DEFAULT '',
  experience TEXT NOT NULL DEFAULT '',
  profession TEXT NOT NULL DEFAULT '',
  current_projects TEXT NOT NULL DEFAULT '',
  available_resources TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('member','council','founder','admin')),
  council_started_at TIMESTAMPTZ,
  council_ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS experience TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS profession TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS current_projects TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS available_resources TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, code TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
  status TEXT NOT NULL, progress INTEGER NOT NULL CHECK (progress BETWEEN 0 AND 100),
  milestone TEXT NOT NULL, quarter TEXT NOT NULL, supporters INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS project_tasks (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL, details TEXT NOT NULL DEFAULT '', status TEXT NOT NULL CHECK (status IN ('todo','doing','done')),
  progress INTEGER NOT NULL CHECK (progress BETWEEN 0 AND 100), sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS ideas (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, author_id TEXT NOT NULL REFERENCES users(id),
  votes INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL CHECK (status IN ('review','voting','rejected')),
  created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS idea_reviews (
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE, reviewer_id TEXT NOT NULL REFERENCES users(id),
  decision TEXT NOT NULL CHECK (decision IN ('approve','reject')), note TEXT NOT NULL DEFAULT '', created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (idea_id, reviewer_id)
);
CREATE TABLE IF NOT EXISTS idea_votes (
  idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE, voter_id TEXT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (idea_id, voter_id)
);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY, idea_id TEXT NOT NULL REFERENCES ideas(id) ON DELETE CASCADE, author_id TEXT NOT NULL REFERENCES users(id),
  text TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS finance_config (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id), goal BIGINT NOT NULL, committed BIGINT NOT NULL, spent BIGINT NOT NULL, updated_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS finance_reports (
  id TEXT PRIMARY KEY, month TEXT NOT NULL, income BIGINT NOT NULL, expenses BIGINT NOT NULL, note TEXT NOT NULL, published_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS project_reports (
  id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), period TEXT NOT NULL, progress INTEGER NOT NULL CHECK (progress BETWEEN 0 AND 100),
  headline TEXT NOT NULL, details TEXT NOT NULL, author_id TEXT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS governance_config (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id), council_size INTEGER NOT NULL, approval_threshold NUMERIC NOT NULL,
  term TEXT NOT NULL, dao_link TEXT NOT NULL, election_quorum NUMERIC NOT NULL, recall_quorum NUMERIC NOT NULL
);
CREATE TABLE IF NOT EXISTS council_proposals (
  id TEXT PRIMARY KEY, type TEXT NOT NULL CHECK (type IN ('elect','recall')), target_user_id TEXT NOT NULL REFERENCES users(id),
  proposer_id TEXT NOT NULL REFERENCES users(id), reason TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('open','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL, ends_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS council_votes (
  proposal_id TEXT NOT NULL REFERENCES council_proposals(id) ON DELETE CASCADE, voter_id TEXT NOT NULL REFERENCES users(id),
  choice TEXT NOT NULL CHECK (choice IN ('yes','no')), created_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (proposal_id, voter_id)
);
CREATE TABLE IF NOT EXISTS council_elections (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('regular','by_election')), status TEXT NOT NULL CHECK (status IN ('nomination','voting','closed')),
  seats INTEGER NOT NULL, quorum NUMERIC NOT NULL, min_endorsements INTEGER NOT NULL, max_candidates INTEGER NOT NULL,
  nomination_ends_at TIMESTAMPTZ NOT NULL, voting_ends_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS election_candidates (
  id TEXT PRIMARY KEY, election_id TEXT NOT NULL REFERENCES council_elections(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id),
  profile JSONB NOT NULL DEFAULT '{}'::jsonb, endorsement_count INTEGER NOT NULL DEFAULT 0, qualified_at TIMESTAMPTZ,
  UNIQUE (election_id, user_id)
);
CREATE TABLE IF NOT EXISTS candidate_endorsements (
  election_id TEXT NOT NULL REFERENCES council_elections(id) ON DELETE CASCADE, candidate_id TEXT NOT NULL REFERENCES election_candidates(id) ON DELETE CASCADE,
  endorser_id TEXT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL, PRIMARY KEY (election_id, candidate_id, endorser_id)
);
CREATE TABLE IF NOT EXISTS election_votes (
  election_id TEXT NOT NULL REFERENCES council_elections(id) ON DELETE CASCADE, candidate_id TEXT NOT NULL REFERENCES election_candidates(id) ON DELETE CASCADE,
  voter_id TEXT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL, PRIMARY KEY (election_id, candidate_id, voter_id)
);
CREATE TABLE IF NOT EXISTS activities (
  id TEXT PRIMARY KEY, text TEXT NOT NULL, type TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY, category TEXT NOT NULL CHECK (category IN ('course','ebook','software','other')),
  title TEXT NOT NULL, summary TEXT NOT NULL, content TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS bulletins (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL, content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL, published_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ideas_status_idx ON ideas(status);
CREATE INDEX IF NOT EXISTS comments_idea_idx ON comments(idea_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reports_project_idx ON project_reports(project_id, created_at DESC);
