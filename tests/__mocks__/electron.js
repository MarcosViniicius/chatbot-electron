
const ipcMain = {
  on: jest.fn(),
  handle: jest.fn(),
  emit: jest.fn()
};

const app = {
  getPath: jest.fn(() => 'tmp'),
  getAppPath: jest.fn(() => 'tmp'),
  on: jest.fn(),
  quit: jest.fn(),
  whenReady: jest.fn(() => Promise.resolve()),
  commandLine: {
    appendSwitch: jest.fn()
  }
};

const BrowserWindow = jest.fn(() => ({
  loadFile: jest.fn(),
  webContents: {
    openDevTools: jest.fn(),
    send: jest.fn(),
    setWindowOpenHandler: jest.fn()
  },
  on: jest.fn(),
  removeMenu: jest.fn()
}));

BrowserWindow.getAllWindows = jest.fn(() => []);

const Menu = {
  setApplicationMenu: jest.fn(),
  buildFromTemplate: jest.fn()
};

module.exports = {
  app,
  ipcMain,
  BrowserWindow,
  Menu
};
