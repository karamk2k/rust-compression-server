export type FileKind = 'image' | 'video' | 'audio' | 'doc' | 'other'
export type MediaKind = Extract<FileKind, 'image' | 'video'>

// Checked in order; the first matching kind wins.
const EXTENSIONS: ReadonlyArray<[Exclude<FileKind, 'other'>, readonly string[]]> = [
  ['image', ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']],
  ['video', ['mp4', 'webm', 'mov', 'avi', 'mkv']],
  ['audio', ['mp3', 'wav', 'flac', 'ogg']],
  ['doc', ['pdf', 'doc', 'docx', 'txt', 'md', 'json', 'csv', 'xls', 'xlsx', 'ppt', 'pptx']],
]

export function fileKind(fileName: string): FileKind {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  for (const [kind, extensions] of EXTENSIONS) {
    if (extensions.includes(ext)) return kind
  }
  return 'other'
}

export function isMediaKind(kind: FileKind): kind is MediaKind {
  return kind === 'image' || kind === 'video'
}
