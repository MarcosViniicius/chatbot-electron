// Mock data generators for testing

const mockChatData = {
  valid: () => ({
    id: 1,
    title: 'Test Chat',
    timestamp: Date.now()
  }),

  encrypted: () => ({
    id: 1,
    title: 'U2FsdGVkX1+test_encrypted_title',
    timestamp: Date.now()
  })
};

const mockMessageData = {
  user: (content = 'Hello, AI!') => ({
    role: 'user',
    content: content,
    timestamp: Date.now()
  }),

  assistant: (content = 'Hello! How can I help you?') => ({
    role: 'assistant',
    content: content,
    timestamp: Date.now()
  }),

  encrypted: () => ({
    role: 'user',
    content: 'U2FsdGVkX1+test_encrypted_content',
    timestamp: Date.now()
  })
};

const mockSettingsData = {
  openRouter: () => ({
    api_key: 'test-openrouter-key-123',
    provider: 'openrouter',
    model: 'free-model'
  }),

  openAI: () => ({
    api_key: 'sk-test-openai-key-123',
    provider: 'openai',
    model: 'gpt-3.5-turbo'
  }),

  anthropic: () => ({
    api_key: 'sk-ant-test-key-123',
    provider: 'anthropic',
    model: 'claude-3-haiku'
  }),

  google: () => ({
    api_key: 'test-google-key-123',
    provider: 'google',
    model: 'gemini-pro'
  })
};

const mockAPIResponses = {
  openRouter: {
    choices: [{
      message: {
        role: 'assistant',
        content: 'This is a mock OpenRouter response'
      }
    }]
  },

  openAI: {
    choices: [{
      message: {
        role: 'assistant',
        content: 'This is a mock OpenAI response'
      }
    }]
  },

  anthropic: {
    content: [{
      role: 'assistant',
      text: 'This is a mock Anthropic response'
    }]
  },

  google: {
    candidates: [{
      content: {
        parts: [{
          text: 'This is a mock Google response'
        }]
      }
    }]
  }
};

const mockAPIErrors = {
  invalidKey: {
    response: {
      status: 401
    },
    message: 'Invalid API key'
  },

  rateLimit: {
    response: {
      status: 429
    },
    message: 'Rate limit exceeded'
  },

  serverError: {
    response: {
      status: 500
    },
    message: 'Internal server error'
  }
};

module.exports = {
  mockChatData,
  mockMessageData,
  mockSettingsData,
  mockAPIResponses,
  mockAPIErrors
};
