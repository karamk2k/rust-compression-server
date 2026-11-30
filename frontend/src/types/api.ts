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
  url: string
}

export interface PaginatedFilesResponse {
  items: FileItem[]
  next_cursor: number | null
  has_more: boolean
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
