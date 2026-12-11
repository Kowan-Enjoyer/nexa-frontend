/**
 * Client-side file checks for the file tools. The backend is the authority;
 * these limits mirror its defaults (MAX_FILES_PER_REQUEST, MAX_FILE_SIZE_MB,
 * MAX_REQUEST_SIZE_MB) so people learn about a problem before uploading.
 * If the backend limits change, change them here too.
 */

export const MB = 1024 * 1024;

export const UPLOAD_LIMITS = {
  maxFiles: 20,
  maxFileBytes: 20 * MB,
  maxTotalBytes: 100 * MB,
} as const;

export interface FileRules {
  /** For the file picker and drag-and-drop: MIME type → extensions. */
  accept: Record<string, string[]>;
  /** For messages: "notes.txt isn't {what}." */
  what: string;
  minFiles: number;
  maxFiles: number;
  maxFileBytes: number;
  maxTotalBytes: number;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = value < 10 ? 1 : 0;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

/** Whether a file matches `accept` by MIME type or, failing that, extension. */
export function isAccepted(file: File, rules: FileRules): boolean {
  if (file.type && file.type in rules.accept) return true;
  const name = file.name.toLowerCase();
  return Object.values(rules.accept)
    .flat()
    .some((extension) => name.endsWith(extension.toLowerCase()));
}

export interface AddResult {
  added: File[];
  /** One message per file that was left out, in the order they came. */
  problems: string[];
}

/**
 * Decides which of `incoming` can join `existing`: right type, not empty, each
 * under the size limit, and the list stays within the count and total limits.
 */
export function addFiles(
  existing: readonly File[],
  incoming: readonly File[],
  rules: FileRules,
): AddResult {
  const added: File[] = [];
  const problems: string[] = [];
  let count = existing.length;
  let total = existing.reduce((sum, file) => sum + file.size, 0);
  let overCount = 0;

  for (const file of incoming) {
    if (!isAccepted(file, rules)) {
      problems.push(`${file.name} isn't ${rules.what}.`);
    } else if (file.size === 0) {
      problems.push(`${file.name} is empty.`);
    } else if (file.size > rules.maxFileBytes) {
      problems.push(
        `${file.name} is larger than ${formatBytes(rules.maxFileBytes)}.`,
      );
    } else if (count >= rules.maxFiles) {
      overCount += 1;
    } else if (total + file.size > rules.maxTotalBytes) {
      problems.push(
        `${file.name} would take the total over ${formatBytes(rules.maxTotalBytes)}.`,
      );
    } else {
      added.push(file);
      count += 1;
      total += file.size;
    }
  }
  if (overCount > 0) {
    problems.push(
      `You can add up to ${rules.maxFiles} files. ${overCount} ${overCount === 1 ? "file was" : "files were"} left out.`,
    );
  }
  return { added, problems };
}
