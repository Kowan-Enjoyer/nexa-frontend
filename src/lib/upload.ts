import {
  ApiError,
  NETWORK_ERROR_CODE,
  NETWORK_ERROR_MESSAGE,
  errorFromBody,
  parseRetryAfter,
} from "@/lib/api-client";
import { env } from "@/lib/env";

/** The multipart field the backend reads files from, in order. */
export const FILES_FIELD = "files";

export interface UploadOptions {
  signal?: AbortSignal;
  /** Upload progress from 0 to 1, when the browser knows the total size. */
  onProgress?: (fraction: number) => void;
  /** Every byte is sent; the server is now processing. */
  onUploaded?: () => void;
}

function abortError(): DOMException {
  return new DOMException("The upload was cancelled.", "AbortError");
}

async function errorFromBlob(xhr: XMLHttpRequest): Promise<ApiError> {
  const retryAfter = parseRetryAfter(xhr.getResponseHeader("Retry-After"));
  let body: unknown;
  try {
    const blob = xhr.response as Blob | null;
    body = blob ? JSON.parse(await blob.text()) : undefined;
  } catch {
    body = undefined;
  }
  return errorFromBody(xhr.status, body, retryAfter);
}

/**
 * Uploads `files` (in order) to a backend file tool and resolves with the
 * response file, e.g. a PDF. Uses XMLHttpRequest because `fetch` has no upload
 * progress events.
 *
 * Rejects with `ApiError` for error responses and network failures (the error
 * body arrives as a Blob and is parsed here), or with an `AbortError` when
 * `signal` aborts.
 */
export function uploadFiles(
  path: string,
  files: readonly File[],
  { signal, onProgress, onUploaded }: UploadOptions = {},
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }

    const form = new FormData();
    for (const file of files) form.append(FILES_FIELD, file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${env.apiUrl}${path}`);
    xhr.responseType = "blob";

    const onAbortSignal = () => xhr.abort();
    signal?.addEventListener("abort", onAbortSignal, { once: true });
    const done = () => signal?.removeEventListener("abort", onAbortSignal);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(event.loaded / event.total);
      }
    });
    xhr.upload.addEventListener("load", () => {
      onProgress?.(1);
      onUploaded?.();
    });

    xhr.addEventListener("load", () => {
      done();
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.response as Blob);
      } else {
        void errorFromBlob(xhr).then(reject);
      }
    });
    xhr.addEventListener("error", () => {
      done();
      reject(new ApiError(0, NETWORK_ERROR_CODE, NETWORK_ERROR_MESSAGE));
    });
    xhr.addEventListener("abort", () => {
      done();
      reject(abortError());
    });

    xhr.send(form);
  });
}
