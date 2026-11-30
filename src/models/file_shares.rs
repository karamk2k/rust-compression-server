use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct FileShareRecord {
    pub id: i64,
    pub file_id: i64,
    pub uuid: String,
    pub expires_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub allow_download: bool,
}

/// An active share joined with its file, for the "Shared links" list.
#[derive(Debug, Clone, Serialize, FromRow)]
pub struct ActiveShareRecord {
    pub id: i64,
    pub uuid: String,
    pub file_id: i64,
    pub original_name: String,
    pub folder_id: Option<i64>,
    pub expires_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub allow_download: bool,
}

pub struct NewFileShareRecord {
    pub file_id: i64,
    pub uuid: String,
    pub expires_at: DateTime<Utc>,
    pub allow_download: bool,
}

pub struct UpdateFileShareRecord {
    pub expires_at: DateTime<Utc>,
}
