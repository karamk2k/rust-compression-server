-- Share links can be view-only: when allow_download = 0 the original can be
-- viewed in the browser but /share/:uuid?download=1 is refused.
ALTER TABLE file_shares ADD COLUMN allow_download INTEGER NOT NULL DEFAULT 1;
