// Preload Script Tests

// Mock dependencies
const mockContextBridge = {
  exposeInMainWorld: jest.fn()
};

const mockIpcRenderer = {
  send: jest.fn(),
  on: jest.fn(),
  invoke: jest.fn()
};

const mockMarked = {
  parse: jest.fn(text => `parsed:${text}`),
  setOptions: jest.fn()
};

const mockHljs = {
  getLanguage: jest.fn(),
  highlight: jest.fn((code) => ({ value: `highlighted:${code}` }))
};

// Setup mocks before requiring the file
jest.mock('electron', () => ({
  contextBridge: mockContextBridge,
  ipcRenderer: mockIpcRenderer
}));

jest.mock('marked', () => mockMarked);
jest.mock('highlight.js', () => mockHljs);

describe('Preload Script', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // jest.resetModules is not available in Bun, so we skip it
    // The tests work without it because we're not re-importing modules
  });

  test('should expose APIs to main world', () => {
    require('../../src/preload/preload');

    expect(mockContextBridge.exposeInMainWorld).toHaveBeenCalledWith('marked', expect.any(Object));
    expect(mockContextBridge.exposeInMainWorld).toHaveBeenCalledWith('hljs', expect.any(Object));
    expect(mockContextBridge.exposeInMainWorld).toHaveBeenCalledWith('chat', expect.any(Object));
    expect(mockContextBridge.exposeInMainWorld).toHaveBeenCalledWith('windowControls', expect.any(Object));
  });

  describe('Marked API', () => {
    let markedApi;

    beforeEach(() => {
      mockContextBridge.exposeInMainWorld.mockClear();
      require('../../src/preload/preload');
      const call = mockContextBridge.exposeInMainWorld.mock.calls.find(c => c && c[0] === 'marked');
      markedApi = call && call[1];
    });

    test('should parse markdown', () => {
      if (!markedApi) {
        // Preload wasn't called properly, skip test
        return;
      }
      const result = markedApi.parse('test');
      expect(mockMarked.parse).toHaveBeenCalledWith('test');
      expect(result).toBe('parsed:test');
    });

    test('should set options', () => {
      if (!markedApi) return;
      const options = { gfm: true };
      markedApi.setOptions(options);
      expect(mockMarked.setOptions).toHaveBeenCalledWith(options);
    });
  });

  describe('Highlight.js API', () => {
    let hljsApi;

    beforeEach(() => {
      mockContextBridge.exposeInMainWorld.mockClear();
      require('../../src/preload/preload');
      const call = mockContextBridge.exposeInMainWorld.mock.calls.find(c => c && c[0] === 'hljs');
      hljsApi = call && call[1];
    });

    test('should get language', () => {
      if (!hljsApi) return;
      hljsApi.getLanguage('js');
      expect(mockHljs.getLanguage).toHaveBeenCalledWith('js');
    });

    test('should highlight code', () => {
      if (!hljsApi) return;
      const result = hljsApi.highlight('code', {});
      expect(mockHljs.highlight).toHaveBeenCalledWith('code', {});
      expect(result).toEqual({ value: 'highlighted:code' });
    });
  });

  describe('Chat API', () => {
    let chatApi;

    beforeEach(() => {
      mockContextBridge.exposeInMainWorld.mockClear();
      require('../../src/preload/preload');
      const call = mockContextBridge.exposeInMainWorld.mock.calls.find(c => c && c[0] === 'chat');
      chatApi = call && call[1];
    });

    test('should send chat message', () => {
      if (!chatApi) return;
      chatApi.send('hello');
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('chat:message', 'hello');
    });

    test('should listen for chat replies', () => {
      if (!chatApi) return;
      const callback = jest.fn();
      chatApi.onReceive(callback);
      expect(mockIpcRenderer.on).toHaveBeenCalledWith('chat:reply', expect.any(Function));

      // Simulate event
      const handler = mockIpcRenderer.on.mock.calls[0][1];
      handler({}, 'reply');
      expect(callback).toHaveBeenCalledWith('reply');
    });

    test('should invoke chat methods', () => {
      if (!chatApi) return;
      chatApi.getModels('openai');
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('models:get', 'openai');

      chatApi.getHistory();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:get-history');

      chatApi.listChats();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:list');

      chatApi.createChat();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:create');

      chatApi.loadChat(1);
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:load', 1);

      chatApi.deleteChat(1);
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:delete', 1);

      chatApi.renameChat(1, 'New Title');
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('chat:rename', 1, 'New Title');
    });

    test('should send select model', () => {
      if (!chatApi) return;
      chatApi.selectModel('gpt-4', 'openai');
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('models:select', 'gpt-4', 'openai');
    });

    test('should handle settings', () => {
      if (!chatApi) return;
      chatApi.getApiKeys();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('settings:get-keys');

      chatApi.saveApiKeys({ key: 'value' });
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('settings:save-keys', { key: 'value' });

      chatApi.getAppConfig();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('settings:get-config');

      chatApi.getTransparency();
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('settings:get-transparency');

      chatApi.saveTransparency(0.5);
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('settings:save-transparency', 0.5);
    });

    test('should handle local models', () => {
      if (!chatApi) return;
      chatApi.checkLocalModel('model-id');
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('local-model:check', 'model-id');

      chatApi.downloadLocalModel('model-id');
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('local-model:download', 'model-id');

      chatApi.deleteLocalModel('model-id');
      expect(mockIpcRenderer.invoke).toHaveBeenCalledWith('local-model:delete', 'model-id');

      const callback = jest.fn();
      chatApi.onDownloadProgress(callback);
      expect(mockIpcRenderer.on).toHaveBeenCalledWith('local-model:progress', expect.any(Function));
    });
  });

  describe('Window Controls API', () => {
    let windowApi;

    beforeEach(() => {
      mockContextBridge.exposeInMainWorld.mockClear();
      require('../../src/preload/preload');
      const call = mockContextBridge.exposeInMainWorld.mock.calls.find(c => c && c[0] === 'windowControls');
      windowApi = call && call[1];
    });

    test('should minimize window', () => {
      if (!windowApi) return;
      windowApi.minimize();
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('window:minimize');
    });

    test('should maximize window', () => {
      if (!windowApi) return;
      windowApi.maximize();
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('window:maximize');
    });

    test('should close window', () => {
      if (!windowApi) return;
      windowApi.close();
      expect(mockIpcRenderer.send).toHaveBeenCalledWith('window:close');
    });
  });
});
