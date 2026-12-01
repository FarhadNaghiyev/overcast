import { gunzipSync } from "node:zlib";

export const MAX_CSV_BYTES = 20_000_000;

export class CsvUploadError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function hasGzipMagicBytes(buf: Buffer): boolean {
  return buf.length >= 2 && buf[0] === 0x1f && buf[1] === 0x8b;
}

/**
 * Decodes an uploaded CSV buffer, transparently gunzipping when gzip-encoded
 * while enforcing the 20 MB uncompressed size limit.
 */
export function decodeUploadedCsvBytes(
  rawBytes: Buffer,
  encoding?: string | null
): string {
  if (rawBytes.byteLength === 0) {
    throw new CsvUploadError(400, "CSV faylı boşdur.");
  }

  const isGzip = encoding === "gzip" || hasGzipMagicBytes(rawBytes);

  if (isGzip) {
    if (rawBytes.byteLength > MAX_CSV_BYTES) {
      throw new CsvUploadError(413, "CSV faylı maksimum 20 MB ola bilər.");
    }
    try {
      const decompressed = gunzipSync(rawBytes, {
        maxOutputLength: MAX_CSV_BYTES,
      });
      if (decompressed.byteLength === 0) {
        throw new CsvUploadError(400, "CSV faylı boşdur.");
      }
      return decompressed.toString("utf-8");
    } catch (err: unknown) {
      if (err instanceof CsvUploadError) throw err;
      if (
        err instanceof RangeError ||
        (typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "ERR_BUFFER_TOO_LARGE")
      ) {
        throw new CsvUploadError(413, "CSV faylı maksimum 20 MB ola bilər.");
      }
      throw new CsvUploadError(400, "Sıxılmış CSV faylı oxunmadı.");
    }
  }

  if (rawBytes.byteLength > MAX_CSV_BYTES) {
    throw new CsvUploadError(413, "CSV faylı maksimum 20 MB ola bilər.");
  }

  return rawBytes.toString("utf-8");
}
