export const api = {
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
  geminiApiUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
  geminiModel: import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.5-pro',
  aiRequestDebounce: 1500,
  maxOutputTokens: 65530,
  thinkingBudget: 15785,
  tools: [
    { type: 'url_context', enabled: true },
    { type: 'google_search', enabled: true },
  ],
};

import { GoogleGenAI, GenerateContentResponse, Part, Content, SafetySetting, HarmCategory, HarmBlockThreshold } from '@google/genai';
import { TaskType } from '@core/enums';
import { GeminiServiceResponse, ProcessedFile } from '@core/types';
import { GEMINI_TEXT_MODEL } from '@core/constants';
import { buildPromptComponents, PromptComponent } from '@orchestration/promptBuilder';

export interface ProcessTextsParams {
  processedFiles: ProcessedFile[];
  taskType: TaskType;
  specialRequirements?: string;
  additionalInfo?: string;
  completionScope?: string;
  selectedCompletionEnhancements?: TaskType[];
  previousContextText?: string;
}

let ai: GoogleGenAI | null = null;

const getAiInstance = (): GoogleGenAI => {
  if (!ai) {
    if (!api.geminiApiKey) {
      throw new Error('لم يتم العثور على متغير البيئة VITE_GEMINI_API_KEY.');
    }
    ai = new GoogleGenAI({ apiKey: api.geminiApiKey });
  }
  return ai;
};

const toGeminiParts = (components: PromptComponent[]): Part[] => {
  return components.map(component => {
    if (component.kind === 'inlineData') {
      return {
        inlineData: {
          mimeType: component.mimeType,
          data: component.data,
        },
      } as Part;
    }
    return { text: component.content } as Part;
  });
};

const MAX_RETRIES = 1;

export const processTextsWithGemini = async (params: ProcessTextsParams, retries: number = 0): Promise<GeminiServiceResponse> => {
  try {
    const genAI = getAiInstance();
    const promptComponents = buildPromptComponents({
      files: params.processedFiles,
      taskType: params.taskType,
      specialRequirements: params.specialRequirements,
      additionalInfo: params.additionalInfo,
      completionScope: params.completionScope,
      selectedCompletionEnhancements: params.selectedCompletionEnhancements,
      previousContextText: params.previousContextText,
    });

    const parts = toGeminiParts(promptComponents);
    const contents: Content[] = [{ role: 'user', parts }];

    const safetySettings: SafetySetting[] = [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    ];

    const response: GenerateContentResponse = await genAI.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents,
      config: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
        safetySettings,
      },
    });

    const rawTextOutput = response.text;
    if (!rawTextOutput) {
      if (response.candidates && response.candidates[0] && response.candidates[0].finishReason !== 'STOP') {
        return { error: `إكمال Gemini لم ينته بنجاح: ${response.candidates[0].finishReason}. حاول مرة أخرى لاحقاً.` };
      }
      return { error: 'لم يتم إرجاع استجابة من Gemini.' };
    }

    return { data: rawTextOutput, rawText: rawTextOutput };
  } catch (error: any) {
    console.error(`فشل الاتصال بخدمة Gemini (محاولة ${retries}/${MAX_RETRIES}):`, error);

    if (retries < MAX_RETRIES && (error.status >= 500 || (typeof error.message === 'string' && error.message.toLowerCase().includes('network error')))) {
      await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, retries)));
      return processTextsWithGemini(params, retries + 1);
    }

    let errorMessage = error?.message || 'حدث خطأ أثناء الاتصال بـ Gemini API.';
    if (error.toString && error.toString().toLowerCase().includes('api_key')) {
      errorMessage = 'لم يتم العثور على مفتاح Gemini API. يرجى التأكد من ضبط متغير البيئة VITE_GEMINI_API_KEY.';
    } else if (typeof error.message === 'string' && error.message.toLowerCase().includes('request entity size is larger than limit')) {
      errorMessage = 'حجم البيانات المرسلة إلى Gemini أكبر من المسموح. يرجى تقليل حجم الملفات أو تقسيمها.';
    } else if (typeof error.message === 'string' && (error.message.toLowerCase().includes('unsupported mime type') || error.message.toLowerCase().includes('invalid_argument'))) {
      errorMessage = 'صيغة الملف غير مدعومة من Gemini. يرجى استخدام صيغة مدعومة (نص، PDF، DOCX، صور).';
    } else if (error.status && (error.status === 400 || error.status === 'INVALID_ARGUMENT')) {
      errorMessage = `رفض الطلب من Gemini API: ${error.message || 'Unknown validation error.'}`;
    } else if (error.status >= 500) {
      errorMessage = `خطأ من جهة خوادم Gemini (رمز ${error.status}). حاول لاحقاً.`;
    }

    if (error.response && error.response.error && error.response.error.message) {
      errorMessage = `خطأ من Gemini API: ${error.response.error.message}`;
    } else if (typeof error.message === 'string' && error.message.includes('content') && error.message.includes('blocked')) {
      errorMessage = `تم حجب المحتوى من قبل Gemini API لأسباب السلامة. ${error.message}`;
    }

    return { error: errorMessage };
  }
};
