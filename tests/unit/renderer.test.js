/**
 * @jest-environment jsdom
 */

// Bun doesn't support @jest-environment directive, so we setup DOM manually
if (typeof document === 'undefined') {
  const mockElements = new Map();

  const createElement = (id) => {
    if (!mockElements.has(id)) {
      mockElements.set(id, {
        id: id,
        style: { display: '', getPropertyValue: () => '' },
        textContent: '',
        value: '',
        children: [],
        classList: { contains: () => false },
        addEventListener: () => {},
        removeEventListener: () => {}
      });
    }
    return mockElements.get(id);
  };

  global.document = {
    body: {
      innerHTML: '',
      children: [],
      appendChild: () => {},
      removeChild: () => {}
    },
    getElementById: createElement,
    querySelector: (sel) => {
      if (sel.startsWith('#')) {
        return createElement(sel.slice(1));
      }
      return null;
    },
    querySelectorAll: () => [],
    createElement: () => ({
      style: {},
      textContent: '',
      children: [],
      appendChild: () => {}
    })
  };

  global.documentElement = {
    style: {
      getPropertyValue: () => '',
      setProperty: () => {}
    }
  };
}

// Mock local-models before requiring renderer
jest.mock('../../src/renderer/scripts/local-models', () => ({
  setupLocalModels: jest.fn(),
  updateModelStatus: jest.fn()
}));

