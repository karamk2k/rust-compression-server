use axum::Json;
use axum::extract::{Path, Query, State};
use axum::http::{HeaderMap, HeaderValue, StatusCode, header};
use axum::response::{IntoResponse, Response};
use chrono::{DateTime, Duration, Utc};
use serde::{Deserialize, Serialize};
use serde_json::json;

use crate::app_state::AppState;
use crate::auth::authenticated_user_id;
use crate::link_preview::{is_preview_bot, preview_page, public_origin};
use crate::pages::share_not_found_page;
use crate::services::file_service::{FileService, has_preview_image};
use crate::services::file_share_service::FileShareService;

#[derive(Debug, Deserialize)]
pub struct CreateShareRequest {
    expires_at: Option<DateTime<Utc>>,
    expires_in_hours: Option<i64>,
    allow_download: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct ViewShareQuery {
    download: Option<String>,
    /// `?preview=image` returns the small picture used in link cards.
    preview: Option<String>,
}

#[derive(Debug, Serialize)]
struct CreateShareResponse {
    id: i64,
    uuid: String,
    file_id: i64,
    expires_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    allow_download: bool,
    url: String,
}

/// `GET /api/shares` — the signed-in user's unexpired share links.
pub async fn list_shares(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let user_id = match authenticated_user_id(&state, &headers).await {
        Some(user_id) => user_id,
        None => return json_response(StatusCode::UNAUTHORIZED, json!({ "error": "unauthorized" })),
    };

    match FileShareService::new(state.db.clone())
        .list_active_shares(user_id)
        .await
    {
        Ok(shares) => {
            let items: Vec<_> = shares
                .into_iter()
                .map(|share| {
                    let url = format!("/share/{}", share.uuid);
                    json!({
                        "id": share.id,
                        "uuid": share.uuid,
                        "file_id": share.file_id,
                        "original_name": share.original_name,
                        "folder_id": share.folder_id,
                        "expires_at": share.expires_at,
                        "created_at": share.created_at,
                        "allow_download": share.allow_download,
                        "url": url,
                    })
                })
                .collect();
            Json(items).into_response()
        }
        Err(error) => json_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            json!({ "error": format!("failed to list shares: {}", error) }),
        ),
    }
}

/// `DELETE /api/shares/:uuid` — revoke a share link early.
pub async fn revoke_share(
    Path(uuid): Path<String>,
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Response {
    let user_id = match authenticated_user_id(&state, &headers).await {
        Some(user_id) => user_id,
        None => return json_response(StatusCode::UNAUTHORIZED, json!({ "error": "unauthorized" })),
    };

    match FileShareService::new(state.db.clone())
        .revoke_share(&uuid, user_id)
        .await
    {
        Ok(true) => json_response(StatusCode::OK, json!({ "revoked": true, "uuid": uuid })),
        Ok(false) => json_response(StatusCode::NOT_FOUND, json!({ "error": "share not found" })),
        Err(error) => json_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            json!({ "error": format!("failed to revoke share: {}", error) }),
        ),
    }
}

pub async fn create_file_share(
    Path(file_id): Path<i64>,
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateShareRequest>,
) -> Response {
    let user_id = match authenticated_user_id(&state, &headers).await {
        Some(user_id) => user_id,
        None => return json_response(StatusCode::UNAUTHORIZED, json!({ "error": "unauthorized" })),
    };

    let file_share_service = FileShareService::new(state.db.clone());
    let expires_at = payload.expires_at.or_else(|| {
        payload
            .expires_in_hours
            .map(|hours| Utc::now() + Duration::hours(hours.clamp(1, 24 * 30)))
    });

    match file_share_service
        .create_share(
            file_id,
            user_id,
            expires_at,
            payload.allow_download.unwrap_or(true),
        )
        .await
    {
        Ok(Some(share)) => Json(CreateShareResponse {
            id: share.id,
            uuid: share.uuid.clone(),
            file_id: share.file_id,
            expires_at: share.expires_at,
            created_at: share.created_at,
            allow_download: share.allow_download,
            url: format!("/share/{}", share.uuid),
        })
        .into_response(),
        Ok(None) => json_response(StatusCode::NOT_FOUND, json!({ "error": "file not found" })),
        Err(error) => json_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            json!({ "error": format!("failed to create share: {}", error) }),
        ),
    }
}

