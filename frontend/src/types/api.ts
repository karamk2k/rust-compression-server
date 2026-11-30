// Shapes of the JSON returned by the Rust API. Keep in sync with the server.

export interface MeResponse {
  id: number
  username: string
}

export interface FolderItem {
  id: number
  name: string
  parent_id: number | null
  created_by: number
  created_at: string
  file_count: number
}

export interface FolderPathItem {
  id: number
  name: string
  parent_id: number | null
  created_by: number
  created_at: string
}

export interface FileItem {
  id: number
  original_name: string
  folder_id: number | null
  stored_path: string
  compressed_path: string
  is_compressed: boolean
  original_size: number
  compressed_size: number
  uploaded_by: number
  created_at: string
}

export interface FileSummary {
  total_files: number
  total_original_size: number
  total_stored_size: number
}

export interface FileShare {
  id: number
  uuid: string
  file_id: number
  expires_at: string
  created_at: string
  allow_download: boolean
  url: string
}

/** An active share link joined with its file name (`GET /api/shares`). */
export interface ActiveShare extends FileShare {
  original_name: string
  folder_id: number | null
}

export interface PaginatedFilesResponse {
  items: FileItem[]
  next_cursor: number | null
  /** Only set for search queries, which are offset-paginated. */
  next_offset?: number | null
  has_more: boolean
}

export interface FileCollection {
  key: string
  label: string
  count: number
}

/** Query for `GET /api/files` search mode. */
export interface FileSearchParams {
  all_folders?: boolean
  kind?: 'image' | 'video' | 'audio' | 'doc' | 'other'
  sort?: 'newest' | 'oldest' | 'largest'
  q?: string
  created_within_days?: number
  shared?: boolean
  limit?: number
  offset?: number
}

export interface UploadCompletedFile {
  id: number
  original_name: string
  folder_id: number | null
  original_size: number
  compressed_size: number
}

export interface BatchFailure {
  id: number
  error: string
}

export interface MoveFilesResult {
  moved_ids: number[]
  failed: BatchFailure[]
}

export interface DeleteFilesResult {
  deleted_ids: number[]
  failed: BatchFailure[]
}

export interface UploadQueuedResponse {
  job_id: number
  status: string
}

export interface UploadJobStatus {
  id: number
  original_name: string
  status: 'pending' | 'processing' | 'done' | 'failed'
  file_id: number | null
  error: string | null
  created_at: string
  started_at: string | null
  finished_at: string | null
  updated_at: string
}
