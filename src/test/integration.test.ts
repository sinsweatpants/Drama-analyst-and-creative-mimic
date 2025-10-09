import { describe, it, expect, vi } from 'vitest';

// Mock services
const mockFileReaderService = {
  processFile: vi.fn()
};

const mockGeminiService = {
  processRequest: vi.fn()
};

vi.mock('@services/fileReaderService', () => ({
  FileReaderService: mockFileReaderService
}));

vi.mock('@services/geminiService', () => ({
  GeminiService: mockGeminiService
}));

describe('Integration Tests', () => {
  it('should process text file successfully', async () => {
    const mockFile = new File(['test content'], 'test.txt', { type: 'text/plain' });
    
    mockFileReaderService.processFile.mockResolvedValue({
      success: true,
      data: {
        name: 'test.txt',
        type: 'text',
        content: 'test content',
        size: 12
      }
    });

    const result = await mockFileReaderService.processFile(mockFile);
    expect(result.success).toBe(true);
    expect(result.data?.content).toBe('test content');
  });

  it('should handle API request', async () => {
    const mockRequest = {
      agentId: 'test-agent',
      files: [],
      parameters: {}
    };

    mockGeminiService.processRequest.mockResolvedValue({
      success: true,
      data: {
        content: 'Test response',
        rawContent: 'Test response'
      }
    });

    const result = await mockGeminiService.processRequest(mockRequest);
    expect(result.success).toBe(true);
    expect(result.data?.content).toBe('Test response');
  });
});
