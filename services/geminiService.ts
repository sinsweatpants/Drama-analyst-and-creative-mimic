import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import { AIRequest, AIResponse, Result } from '../core/types';
import { buildPrompt } from '../orchestration/promptBuilder';
import { config } from '../config/environment';

// =====================================================
// Gemini Service Configuration
// =====================================================

interface GeminiConfig {
  apiKey: string;
  model: string;
  maxRetries: number;
  retryDelay: number;
  timeout: number;
}

class GeminiService {
  private config: GeminiConfig;
  private genAI: GoogleGenerativeAI | null = null;
  private model: GenerativeModel | null = null;

  constructor() {
    this.config = {
      apiKey: config.api.geminiKey,
      model: config.api.geminiModel,
      maxRetries: config.api.retries,
      retryDelay: 1000,
      timeout: config.api.timeout,
    };

    if (this.config.apiKey) {
      this.initialize();
    }
  }

  private initialize(): void {
    try {
      this.genAI = new GoogleGenerativeAI(this.config.apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.config.model,
        generationConfig: {
          temperature: 0.9,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
      });
      console.log('✅ Gemini API initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Gemini:', error);
      throw error;
    }
  }

  async generateContent(prompt: string): Promise<string> {
    if (!this.model) {
      throw new Error('Gemini model not initialized. Please check your API key.');
    }

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        console.log(`🔄 Gemini API call attempt ${attempt}/${this.config.maxRetries}`);

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Request timeout')), this.config.timeout);
        });

        const generatePromise = this.model.generateContent(prompt);

        const result = await Promise.race([generatePromise, timeoutPromise]);
        const response = await result.response;
        const text = response.text();

        if (!text) {
          throw new Error('Empty response from Gemini');
        }

        console.log('✅ Gemini API call successful');
        return text;

      } catch (error: any) {
        lastError = error;
        console.error(`❌ Gemini API error (attempt ${attempt}):`, error.message);

        if (attempt < this.config.maxRetries) {
          const delay = this.config.retryDelay * attempt;
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(
      `Gemini API failed after ${this.config.maxRetries} attempts. Last error: ${lastError?.message}`
    );
  }
}

// Singleton instance
const geminiService = new GeminiService();

// =====================================================
// Public API
// =====================================================

export async function callModel(req: AIRequest): Promise<Result<AIResponse>> {
  try {
    const prompt = buildPrompt(req);

    console.log('📤 Sending request to Gemini...');
    const raw = await geminiService.generateContent(prompt);

    const res: AIResponse = {
      agent: req.agent,
      raw,
      meta: {
        provider: 'gemini',
        model: import.meta.env.VITE_GEMINI_MODEL || 'gemini-2.0-flash-exp',
        timestamp: new Date().toISOString()
      }
    };

    return { ok: true, value: res };
  } catch (e: any) {
    console.error('❌ Model call failed:', e);

    let userMessage = 'فشل الاتصال بخدمة الذكاء الاصطناعي';
    let errorCode = 'MODEL_CALL_FAILED';

    if (e.message?.includes('API key')) {
      userMessage = 'مفتاح API غير صالح أو مفقود. يرجى التحقق من إعدادات المشروع.';
      errorCode = 'INVALID_API_KEY';
    } else if (e.message?.includes('timeout')) {
      userMessage = 'انتهت مهلة الطلب. يرجى المحاولة مرة أخرى.';
      errorCode = 'REQUEST_TIMEOUT';
    } else if (e.message?.includes('quota')) {
      userMessage = 'تم تجاوز حد الاستخدام. يرجى المحاولة لاحقاً.';
      errorCode = 'QUOTA_EXCEEDED';
    }

    return {
      ok: false,
      error: {
        code: errorCode,
        message: userMessage,
        cause: e
      }
    };
  }
}