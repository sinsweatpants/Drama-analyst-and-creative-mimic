import { TaskCategory, TaskType } from '@core/enums';
import { ProcessedFile } from '@core/types';
import {
  COMPLETION_ENHANCEMENT_OPTIONS,
  PROMPT_PERSONA_BASE,
  TASK_CATEGORY_MAP,
} from '@core/constants';
import { TASK_SPECIFIC_INSTRUCTIONS, getInstructionFor } from '@agents/taskInstructions';
import { ENHANCED_TASK_DESCRIPTIONS } from './orchestration';

export type PromptComponent =
  | { kind: 'text'; content: string }
  | { kind: 'inlineData'; mimeType: string; data: string; fileName?: string };

export interface PromptBuildInput {
  files: ProcessedFile[];
  taskType: TaskType;
  specialRequirements?: string;
  additionalInfo?: string;
  completionScope?: string;
  selectedCompletionEnhancements?: TaskType[];
  previousContextText?: string;
}

const buildPersonaSection = (taskType: TaskType): string => {
  const description = ENHANCED_TASK_DESCRIPTIONS[taskType] || '';
  const taskLabel = description.split(':')[0]?.trim() || taskType;
  const category = TASK_CATEGORY_MAP[taskType];

  let speciality = '';
  switch (category) {
    case TaskCategory.CORE:
      speciality = `Focus on core task requirements for "${taskLabel}".`;
      break;
    case TaskCategory.ANALYSIS:
      speciality = `Act as a senior dramatic analyst specialising in "${taskLabel}".`;
      break;
    case TaskCategory.CREATIVE:
      speciality = `Adopt a creative writing mindset tailored to "${taskLabel}".`;
      break;
    case TaskCategory.PREDICTIVE:
      speciality = `Evaluate future trajectories and recommendations for "${taskLabel}".`;
      break;
    case TaskCategory.ADVANCED_MODULES:
      speciality = `Operate as an advanced dramaturgical module focusing on "${taskLabel}".`;
      break;
    default:
      speciality = `Provide expert guidance related to "${taskLabel}".`;
      break;
  }

  return PROMPT_PERSONA_BASE.replace('CritiqueConstruct AI', `CritiqueConstruct AI. ${speciality}`);
};

const buildRequirementsSection = (input: PromptBuildInput): string => {
  const segments: string[] = [];

  if (input.specialRequirements) {
    segments.push(`Special Requirements: ${input.specialRequirements}`);
  }
  if (input.additionalInfo) {
    segments.push(`Additional Information: ${input.additionalInfo}`);
  }
  if (input.completionScope) {
    segments.push(`Completion Scope: ${input.completionScope}`);
  }

  if (input.taskType === TaskType.COMPLETION && input.selectedCompletionEnhancements?.length) {
    const enhancementSummaries = input.selectedCompletionEnhancements
      .map((enhancementId) => {
        const detail = COMPLETION_ENHANCEMENT_OPTIONS.find(opt => opt.id === enhancementId);
        return `- ${detail?.label || enhancementId}`;
      })
      .join('\n');
    segments.push(`Completion Enhancements:\n${enhancementSummaries}`);
  }

  if (!segments.length) {
    return '';
  }

  return `\n## User Requirements\n${segments.join('\n')}\n`;
};

export const buildPromptComponents = (input: PromptBuildInput): PromptComponent[] => {
  const components: PromptComponent[] = [];

  const persona = buildPersonaSection(input.taskType);
  const instruction = getInstructionFor(input.taskType) || TASK_SPECIFIC_INSTRUCTIONS[input.taskType] || '';
  const description = ENHANCED_TASK_DESCRIPTIONS[input.taskType] || '';

  let intro = `${persona}\n\n`;
  intro += `## Task Overview\n${description}\n`;
  if (instruction) {
    intro += `\n## Task Instructions\n${instruction}\n`;
  }

  const requirementsSection = buildRequirementsSection(input);
  if (requirementsSection) {
    intro += requirementsSection;
  }

  if (input.previousContextText) {
    intro += `\n## Previous Context\n${input.previousContextText}\n`;
  }

  components.push({ kind: 'text', content: intro.trim() });

  input.files.forEach((file, index) => {
    const header = `\n## Source ${index + 1}: ${file.fileName}${file.mimeType ? ` (${file.mimeType})` : ''}`;
    if (file.textContent) {
      components.push({ kind: 'text', content: `${header}\n${file.textContent}` });
    } else if (file.bufferContentBase64 && file.mimeType) {
      components.push({ kind: 'text', content: `${header}\n[binary attachment included]` });
      components.push({
        kind: 'inlineData',
        mimeType: file.mimeType,
        data: file.bufferContentBase64,
        fileName: file.fileName,
      });
    } else {
      components.push({ kind: 'text', content: `${header}\n[no readable content provided]` });
    }
  });

  return components;
};
