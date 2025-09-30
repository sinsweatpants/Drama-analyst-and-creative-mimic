import { TaskType } from '@core/enums';
import { GeminiServiceResponse, ProcessedFile, Result } from '@core/types';
import { getAgentConfig } from './agentFactory';
import { processFilesForGemini } from '@services/fileReaderService';
import { processTextsWithGemini, ProcessTextsParams } from '@services/geminiService';

export interface PrepareFilesRequest {
  files: File[];
}

export const prepareFiles = async (request: PrepareFilesRequest): Promise<Result<ProcessedFile[]>> => {
  return processFilesForGemini(request.files);
};

export interface SubmitTaskRequest extends Omit<ProcessTextsParams, 'processedFiles'> {
  processedFiles: ProcessedFile[];
}

export const submitTask = async (request: SubmitTaskRequest): Promise<GeminiServiceResponse> => {
  const agentConfig = getAgentConfig(request.taskType);
  if (!agentConfig) {
    return { error: `Agent configuration not found for task: ${request.taskType}` };
  }
  return processTextsWithGemini({
    processedFiles: request.processedFiles,
    taskType: request.taskType,
    specialRequirements: request.specialRequirements,
    additionalInfo: request.additionalInfo,
    completionScope: request.completionScope,
    selectedCompletionEnhancements: request.selectedCompletionEnhancements,
    previousContextText: request.previousContextText,
  });
};
