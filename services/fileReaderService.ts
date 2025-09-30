import fs from 'fs';
import path from 'path';
import { ProcessedFile, Result } from '../core/types';

export async function readFiles(paths: string[]): Promise<Result<ProcessedFile[]>> {
  try {
    const files: ProcessedFile[] = paths.map(p => {
      const stat = fs.statSync(p);
      const fileName = path.basename(p);
      const sizeBytes = stat.size;
      const buf = fs.readFileSync(p);
      const text = tryDecodeUtf8(buf);
      return {
        absolutePath: path.resolve(p),
        fileName,
        sizeBytes,
        textContent: text ?? undefined,
        bufferContentBase64: text ? undefined : buf.toString('base64'),
      };
    });
    return { ok: true, value: files };
  } catch (e) {
    return { ok: false, error: { code: 'FS_READ_ERROR', message: 'Failed to read files', cause: e } };
  }
}

function tryDecodeUtf8(buf: Buffer): string | null {
  try {
    const s = buf.toString('utf8');
    // heuristic: reject if too many replacement chars
    return /\uFFFD{3,}/.test(s) ? null : s;
  } catch {
    return null;
  }
}
