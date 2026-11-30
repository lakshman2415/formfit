export const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

export const SUPPORTED_IMAGE_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
]);

export const MAX_RECOMMENDED_BATCH_COUNT = 50;
export const MAX_SINGLE_FILE_BYTES = 30 * 1024 * 1024; // 30 MB per image

export interface RejectedFileInfo {
  fileName: string;
  reason: string;
}

export function getFileExtension(fileName: string): string {
  const dotIdx = fileName.lastIndexOf(".");
  if (dotIdx === -1) return "";
  return fileName.slice(dotIdx + 1).toLowerCase();
}

export function isSupportedImageFile(file: Pick<File, "name" | "type">): boolean {
  const normalizedType = file.type.toLowerCase().trim();
  if (normalizedType) {
    return SUPPORTED_IMAGE_MIME_TYPES.has(normalizedType);
  }
  const ext = getFileExtension(file.name);
  return SUPPORTED_IMAGE_EXTENSIONS.has(ext);
}

export function partitionImageFiles(files: File[]): {
  accepted: File[];
  rejected: RejectedFileInfo[];
} {
  const accepted: File[] = [];
  const rejected: RejectedFileInfo[] = [];

  for (const file of files) {
    if (!isSupportedImageFile(file)) {
      rejected.push({
        fileName: file.name,
        reason: "Unsupported format. Please select JPG, JPEG, PNG, or WebP files.",
      });
      continue;
    }

    if (file.size === 0) {
      rejected.push({
        fileName: file.name,
        reason: "File is empty (0 bytes).",
      });
      continue;
    }

    if (file.size > MAX_SINGLE_FILE_BYTES) {
      rejected.push({
        fileName: file.name,
        reason: "File exceeds the 30 MB per-image browser safety limit.",
      });
      continue;
    }

    accepted.push(file);
  }

  return { accepted, rejected };
}

export function moveArrayItem<T>(
  items: readonly T[],
  fromIndex: number,
  toIndex: number
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }

  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function sanitizePdfFilename(rawName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed) return "formfit-images.pdf";
  const cleaned = trimmed.replace(/[<>:"/\\|?*\x00-\x1F]/g, "-").trim();
  if (!cleaned) return "formfit-images.pdf";
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}
