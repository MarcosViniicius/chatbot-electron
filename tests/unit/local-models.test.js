/**
 * @jest-environment jsdom
 */

// Bun doesn't support @jest-environment directive, so we setup DOM manually
if (typeof document === 'undefined') {
  global.document = {
    body: {
      innerHTML: '',
      querySelector: (sel) => null,
      querySelectorAll: (sel) => []
    }
  };
}

const { setupLocalModels, updateModelStatus } = require('../../src/renderer/scripts/local-models');

describe('Local Models Script', () => {
  let mockChat;
  let container;

  beforeEach(() => {
    // Setup DOM - create mock elements
    const mockElement = (tag, classes, attrs = {}) => {
      const el = {
        tagName: tag,
        className: classes?.join(' ') || '',
        classList: {
          contains: (c) => classes?.includes(c) || false,
          add: () => {},
          remove: () => {}
        },
        style: {},
        textContent: '',
        querySelector: () => null,
        click: () => {},
        disabled: false
      };
      Object.assign(el, attrs);
      return el;
    };

    // Setup querySelector to return our mock elements
    const elements = new Map();
    const createElement = (sel) => {
      if (sel === '[data-model="llama-2"]') {
        if (!elements.has('llama-2')) {
          elements.set('llama-2', mockElement('div', ['local-model-item'], {
            dataset: { model: 'llama-2' },
            querySelector: (sub) => {
              if (sub.includes('action-btn')) return mockElement('button', ['action-btn', 'download-btn'], { disabled: false });
              if (sub.includes('progress-fill')) return mockElement('div', ['progress-fill'], { style: { width: '0%' } });
              if (sub.includes('progress-text')) return mockElement('span', ['progress-text'], { textContent: '0%' });
              return null;
            }
          }));
        }
        return elements.get('llama-2');
      }
      if (sel === '[data-model="mistral"]') {
        if (!elements.has('mistral')) {
          elements.set('mistral', mockElement('div', ['local-model-item'], {
            dataset: { model: 'mistral' },
            querySelector: (sub) => {
              if (sub.includes('action-btn')) return mockElement('button', ['action-btn', 'delete-btn'], { disabled: false });
              if (sub.includes('progress-fill')) return mockElement('div', ['progress-fill'], { style: { width: '0%' } });
              if (sub.includes('progress-text')) return mockElement('span', ['progress-text'], { textContent: '0%' });
              return null;
            }
          }));
        }
        return elements.get('mistral');
      }
      return null;
    };

    container = { querySelector: createElement };

    // Mock window.chat
    mockChat = {
      checkLocalModel: () => Promise.resolve('not-downloaded'),
      downloadLocalModel: () => {},
      deleteLocalModel: () => Promise.resolve(true),
      onDownloadProgress: () => {}
    };

    // Track calls
    mockChat.checkLocalModel = jest.fn().mockResolvedValue('not-downloaded');
    mockChat.downloadLocalModel = jest.fn();
    mockChat.deleteLocalModel = jest.fn().mockResolvedValue(true);
    mockChat.onDownloadProgress = jest.fn();

    global.window = global.window || {};
    window.chat = mockChat;
    window.confirm = () => true;
  });

  test('should initialize and check model status', async () => {
    setupLocalModels();

    expect(mockChat.checkLocalModel).toHaveBeenCalledWith('llama-2');
    expect(mockChat.checkLocalModel).toHaveBeenCalledWith('mistral');

    // Wait for promises to resolve
    await new Promise(process.nextTick);
  });

  test('should handle download button click', async () => {
    setupLocalModels();

    const btn = container.querySelector('[data-model="llama-2"]').querySelector('.action-btn');
    btn.click();

    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toBe('Iniciando...');
    expect(mockChat.downloadLocalModel).toHaveBeenCalledWith('llama-2');
  });

  test('should handle delete button click', async () => {
    setupLocalModels();

    const btn = container.querySelector('[data-model="mistral"]').querySelector('.action-btn');
    btn.click();

    // Wait for async operations
    await new Promise(process.nextTick);

    expect(window.confirm).toBeTruthy();
    expect(mockChat.deleteLocalModel).toHaveBeenCalledWith('mistral');
  });

  test('should update UI on progress', () => {
    setupLocalModels();

    // Get the callback registered
    const progressCallback = mockChat.onDownloadProgress.mock.calls[0][0];

    // Simulate progress
    progressCallback({ modelId: 'llama-2', progress: 50 });

    const item = container.querySelector('[data-model="llama-2"]');
    const progressBar = item.querySelector('.progress-fill');
    const progressText = item.querySelector('.progress-text');

    expect(progressBar.style.width).toBe('50%');
    expect(progressText.textContent).toBe('50%');
  });

  test('should complete download when progress reaches 100%', () => {
    setupLocalModels();

    const progressCallback = mockChat.onDownloadProgress.mock.calls[0][0];

    progressCallback({ modelId: 'llama-2', progress: 100 });

    const item = container.querySelector('[data-model="llama-2"]');
    const btn = item.querySelector('.action-btn');

    expect(btn.textContent).toBe('Excluir');
    expect(btn.classList.contains('delete-btn')).toBe(true);
  });

  describe('updateModelStatus', () => {
    test('should update to ready state', () => {
      const item = container.querySelector('[data-model="llama-2"]');
      updateModelStatus(item, 'ready');

      const btn = item.querySelector('.action-btn');
      expect(btn.textContent).toBe('Excluir');
      expect(btn.classList.contains('delete-btn')).toBe(true);
      expect(btn.disabled).toBe(false);
    });

    test('should update to downloading state', () => {
      const item = container.querySelector('[data-model="llama-2"]');
      updateModelStatus(item, 'downloading');

      const btn = item.querySelector('.action-btn');
      expect(btn.textContent).toBe('Baixando...');
      expect(btn.disabled).toBe(true);
    });

    test('should update to not-downloaded state', () => {
      const item = container.querySelector('[data-model="mistral"]');
      updateModelStatus(item, 'not-downloaded');

      const btn = item.querySelector('.action-btn');
      expect(btn.textContent).toBe('Baixar');
      expect(btn.classList.contains('download-btn')).toBe(true);
      expect(btn.disabled).toBe(false);
    });
  });
});
