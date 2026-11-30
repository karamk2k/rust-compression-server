use sqlx::SqlitePool;

use crate::models::file_shares::{ActiveShareRecord, FileShareRecord, NewFileShareRecord};

pub async fn find_by_uuid(
    pool: &SqlitePool,
    uuid: &str,
) -> Result<Option<FileShareRecord>, sqlx::Error> {
    sqlx::query_as::<_, FileShareRecord>(
        "SELECT id, uuid, file_id, expires_at, created_at, allow_download
         FROM file_shares
         WHERE uuid = ?1
         LIMIT 1",
    )
    .bind(uuid)
    .fetch_optional(pool)
    .await
}

pub async fn insert(pool: &SqlitePool, record: &NewFileShareRecord) -> Result<i64, sqlx::Error> {
    let result = sqlx::query(
        "INSERT INTO file_shares (file_id, uuid, expires_at, allow_download)
         VALUES (?1, ?2, ?3, ?4)",
    )
    .bind(record.file_id)
    .bind(&record.uuid)
    .bind(record.expires_at)
    .bind(record.allow_download)
    .execute(pool)
    .await?;

    Ok(result.last_insert_rowid())
}

/// Unexpired shares of files owned by `user_id`, soonest to expire first.
pub async fn list_active_for_user(
    pool: &SqlitePool,
    user_id: i64,
) -> Result<Vec<ActiveShareRecord>, sqlx::Error> {
    sqlx::query_as::<_, ActiveShareRecord>(
        "SELECT s.id, s.uuid, s.file_id, f.original_name, f.folder_id, s.expires_at, s.created_at, s.allow_download
         FROM file_shares s
         JOIN files f ON f.id = s.file_id
         WHERE f.uploaded_by = ?1
           AND julianday(s.expires_at) > julianday('now')
         ORDER BY julianday(s.expires_at) ASC
         LIMIT 200",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}

/// Deletes a share only if its file belongs to `user_id`. Returns whether a row was removed.
pub async fn delete_for_user(
    pool: &SqlitePool,
    uuid: &str,
    user_id: i64,
) -> Result<bool, sqlx::Error> {
    let result = sqlx::query(
        "DELETE FROM file_shares
         WHERE uuid = ?1
           AND file_id IN (SELECT id FROM files WHERE uploaded_by = ?2)",
    )
    .bind(uuid)
    .bind(user_id)
    .execute(pool)
    .await?;
    Ok(result.rows_affected() > 0)
}
