import { JsonObject, ProcessedFile, Result } from '@core/types';
import mammoth from 'mammoth';

const readFileAsText = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsText(file);
  });
};

const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.substring(commaIndex + 1) : result);
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const readFileAsArrayBuffer = (file: File): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

interface FileProcessingResult {
  value?: ProcessedFile;
  error?: string;
}

const toBaseProcessedFile = (file: File): ProcessedFile => {
  const metadata: JsonObject = {
    lastModifiedEpochMs: file.lastModified,
  };
  if (file.type) {
    metadata.mimeHint = file.type;
  }
  return {
    fileName: file.name,
    mimeType: file.type || undefined,
    sizeBytes: file.size,
    metadata,
  };
};

const handleTextFile = async (file: File): Promise<FileProcessingResult> => {
  try {
    const text = await readFileAsText(file);
    const base = toBaseProcessedFile(file);
    return {
      value: {
        ...base,
        textContent: text,
        encoding: 'utf8',
      },
    };
  } catch (error: any) {
    console.error(`Error reading text file ${file.name} (${file.type}):`, error);
    return { error: error?.message || 'Unable to read text content.' };
  }
};

const handleDocxFile = async (file: File): Promise<FileProcessingResult> => {
  try {
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const result = await mammoth.extractRawText({ arrayBuffer });
    if (!result.value || result.value.trim() === '') {
      console.warn(`Mammoth.js extracted empty content from DOCX ${file.name}. Messages: ${JSON.stringify(result.messages)}`);
      return { error: 'DOCX extraction returned empty content.' };
    }
    const base = toBaseProcessedFile(file);
    const normalizedMessages = result.messages?.map(message => ({
      type: message.type,
      message: message.message,
    })) ?? [];
    return {
      value: {
        ...base,
        textContent: result.value,
        encoding: 'utf8',
        metadata: {
          ...base.metadata,
          mammothMessages: normalizedMessages,
        },
      },
    };
  } catch (error: any) {
    console.error(`Error processing DOCX file ${file.name}:`, error);
    return { error: error?.message || 'Failed to read DOCX via mammoth.' };
  }
};

const handlePdfOrImage = async (file: File): Promise<FileProcessingResult> => {
  try {
    const base64 = await readFileAsBase64(file);
    const base = toBaseProcessedFile(file);
    return {
      value: {
        ...base,
        binaryContentBase64: base64,
        metadata: {
          ...base.metadata,
          encoding: 'base64',
        },
      },
    };
  } catch (error: any) {
    console.error(`Error converting ${file.name} (${file.type}) to base64:`, error);
    return { error: error?.message || 'Failed to convert file to base64.' };
  }
};

const processFile = async (file: File): Promise<FileProcessingResult> => {
  const mimeType = file.type;

  if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
    return handleTextFile(file);
  }

  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return handleDocxFile(file);
  }

  if (mimeType === 'application/msword') {
    return {
      error: 'Legacy .doc files are not supported. Please convert to .docx, .txt, or .pdf.',
    };
  }

  if (mimeType === 'application/pdf' || mimeType.startsWith('image/')) {
    return handlePdfOrImage(file);
  }

  const textAttempt = await handleTextFile(file);
  if (textAttempt.value) {
    const existingMetadata = textAttempt.value.metadata ?? {};
    return {
      value: {
        ...textAttempt.value,
        metadata: {
          ...existingMetadata,
          fallbackStrategy: 'text-read',
        },
      },
    };
  }

  return {
    error: textAttempt.error || `Unsupported file type: ${mimeType || 'unknown'}.`,
  };
};

export const processFilesForGemini = async (files: File[]): Promise<Result<ProcessedFile[]>> => {
  const processed: ProcessedFile[] = [];
  const failures: Array<{ fileName: string; reason: string }> = [];

  for (const file of files) {
    const outcome = await processFile(file);
    if (outcome.value) {
      processed.push(outcome.value);
    }
    if (outcome.error) {
      failures.push({ fileName: file.name, reason: outcome.error });
    }
  }

  if (failures.length > 0) {
    return {
      ok: false,
      error: {
        code: 'FILE_PROCESSING_ERROR',
        message: 'One or more files could not be processed successfully.',
        details: {
          failures,
          processedCount: processed.length,
        },
      },
    };
  }

  return { ok: true, value: processed };
};
