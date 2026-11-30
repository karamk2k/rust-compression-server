//! Cross-folder file queries used by the Home screen, smart collections and
//! command-palette search.

use sqlx::{QueryBuilder, Sqlite, SqlitePool};

use crate::models::file_model::FileRecord;

/// File kinds, matching `frontend/src/shared/utils/fileKind.ts`.
pub const KIND_EXTENSIONS: &[(&str, &[&str])] = &[
    (
        "image",
        &["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"],
    ),
    ("video", &["mp4", "webm", "mov", "avi", "mkv"]),
    ("audio", &["mp3", "wav", "flac", "ogg"]),
    (
        "doc",
        &[
            "pdf", "doc", "docx", "txt", "md", "json", "csv", "xls", "xlsx", "ppt", "pptx",
        ],
    ),
];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SearchSort {
    Newest,
    Oldest,
    Largest,
}

impl SearchSort {
    pub fn parse(raw: Option<&str>) -> Self {
        match raw {
            Some("oldest") => Self::Oldest,
            Some("largest") | Some("size_desc") => Self::Largest,
            _ => Self::Newest,
        }
    }
}

#[derive(Debug, Default)]
pub struct FileSearch<'a> {
    /// `None` = every folder; `Some(None)` = root only; `Some(Some(id))` = that folder.
    pub folder: Option<Option<i64>>,
    pub kind: Option<&'a str>,
    pub name_contains: Option<&'a str>,
    pub created_within_days: Option<i64>,
    pub shared_only: bool,
    pub sort: Option<SearchSort>,
    pub limit: i64,
    pub offset: i64,
}

fn push_kind_filter(builder: &mut QueryBuilder<'_, Sqlite>, kind: &str) {
    let lower = "LOWER(original_name)";
    if kind == "other" {
        builder.push(" AND NOT (");
        let mut first = true;
        for (_, exts) in KIND_EXTENSIONS {
            for ext in *exts {
                if !first {
                    builder.push(" OR ");
                }
                first = false;
                builder.push(format!("{lower} LIKE "));
                builder.push_bind(format!("%.{ext}"));
            }
        }
        builder.push(")");
        return;
    }

    let Some((_, exts)) = KIND_EXTENSIONS.iter().find(|(name, _)| *name == kind) else {
        // Unknown kind: match nothing rather than everything.
        builder.push(" AND 0");
        return;
    };
    builder.push(" AND (");
    for (index, ext) in exts.iter().enumerate() {
        if index > 0 {
            builder.push(" OR ");
        }
        builder.push(format!("{lower} LIKE "));
        builder.push_bind(format!("%.{ext}"));
    }
    builder.push(")");
}

pub async fn search_files(
    pool: &SqlitePool,
    user_id: i64,
    search: &FileSearch<'_>,
) -> Result<Vec<FileRecord>, sqlx::Error> {
    let mut builder: QueryBuilder<Sqlite> = QueryBuilder::new(
        "SELECT id, original_name, folder_id, stored_path, compressed_path, thumbnail_path, \
         is_compressed, original_size, compressed_size, uploaded_by, created_at \
         FROM files WHERE uploaded_by = ",
    );
    builder.push_bind(user_id);

    match search.folder {
        None => {}
        Some(None) => {
            builder.push(" AND folder_id IS NULL");
        }
        Some(Some(folder_id)) => {
            builder.push(" AND folder_id = ");
            builder.push_bind(folder_id);
        }
    }

    if let Some(kind) = search.kind {
        push_kind_filter(&mut builder, kind);
    }

    if let Some(needle) = search
        .name_contains
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        let escaped = needle
            .replace('\\', "\\\\")
            .replace('%', "\\%")
            .replace('_', "\\_");
        builder.push(" AND original_name LIKE ");
        builder.push_bind(format!("%{escaped}%"));
        builder.push(" ESCAPE '\\'");
    }

    if let Some(days) = search.created_within_days {
        builder.push(" AND created_at >= datetime('now', ");
        builder.push_bind(format!("-{} days", days.clamp(1, 3650)));
        builder.push(")");
    }

    if search.shared_only {
        builder.push(
            " AND EXISTS (SELECT 1 FROM file_shares s WHERE s.file_id = files.id \
             AND julianday(s.expires_at) > julianday('now'))",
        );
    }

    builder.push(match search.sort.unwrap_or(SearchSort::Newest) {
        SearchSort::Newest => " ORDER BY id DESC",
        SearchSort::Oldest => " ORDER BY id ASC",
        SearchSort::Largest => " ORDER BY original_size DESC, id DESC",
    });
    builder.push(" LIMIT ");
    builder.push_bind(search.limit);
    builder.push(" OFFSET ");
    builder.push_bind(search.offset);

    builder.build_query_as::<FileRecord>().fetch_all(pool).await
}

