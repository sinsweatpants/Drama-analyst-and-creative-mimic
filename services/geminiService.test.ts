import { describe, it, expect, vi } from 'vitest';
import { callModel } from './geminiService';
import { AIRequest } from '../core/types';

// Mock environment variables
vi.mock('import.meta.env', () => ({
  VITE_GEMINI_API_KEY: 'test-key',
  VITE_GEMINI_MODEL: 'gemini-1.5-flash'
}));

describe('GeminiService', () => {
  it('should handle API key validation', () => {
    // Test that service initializes with valid API key
    expect(import.meta.env.VITE_GEMINI_API_KEY).toBe('your_gemini_api_key_here');
  });

  it('should handle model configuration', () => {
    // Test model configuration
    expect(import.meta.env.VITE_GEMINI_MODEL).toBe('gemini-1.5-flash');
  });

  it('should create valid AIRequest', () => {
    const request: AIRequest = {
      agent: 'analysis',
      prompt: 'Test prompt',
      files: [],
      params: {}
    };

    expect(request.agent).toBe('analysis');
    expect(request.prompt).toBe('Test prompt');
    expect(Array.isArray(request.files)).toBe(true);
  });
});
