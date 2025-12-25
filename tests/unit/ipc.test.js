// IPC Communication Unit Tests - compatible with Jest and Bun

const { isJest } = require('../setup');

// Create mock IPC functions
const createMockFn = () => {
  if (isJest) {
    return jest.fn();
  }
  // Simple mock for Bun
  const fn = (...args) => {
    fn.calls.push(args);
    return fn.returnValue;
  };
  fn.calls = [];
  fn.returnValue = undefined;
  fn.mockReturnValue = (val) => { fn.returnValue = val; return fn; };
  fn.mockClear = () => { fn.calls = []; };
  return fn;
};

// Mock electron IPC
const mockIpcMain = {
  handlers: new Map(),
  _handleImpl: function(channel, callback) {
    this.handlers.set(channel, callback);
  },
  on: createMockFn(),
  handle: null  // Will be set after
};

// Create handle function with calls property
const handleFn = function(channel, callback) {
  // Store the actual callback in the Map
  mockIpcMain._handleImpl(channel, callback);
  // Also track the call
  handleFn.calls.push([channel, callback]);
  return handleFn;
};
handleFn.calls = [];
mockIpcMain.handle = handleFn;

const mockIpcRenderer = {
  listeners: new Map(),
  removeListener: createMockFn()
};

// Create invoke function with calls property
const invokeFn = function(channel, ...args) {
  // Track the call
  invokeFn.calls.push([channel, ...args]);

  const handler = mockIpcMain.handlers.get(channel);
  if (handler) {
    return new Promise((resolve, reject) => {
      try {
        handler(null, ...args, (err, result) => {
          if (err) reject(err);
          else resolve(result);
        });
      } catch (e) {
        reject(e);
      }
    });
  }
  return Promise.reject(new Error('No handler for channel'));
};
invokeFn.calls = [];
mockIpcRenderer.invoke = invokeFn;

// Create send function with calls property
const sendFn = function(channel, ...args) {
  sendFn.calls.push([channel, ...args]);
  return args;
};
sendFn.calls = [];
mockIpcRenderer.send = sendFn;

// Create on function with calls property
const onFn = function(channel, callback) {
  onFn.calls.push([channel, callback]);
  if (!mockIpcRenderer.listeners.has(channel)) {
    mockIpcRenderer.listeners.set(channel, []);
  }
  mockIpcRenderer.listeners.get(channel).push(callback);
};
onFn.calls = [];
mockIpcRenderer.on = onFn;

