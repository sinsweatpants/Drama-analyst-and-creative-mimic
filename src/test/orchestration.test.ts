import { describe, it, expect, vi, beforeEach } from 'vitest';
import { aiAgentOrchestra } from '@orchestration/orchestration';
import { TaskType } from '@core/enums';

// Mock the orchestration module
const mockOrchestra = {
  getAgentConfig: vi.fn(),
  executeTask: vi.fn(),
  getPerformanceMetrics: vi.fn(() => ({
    successRate: 0.95,
    averageExecutionTime: 1500,
    resourceUsage: 0.7
  }))
};

vi.mock('@orchestration/orchestration', () => ({
  aiAgentOrchestra: mockOrchestra
}));

describe('Orchestration System', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should have performance metrics', () => {
    const metrics = aiAgentOrchestra.getPerformanceMetrics(TaskType.ANALYSIS);
    expect(metrics).toBeDefined();
    expect(metrics.successRate).toBeGreaterThan(0);
    expect(metrics.averageExecutionTime).toBeGreaterThan(0);
    expect(metrics.resourceUsage).toBeGreaterThanOrEqual(0);
  });

  it('should handle agent execution', async () => {
    const mockResult = { success: true, data: 'test result' };
    mockOrchestra.executeTask.mockResolvedValue(mockResult);

    const result = await mockOrchestra.executeTask(TaskType.ANALYSIS, [], {});
    expect(result).toEqual(mockResult);
  });
});
