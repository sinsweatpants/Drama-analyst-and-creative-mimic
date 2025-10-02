import { AIRequest, AIResponse, Result, ProcessedFile } from '@core/types';
import { readFiles } from '@services/fileReaderService';
import { callModel } from '@services/geminiService';

export interface PrepareFilesRequest {
  files: File[];
}

export const prepareFiles = async (request: PrepareFilesRequest): Promise<Result<ProcessedFile[]>> => {
  // This is a placeholder. The actual implementation would need to handle the File objects.
  // For now, we'll assume the paths are available.
  const paths = request.files.map(f => (f as any).path);
  return readFiles(paths);
};

export const submitTask = async (request: AIRequest): Promise<Result<AIResponse>> => {
  // The agent config check might be moved to a higher level or handled differently
  // For now, we'll just pass the request through.
  return callModel(request);
};