pub async fn get_file_share(Path(uuid): Path<String>, State(state): State<AppState>) -> Response {
    let file_share_service = FileShareService::new(state.db.clone());
    match file_share_service.get_share_by_uuid(&uuid).await {
        Ok(Some(share)) => Json(share).into_response(),
        Ok(None) => json_response(StatusCode::NOT_FOUND, json!({ "error": "share not found" })),
        Err(error) => json_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            json!({ "error": format!("failed to load share: {}", error) }),
        ),
    }
}

pub async fn view_shared_file(
    Path(uuid): Path<String>,
    Query(query): Query<ViewShareQuery>,
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Response {
    let wants_download = matches!(query.download.as_deref(), Some("1") | Some("true"));
    let file_share_service = FileShareService::new(state.db.clone());
    let share = match file_share_service.get_share_by_uuid(&uuid).await {
        Ok(Some(share)) => share,
        Ok(None) => return share_not_found_page(),
        Err(error) => {
            return json_response(
                StatusCode::INTERNAL_SERVER_ERROR,
                json!({ "error": format!("failed to load share: {}", error) }),
            );
        }
    };

    if share.expires_at <= Utc::now() {
        return share_not_found_page();
    }

    if wants_download && !share.allow_download {
        return json_response(
            StatusCode::FORBIDDEN,
            json!({ "error": "downloads are turned off for this link" }),
        );
    }

    let file_service = FileService::new(
        state.db.clone(),
        state.compressor.clone(),
        state.media_transcoder.clone(),
        state.storage_backend.clone(),
        state.r2_storage.clone(),
        state.upload_dir.clone(),
    );

    let wants_preview_image = query.preview.as_deref() == Some("image");
    if wants_preview_image || (!wants_download && is_preview_bot(&headers)) {
        let file = match file_service.get_file_by_id(share.file_id).await {
            Ok(Some(file)) => file,
            Ok(None) => return share_not_found_page(),
            Err(error) => {
                return json_response(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    json!({ "error": format!("failed to load file: {}", error) }),
                );
            }
        };

        if wants_preview_image {
            return match file_service.preview_image_bytes(&file).await {
                Ok(Some(bytes)) => bytes_response("preview.jpg", "image/jpeg", bytes, false),
                Ok(None) => json_response(
                    StatusCode::NOT_FOUND,
                    json!({ "error": "preview not available for this file type" }),
                ),
                Err(error) => json_response(
                    StatusCode::INTERNAL_SERVER_ERROR,
                    json!({ "error": format!("preview failed: {}", error) }),
                ),
            };
        }

        if let Some(origin) = public_origin(&headers) {
            let page_url = format!("{origin}/share/{}", share.uuid);
            let image_url = has_preview_image(&file).then(|| format!("{page_url}?preview=image"));
            return preview_page(&file.original_name, &page_url, image_url.as_deref());
        }
    }

    match file_service.view_file_bytes(share.file_id).await {
        Ok(Some((file_name, bytes))) => bytes_response(
            &file_name,
            content_type_for_name(&file_name),
            bytes,
            wants_download,
        ),
        Ok(None) => json_response(StatusCode::NOT_FOUND, json!({ "error": "file not found" })),
        Err(error) => json_response(
            StatusCode::INTERNAL_SERVER_ERROR,
            json!({ "error": format!("failed to view share: {}", error) }),
        ),
    }
}

fn json_response(status: StatusCode, value: serde_json::Value) -> Response {
    (status, Json(value)).into_response()
}

fn bytes_response(
    file_name: &str,
    content_type: &'static str,
    bytes: Vec<u8>,
    as_attachment: bool,
) -> Response {
    let mut response = Response::new(axum::body::Body::from(bytes));
    *response.status_mut() = StatusCode::OK;
    response
        .headers_mut()
        .insert(header::CONTENT_TYPE, HeaderValue::from_static(content_type));
    let disposition = if as_attachment {
        "attachment"
    } else {
        "inline"
    };
    let safe_name: String = file_name
        .chars()
        .map(|c| match c {
            '"' | '\r' | '\n' | '\\' => '_',
            _ => c,
        })
        .collect();
    if let Ok(value) = HeaderValue::from_str(&format!("{disposition}; filename=\"{safe_name}\"")) {
        response
            .headers_mut()
            .insert(header::CONTENT_DISPOSITION, value);
    }
    response
}

fn content_type_for_name(file_name: &str) -> &'static str {
    let ext = file_name
        .rsplit('.')
        .next()
        .unwrap_or("")
        .to_ascii_lowercase();
    match ext.as_str() {
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "bmp" => "image/bmp",
        "svg" => "image/svg+xml",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "mov" => "video/quicktime",
        "pdf" => "application/pdf",
        "txt" | "md" | "json" | "csv" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}
