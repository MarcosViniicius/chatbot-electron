// AI API Integration Tests for all 4 providers

const MockAPI = require('../helpers/mockAPI');
const { mockMessageData, mockAPIResponses } = require('../helpers/mockData');

describe('AI API Integration Tests', () => {
  let mockAPI;

  beforeAll(() => {
    mockAPI = new MockAPI();
  });

  afterEach(() => {
    // Reset handlers after each test
    mockAPI.setupDefaultHandlers();
  });

  describe('MockAPI - OpenRouter', () => {
    const openRouterBaseUrl = 'https://openrouter.ai/api/v1';

    test('should generate mock response for OpenRouter', async () => {
      const config = {
        url: `${openRouterBaseUrl}/chat/completions`,
        method: 'POST',
        data: {
          model: 'free-model',
          messages: [mockMessageData.user('Hello OpenRouter')]
        }
      };

      const response = await mockAPI.mockRequest('openrouter', config);

      expect(response.data).toBeDefined();
      expect(response.data.choices).toBeDefined();
      expect(response.data.choices[0].message.role).toBe('assistant');
      expect(response.data.choices[0].message.content).toBeDefined();
    });

    test('should handle OpenRouter API errors', async () => {
      mockAPI.mockError('openrouter', new Error('Invalid API key'));

      await expect(
        mockAPI.mockRequest('openrouter', {})
      ).rejects.toThrow('Invalid API key');
    });

    test('should extract provider from OpenRouter URL', () => {
      const provider = mockAPI.extractProviderFromURL(openRouterBaseUrl);
      expect(provider).toBe('openrouter');
    });
  });

  describe('MockAPI - OpenAI', () => {
    const openAIBaseUrl = 'https://api.openai.com/v1';

    test('should generate mock response for OpenAI', async () => {
      const config = {
        url: `${openAIBaseUrl}/chat/completions`,
        method: 'POST',
        data: {
          model: 'gpt-3.5-turbo',
          messages: [mockMessageData.user('Hello OpenAI')]
        }
      };

      const response = await mockAPI.mockRequest('openai', config);

      expect(response.data).toBeDefined();
      expect(response.data.choices).toBeDefined();
      expect(response.data.choices[0].message.role).toBe('assistant');
      expect(response.data.choices[0].message.content).toBeDefined();
    });

    test('should handle OpenAI authentication errors', async () => {
      mockAPI.mockError('openai', new Error('Invalid API key'));

      await expect(
        mockAPI.mockRequest('openai', {})
      ).rejects.toThrow('Invalid API key');
    });

    test('should extract provider from OpenAI URL', () => {
      const provider = mockAPI.extractProviderFromURL(openAIBaseUrl);
      expect(provider).toBe('openai');
    });

    test('should support different OpenAI models', async () => {
      const models = ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo'];

      for (const model of models) {
        const response = await mockAPI.mockRequest('openai', {
          url: `${openAIBaseUrl}/chat/completions`,
          data: { model, messages: [] }
        });

        expect(response.data).toBeDefined();
      }
    });
  });

  describe('MockAPI - Anthropic Claude', () => {
    const anthropicBaseUrl = 'https://api.anthropic.com/v1';

    test('should generate mock response for Anthropic', async () => {
      const config = {
        url: `${anthropicBaseUrl}/messages`,
        method: 'POST',
        data: {
          model: 'claude-3-haiku-20240307',
          max_tokens: 1024,
          messages: [mockMessageData.user('Hello Claude')]
        }
      };

      const response = await mockAPI.mockRequest('anthropic', config);

      expect(response.data).toBeDefined();
      expect(response.data.content).toBeDefined();
      expect(response.data.content[0].text).toBeDefined();
    });

    test('should handle Anthropic API errors', async () => {
      mockAPI.mockError('anthropic', new Error('Invalid API key'));

      await expect(
        mockAPI.mockRequest('anthropic', {})
      ).rejects.toThrow('Invalid API key');
    });

    test('should extract provider from Anthropic URL', () => {
      const provider = mockAPI.extractProviderFromURL(anthropicBaseUrl);
      expect(provider).toBe('anthropic');
    });
  });

  describe('MockAPI - Google Gemini', () => {
    const googleBaseUrl = 'https://generativelanguage.googleapis.com/v1beta';

    test('should generate mock response for Google Gemini', async () => {
      const config = {
        url: `${googleBaseUrl}/models/gemini-pro:generateContent`,
        method: 'POST',
        data: {
          contents: [
            {
              parts: [{ text: 'Hello Gemini' }]
            }
          ]
        }
      };

      const response = await mockAPI.mockRequest('google', config);

      expect(response.data).toBeDefined();
      expect(response.data.candidates).toBeDefined();
      expect(response.data.candidates[0].content.parts[0].text).toBeDefined();
    });

    test('should handle Google Gemini API errors', async () => {
      mockAPI.mockError('google', new Error('API key invalid'));

      await expect(
        mockAPI.mockRequest('google', {})
      ).rejects.toThrow('API key invalid');
    });

    test('should extract provider from Google URL', () => {
      const provider = mockAPI.extractProviderFromURL(googleBaseUrl);
      expect(provider).toBe('google');
    });
  });

  describe('Multi-Provider Tests', () => {
    const providers = [
      { name: 'OpenRouter', key: 'openrouter', url: 'https://openrouter.ai/api/v1' },
      { name: 'OpenAI', key: 'openai', url: 'https://api.openai.com/v1' },
      { name: 'Anthropic', key: 'anthropic', url: 'https://api.anthropic.com/v1' },
      { name: 'Google', key: 'google', url: 'https://generativelanguage.googleapis.com/v1beta' }
    ];

    test('all providers should have mock handlers', () => {
      providers.forEach(provider => {
        const handler = mockAPI.getHandler(provider.key);
        expect(handler).toBeDefined();
        expect(typeof handler).toBe('function');
      });
    });

    test('should extract provider from all URLs', () => {
      providers.forEach(provider => {
        const extracted = mockAPI.extractProviderFromURL(provider.url);
        expect(extracted).toBe(provider.key);
      });
    });

    test('should handle concurrent mock requests to multiple providers', async () => {
      const requests = providers.map(provider =>
        mockAPI.mockRequest(provider.key, { url: provider.url })
      );

      const responses = await Promise.all(requests);

      expect(responses).toHaveLength(providers.length);
      responses.forEach(response => {
        expect(response.data).toBeDefined();
      });
    });

    test('should allow custom handlers for each provider', () => {
      const customHandler = async () => ({ data: { custom: 'response' } });

      providers.forEach(provider => {
        mockAPI.setHandler(provider.key, customHandler);
        const handler = mockAPI.getHandler(provider.key);
        expect(handler).toBeDefined();
      });
    });
  });

  describe('MockAPI Configuration', () => {
    test('should set custom handler for a provider', () => {
      const customHandler = async (config) => ({
        data: { message: 'Custom response' }
      });

      mockAPI.setHandler('openai', customHandler);
      const handler = mockAPI.getHandler('openai');

      expect(handler).toBeDefined();
      expect(typeof handler).toBe('function');
    });

    test('should return undefined for unknown provider', () => {
      const handler = mockAPI.getHandler('unknown-provider');
      expect(handler).toBeUndefined();
    });

    test('should throw error when requesting unknown provider', async () => {
      await expect(
        mockAPI.mockRequest('unknown-provider', {})
      ).rejects.toThrow('No mock handler found for provider');
    });
  });
});