#[derive(Debug, serde::Serialize)]
pub struct Collection {
    pub key: &'static str,
    pub label: &'static str,
    pub count: i64,
}

/// Counts for the smart-collection pills on the Home screen.
pub async fn collection_counts(
    pool: &SqlitePool,
    user_id: i64,
) -> Result<Vec<Collection>, sqlx::Error> {
    let rows: Vec<(String, i64)> = sqlx::query_as(
        "SELECT original_name, CASE WHEN created_at >= datetime('now', '-7 days') THEN 1 ELSE 0 END \
         FROM files WHERE uploaded_by = ?1",
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;

    let (shared,): (i64,) = sqlx::query_as(
        "SELECT COUNT(DISTINCT s.file_id) FROM file_shares s \
         JOIN files f ON f.id = s.file_id \
         WHERE f.uploaded_by = ?1 AND julianday(s.expires_at) > julianday('now')",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    let mut images = 0;
    let mut videos = 0;
    let mut docs = 0;
    let mut screenshots = 0;
    let mut this_week = 0;
    for (name, recent) in &rows {
        let lower = name.to_ascii_lowercase();
        match kind_of(&lower) {
            "image" => images += 1,
            "video" => videos += 1,
            "doc" => docs += 1,
            _ => {}
        }
        if lower.contains("screenshot") || lower.contains("screen shot") {
            screenshots += 1;
        }
        this_week += recent;
    }

    Ok(vec![
        Collection {
            key: "image",
            label: "Photos",
            count: images,
        },
        Collection {
            key: "video",
            label: "Videos",
            count: videos,
        },
        Collection {
            key: "screenshots",
            label: "Screenshots",
            count: screenshots,
        },
        Collection {
            key: "doc",
            label: "Documents",
            count: docs,
        },
        Collection {
            key: "shared",
            label: "Shared with links",
            count: shared,
        },
        Collection {
            key: "week",
            label: "This week",
            count: this_week,
        },
    ])
}

pub fn kind_of(lower_name: &str) -> &'static str {
    let ext = lower_name.rsplit('.').next().unwrap_or("");
    KIND_EXTENSIONS
        .iter()
        .find(|(_, exts)| exts.contains(&ext))
        .map(|(kind, _)| *kind)
        .unwrap_or("other")
}

#[cfg(test)]
mod tests {
    use super::{SearchSort, kind_of};

    #[test]
    fn kind_matches_frontend_table() {
        assert_eq!(kind_of("a.jpg"), "image");
        assert_eq!(kind_of("clip.mkv"), "video");
        assert_eq!(kind_of("notes.md"), "doc");
        assert_eq!(kind_of("song.flac"), "audio");
        assert_eq!(kind_of("archive.zip"), "other");
    }

    #[test]
    fn sort_parsing_defaults_to_newest() {
        assert_eq!(SearchSort::parse(None), SearchSort::Newest);
        assert_eq!(SearchSort::parse(Some("largest")), SearchSort::Largest);
        assert_eq!(SearchSort::parse(Some("bogus")), SearchSort::Newest);
    }
}