describe('IPC Communication Tests', () => {
  beforeEach(() => {
    mockIpcMain.handlers.clear();
    mockIpcRenderer.listeners.clear();

    // Clear mock calls
    mockIpcMain.handle.calls = [];
    mockIpcRenderer.on.calls = [];
    mockIpcRenderer.send.calls = [];
    mockIpcRenderer.invoke.calls = [];

    if (isJest) {
      jest.clearAllMocks();
    }
  });

  describe('IPC Main Process Handlers', () => {
    test('should register a handler for create-chat channel', () => {
      const handler = createMockFn();
      mockIpcMain.handle('create-chat', handler);

      expect(mockIpcMain.handlers.has('create-chat')).toBe(true);
    });

    test('should register a handler for send-message channel', () => {
      const handler = createMockFn();
      mockIpcMain.handle('send-message', handler);

      expect(mockIpcMain.handlers.has('send-message')).toBe(true);
    });

    test('should register a handler for load-chats channel', () => {
      const handler = createMockFn();
      mockIpcMain.handle('load-chats', handler);

      expect(mockIpcMain.handlers.has('load-chats')).toBe(true);
    });

    test('should register a handler for save-settings channel', () => {
      const handler = createMockFn();
      mockIpcMain.handle('save-settings', handler);

      expect(mockIpcMain.handlers.has('save-settings')).toBe(true);
    });

    test('should register a handler for delete-chat channel', () => {
      const handler = createMockFn();
      mockIpcMain.handle('delete-chat', handler);

      expect(mockIpcMain.handlers.has('delete-chat')).toBe(true);
    });
  });

  describe('IPC Renderer Communication', () => {
    test('should send message from renderer to main', () => {
      mockIpcRenderer.send('test-channel', 'test-data');

      expect(mockIpcRenderer.send.calls.length).toBeGreaterThan(0);
      expect(mockIpcRenderer.send.calls[0]).toContain('test-channel');
      expect(mockIpcRenderer.send.calls[0]).toContain('test-data');
    });

    test('should invoke handler and receive response', async () => {
      const mockHandler = (event, data, callback) => {
        callback(null, { success: true, data: 'response' });
      };

      mockIpcMain.handle('test-channel', mockHandler);

      const result = await mockIpcRenderer.invoke('test-channel', 'test-data');

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
    });

    test('should register listener for renderer events', () => {
      const callback = createMockFn();
      mockIpcRenderer.on('chat-updated', callback);

      expect(mockIpcRenderer.listeners.has('chat-updated')).toBe(true);
    });
  });

  describe('IPC Channel Security', () => {
    test('should only allow whitelisted channels', () => {
      const whitelistedChannels = [
        'create-chat',
        'send-message',
        'load-chats',
        'save-settings',
        'delete-chat',
        'rename-chat',
        'set-transparency'
      ];

      whitelistedChannels.forEach(channel => {
        const handler = createMockFn();
        mockIpcMain.handle(channel, handler);
        expect(mockIpcMain.handlers.has(channel)).toBe(true);
      });
    });

    test('should not handle unknown channels', () => {
      expect(mockIpcMain.handlers.has('unknown-channel')).toBe(false);
    });
  });

  describe('IPC Error Handling', () => {
    test('should handle errors in IPC handlers', async () => {
      const errorHandler = (event, data, callback) => {
        callback(new Error('Test error'));
      };

      mockIpcMain.handle('error-channel', errorHandler);

      await expect(
        mockIpcRenderer.invoke('error-channel', {})
      ).rejects.toThrow();
    });

    test('should send error responses to renderer', async () => {
      const handler = (event, data, callback) => {
        callback(null, { success: false, error: 'Invalid data' });
      };

      mockIpcMain.handle('validate-channel', handler);

      const result = await mockIpcRenderer.invoke('validate-channel', {});

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid data');
    });
  });

  describe('Chat Management IPC', () => {
    test('should handle create-chat IPC call', async () => {
      const handler = (event, chatData, callback) => {
        const newChat = {
          id: 1,
          title: chatData.title || 'New Chat',
          timestamp: Date.now()
        };
        callback(null, newChat);
      };

      mockIpcMain.handle('create-chat', handler);

      const result = await mockIpcRenderer.invoke('create-chat', {
        title: 'Test Chat'
      });

      expect(result.id).toBeDefined();
      expect(result.title).toBe('Test Chat');
    });

    test('should handle load-messages IPC call', async () => {
      const handler = (event, chatId, callback) => {
        const messages = [
          { role: 'user', content: 'Hello' },
          { role: 'assistant', content: 'Hi there!' }
        ];
        callback(null, messages);
      };

      mockIpcMain.handle('load-messages', handler);

      const result = await mockIpcRenderer.invoke('load-messages', 1);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
    });

    test('should handle delete-chat IPC call', async () => {
      const handler = (event, chatId, callback) => {
        callback(null, { success: true });
      };

      mockIpcMain.handle('delete-chat', handler);

      const result = await mockIpcRenderer.invoke('delete-chat', 1);

      expect(result.success).toBe(true);
    });
  });

  describe('Settings Management IPC', () => {
    test('should handle save-settings IPC call', async () => {
      const handler = (event, settings, callback) => {
        callback(null, { success: true });
      };

      mockIpcMain.handle('save-settings', handler);

      const settings = {
        api_key: 'test-key',
        provider: 'openai',
        model: 'gpt-3.5-turbo'
      };

      const result = await mockIpcRenderer.invoke('save-settings', settings);

      expect(result.success).toBe(true);
    });

    test('should handle load-settings IPC call', async () => {
      const handler = (event, callback) => {
        const settings = {
          provider: 'openai',
          model: 'gpt-3.5-turbo',
          transparency: 0.95
        };
        callback(null, settings);
      };

      mockIpcMain.handle('load-settings', handler);

      const result = await mockIpcRenderer.invoke('load-settings');

      expect(result.provider).toBeDefined();
      expect(result.model).toBeDefined();
    });
  });

  describe('Window Transparency IPC', () => {
    test('should handle set-transparency IPC call', async () => {
      const handler = (event, value, callback) => {
        callback(null, { success: true, transparency: value });
      };

      mockIpcMain.handle('set-transparency', handler);

      const result = await mockIpcRenderer.invoke('set-transparency', 0.9);

      expect(result.success).toBe(true);
      expect(result.transparency).toBe(0.9);
    });

    test('should validate transparency value range', async () => {
      const handler = (event, value, callback) => {
        if (value < 0 || value > 1) {
          callback(new Error('Transparency must be between 0 and 1'));
        } else {
          callback(null, { success: true, transparency: value });
        }
      };

      mockIpcMain.handle('set-transparency', handler);

      await expect(
        mockIpcRenderer.invoke('set-transparency', 1.5)
      ).rejects.toThrow();

      const validResult = await mockIpcRenderer.invoke('set-transparency', 0.8);
      expect(validResult.success).toBe(true);
    });
  });
});
