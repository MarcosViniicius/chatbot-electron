// Test setup file - compatible with both Jest and Bun

const fs = require('fs');
const path = require('path');

// Detect test runner
const isJest = typeof jest !== 'undefined';
const isBun = typeof Bun !== 'undefined';

// Mock electron APIs for testing
if (isJest) {
  global.mockElectron = {
    BrowserWindow: jest.fn(),
    app: {
      getPath: jest.fn((name) => {
        const paths = {
          userData: path.join(__dirname, '..', 'test-data'),
          appData: path.join(__dirname, '..', 'test-data')
        };
        return paths[name] || path.join(__dirname, '..', 'test-data');
      }),
      on: jest.fn(),
      quit: jest.fn()
    },
    ipcMain: {
      on: jest.fn(),
      handle: jest.fn()
    },
    ipcRenderer: {
      on: jest.fn(),
      send: jest.fn(),
      invoke: jest.fn()
    },
    Menu: {
      setApplicationMenu: jest.fn()
    }
  };
} else {
  // Bun mocks
  global.mockElectron = {
    BrowserWindow: () => ({}),
    app: {
      getPath: (name) => {
        const paths = {
          userData: path.join(__dirname, '..', 'test-data'),
          appData: path.join(__dirname, '..', 'test-data')
        };
        return paths[name] || path.join(__dirname, '..', 'test-data');
      },
      on: () => {},
      quit: () => {}
    },
    ipcMain: {
      on: () => {},
      handle: () => {}
    },
    ipcRenderer: {
      on: () => {},
      send: () => {},
      invoke: () => {}
    },
    Menu: {
      setApplicationMenu: () => {}
    }
  };
}

// Create test data directory if it doesn't exist
const testDataDir = path.join(__dirname, '..', 'test-data');
if (!fs.existsSync(testDataDir)) {
  fs.mkdirSync(testDataDir, { recursive: true });
}

// Setup and teardown hooks
if (isJest) {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    // Cleanup test data directory
    const testDbPath = path.join(testDataDir, 'chatbot_test.db');
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });
}

// Export for use in other test files
module.exports = {
  isJest,
  isBun,
  testDataDir
};
