import { AIRequest, AIResponse, Result } from '../core/types';
import { buildPrompt } from '../orchestration/promptBuilder';

export async function callModel(req: AIRequest): Promise<Result<AIResponse>> {
  try {
    const prompt = buildPrompt(req);
    const raw = await invokeGemini(prompt); // استدعاء فعلي/وهمي
    const res: AIResponse = { agent: req.agent, raw, meta: { provider: 'gemini' } };
    return { ok: true, value: res };
  } catch (e: any) {
    return { ok: false, error: { code: 'MODEL_CALL_FAILED', message: String(e?.message ?? e), cause: e } };
  }
}

async function invokeGemini(prompt: string): Promise<string> {
  // TODO: ربط الـ SDK الحقيقي أو mock
  return `MOCK_RESPONSE:\n${prompt.slice(0, 1000)}`;
}