describe('Renderer Script', () => {
  let renderer;
  let mockChat;
  let mockWindowControls;

  beforeEach(() => {
    // Setup DOM elements
    const createElement = (id, initialStyle = '') => {
      const el = {
        id: id,
        style: { display: initialStyle, getPropertyValue: () => initialStyle },
        textContent: '',
        value: '',
        children: [],
        classList: { contains: () => false },
        addEventListener: () => {},
        removeEventListener: () => {}
      };
      return el;
    };

    // Create mock DOM structure
    const mockElements = new Map();
    [
      'chat-container', 'message-input', 'send-btn', 'model-select',
      'provider-select', 'history-list', 'new-chat-btn', 'menu-btn',
      'settings-btn', 'settings-modal', 'key-openrouter', 'key-openai',
      'key-anthropic', 'key-gemini', 'save-settings-btn', 'welcome-screen',
      'greeting-text', 'header', 'header-controls', 'input-area',
      'min-btn', 'max-btn', 'close-btn', 'transparency-slider',
      'transparency-value', 'toast-container', 'delete-modal',
      'confirm-delete-btn', 'cancel-delete-btn'
    ].forEach(id => mockElements.set(id, createElement(id)));

    // Override document.getElementById to return our mocks
    const originalGetElementById = document.getElementById;
    document.getElementById = (id) => {
      if (mockElements.has(id)) {
        return mockElements.get(id);
      }
      return originalGetElementById(id);
    };

    // Override querySelector for specific selectors
    document.querySelector = (sel) => {
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        if (mockElements.has(id)) return mockElements.get(id);
      }
      return originalGetElementById(sel);
    };

    // Mock window APIs
    mockChat = {
      getApiKeys: () => Promise.resolve({}),
      saveApiKeys: () => Promise.resolve(),
      getTransparency: () => Promise.resolve(0),
      saveTransparency: () => Promise.resolve(),
      getAppConfig: () => Promise.resolve({}),
      getModels: () => Promise.resolve([]),
      selectModel: () => {},
      send: () => {},
      onReceive: () => {},
      listChats: () => Promise.resolve([]),
      createChat: () => Promise.resolve({ id: 1, title: 'New Chat', messages: [] }),
      loadChat: () => Promise.resolve({ id: 1, title: 'Chat 1', messages: [] }),
      deleteChat: () => Promise.resolve(),
      renameChat: () => Promise.resolve(),
      onChatListUpdated: () => {},
      checkLocalModel: () => {},
      downloadLocalModel: () => {},
      deleteLocalModel: () => {},
      onDownloadProgress: () => {}
    };

    // Track calls with jest
    mockChat.getApiKeys = jest.fn().mockResolvedValue({});
    mockChat.saveApiKeys = jest.fn().mockResolvedValue();
    mockChat.getTransparency = jest.fn().mockResolvedValue(0);
    mockChat.saveTransparency = jest.fn().mockResolvedValue();
    mockChat.getAppConfig = jest.fn().mockResolvedValue({});
    mockChat.getModels = jest.fn().mockResolvedValue([]);
    mockChat.selectModel = jest.fn();
    mockChat.send = jest.fn();
    mockChat.onReceive = jest.fn();
    mockChat.listChats = jest.fn().mockResolvedValue([]);
    mockChat.createChat = jest.fn().mockResolvedValue({ id: 1, title: 'New Chat', messages: [] });
    mockChat.loadChat = jest.fn().mockResolvedValue({ id: 1, title: 'Chat 1', messages: [] });
    mockChat.deleteChat = jest.fn().mockResolvedValue();
    mockChat.renameChat = jest.fn().mockResolvedValue();
    mockChat.onChatListUpdated = jest.fn();
    mockChat.checkLocalModel = jest.fn();
    mockChat.downloadLocalModel = jest.fn();
    mockChat.deleteLocalModel = jest.fn();
    mockChat.onDownloadProgress = jest.fn();

    mockWindowControls = {
      minimize: jest.fn(),
      maximize: jest.fn(),
      close: jest.fn()
    };

    global.window = global.window || {};
    window.chat = mockChat;
    window.windowControls = mockWindowControls;
    window.marked = {
      parse: jest.fn(text => `<p>${text}</p>`),
      setOptions: jest.fn()
    };
    window.hljs = {
      getLanguage: jest.fn(),
      highlight: jest.fn()
    };

    // Clear mocks instead of resetModules (not available in Bun)
    jest.clearAllMocks();
    renderer = require('../../src/renderer/scripts/renderer');
  });

  test('should update greeting based on time', () => {
    // Mock Date
    const realDate = Date;
    global.Date = class extends Date {
      getHours() { return 10; }
    };

    renderer.updateGreeting();
    expect(document.getElementById('greeting-text').textContent).toBe('Bom dia');

    global.Date = realDate;
  });

  test('should show welcome screen', () => {
    renderer.showWelcomeScreen();
    expect(document.getElementById('welcome-screen').style.display).toBe('flex');
  });

  test('should show chat interface', () => {
    renderer.showChatInterface();
    expect(document.getElementById('chat-container').style.display).toBe('flex');
  });

  test('should set transparency', () => {
    renderer.setTransparency(0.5);
    expect(document.getElementById('transparency-value').textContent).toBe('50%');
  });

  test('should load models', async () => {
    mockChat.getModels.mockResolvedValue([
      { id: 'gpt-4', name: 'GPT-4' },
      { id: 'gpt-3.5', name: 'GPT-3.5' }
    ]);

    await renderer.loadModels('openai');

    expect(mockChat.selectModel).toHaveBeenCalledWith('gpt-4', 'openai');
  });

  test('should send message', () => {
    const input = document.getElementById('message-input');
    input.value = 'Hello';

    renderer.sendMessage();

    expect(mockChat.send).toHaveBeenCalledWith('Hello');
    expect(input.value).toBe('');
  });

  test('should add message to chat', () => {
    renderer.addMessage('Hello', 'user');
    const container = document.getElementById('chat-container');
    expect(container.children.length).toBe(1);
  });

  test('should create new chat', async () => {
    await renderer.createNewChat();

    expect(mockChat.createChat).toHaveBeenCalled();
    expect(document.getElementById('chat-container').style.display).toBe('flex');
  });

  test('should load chat list', async () => {
    mockChat.listChats.mockResolvedValue([
      { id: 1, title: 'Chat 1' },
      { id: 2, title: 'Chat 2' }
    ]);

    await renderer.loadChatList();

    const list = document.getElementById('history-list');
    expect(list.children.length).toBe(2);
  });

  test('should handle delete modal', () => {
    renderer.showDeleteModal(123);
    expect(document.getElementById('delete-modal').style.display).toBe('block');

    renderer.hideDeleteModal();
    expect(document.getElementById('delete-modal').style.display).toBe('none');
  });

  test('should show toast', () => {
    jest.useFakeTimers();
    renderer.showToast('Success');

    const container = document.getElementById('toast-container');
    expect(container.children.length).toBe(1);
    expect(container.textContent).toContain('Success');

    jest.runAllTimers();
  });
});
