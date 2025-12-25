// API mocking utilities for testing

class MockAPI {
  constructor() {
    this.handlers = new Map();
    this.setupDefaultHandlers();
  }

  setupDefaultHandlers() {
    // OpenRouter mock handler
    this.setHandler('openrouter', async (config) => {
      return {
        data: {
          id: 'gen-test',
          choices: [{
            message: {
              role: 'assistant',
              content: 'Mock OpenRouter response'
            }
          }]
        }
      };
    });

    // OpenAI mock handler
    this.setHandler('openai', async (config) => {
      return {
        data: {
          id: 'chatcmpl-test',
          choices: [{
            message: {
              role: 'assistant',
              content: 'Mock OpenAI response'
            }
          }]
        }
      };
    });

    // Anthropic mock handler
    this.setHandler('anthropic', async (config) => {
      return {
        data: {
          id: 'msg-test',
          content: [{
            role: 'assistant',
            text: 'Mock Anthropic response'
          }]
        }
      };
    });

    // Google Gemini mock handler
    this.setHandler('google', async (config) => {
      return {
        data: {
          candidates: [{
            content: {
              parts: [{
                text: 'Mock Google Gemini response'
              }]
            }
          }]
        }
      };
    });
  }

  setHandler(provider, handler) {
    this.handlers.set(provider.toLowerCase(), handler);
  }

  getHandler(provider) {
    return this.handlers.get(provider.toLowerCase());
  }

  async mockRequest(provider, config) {
    const handler = this.getHandler(provider);
    if (handler) {
      return await handler(config);
    }
    throw new Error(`No mock handler found for provider: ${provider}`);
  }

  // Mock axios for testing
  mockAxios() {
    // Lazy load axios only when running tests
    let axios;
    try {
      axios = require('axios');
    } catch (e) {
      console.warn('axios not installed, skipping axios mocks');
      return;
    }

    if (jest) {
      jest.spyOn(axios, 'request').mockImplementation((config) => {
        const provider = this.extractProviderFromURL(config.url);
        return this.mockRequest(provider, config);
      });

      jest.spyOn(axios, 'get').mockImplementation((url, config) => {
        const provider = this.extractProviderFromURL(url);
        return this.mockRequest(provider, { ...config, url, method: 'GET' });
      });

      jest.spyOn(axios, 'post').mockImplementation((url, data, config) => {
        const provider = this.extractProviderFromURL(url);
        return this.mockRequest(provider, { ...config, url, data, method: 'POST' });
      });
    }
  }

  restoreAxios() {
    if (jest) {
      jest.restoreAllMocks();
    }
  }

  extractProviderFromURL(url) {
    if (url.includes('openrouter.ai')) return 'openrouter';
    if (url.includes('api.openai.com')) return 'openai';
    if (url.includes('api.anthropic.com')) return 'anthropic';
    if (url.includes('generativelanguage.googleapis.com')) return 'google';
    return 'unknown';
  }

  // Mock error responses
  mockError(provider, error) {
    this.setHandler(provider, async () => {
      throw error;
    });
  }
}

module.exports = MockAPI;
