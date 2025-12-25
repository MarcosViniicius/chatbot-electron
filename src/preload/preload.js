const { contextBridge, ipcRenderer } = require('electron')
let marked;
let hljs;

function getMarked() {
    if (!marked) {
        try {
            // Tenta carregar a versão CJS compatível (4.x)
            marked = require('marked');
        } catch (e) {
            console.error('Failed to load marked:', e);
        }
    }
    return marked;
}

function getHljs() {
    if (!hljs) {
        try {
            hljs = require('highlight.js');
        } catch (e) {
            console.error('Failed to load highlight.js:', e);
        }
    }
    return hljs;
}

contextBridge.exposeInMainWorld('marked', {
    parse: (text) => {
        const m = getMarked();
        // marked 4.x exporta a função diretamente ou via .parse dependendo da importação
        // require('marked') retorna a função em versões antigas ou objeto com parse
        if (m) {
            return typeof m.parse === 'function' ? m.parse(text) : (typeof m === 'function' ? m(text) : text);
        }
        return text;
    },
    setOptions: (options) => {
        const m = getMarked();
        if (m) {
            // marked 4.x suporta highlight nas opções
            if (typeof m.setOptions === 'function') {
                m.setOptions(options);
            } else if (typeof m === 'function' && m.setOptions) {
                m.setOptions(options);
            }
        }
    }
});

contextBridge.exposeInMainWorld('hljs', {
    getLanguage: (lang) => {
        const h = getHljs();
        return h ? h.getLanguage(lang) : null;
    },
    highlight: (code, options) => {
        const h = getHljs();
        return h ? h.highlight(code, options) : { value: code };
    }
});

contextBridge.exposeInMainWorld('chat', {
  send: (message) => ipcRenderer.send('chat:message', message),
  onReceive: (callback) => ipcRenderer.on('chat:reply', (event, ...args) => callback(...args)),
  getModels: (provider) => ipcRenderer.invoke('models:get', provider),
  selectModel: (modelId, provider) => ipcRenderer.send('models:select', modelId, provider),
  getHistory: () => ipcRenderer.invoke('chat:get-history'),
  // Novas funções para gerenciamento de chats
  listChats: () => ipcRenderer.invoke('chat:list'),
  createChat: () => ipcRenderer.invoke('chat:create'),
  loadChat: (chatId) => ipcRenderer.invoke('chat:load', chatId),
  deleteChat: (chatId) => ipcRenderer.invoke('chat:delete', chatId),
  renameChat: (chatId, newTitle) => ipcRenderer.invoke('chat:rename', chatId, newTitle),
  onChatListUpdated: (callback) => ipcRenderer.on('chat:list-updated', () => callback()),
  // Configurações
  getApiKeys: () => ipcRenderer.invoke('settings:get-keys'),
  saveApiKeys: (keys) => ipcRenderer.invoke('settings:save-keys', keys),
  getAppConfig: () => ipcRenderer.invoke('settings:get-config'),
  getTransparency: () => ipcRenderer.invoke('settings:get-transparency'),
  saveTransparency: (value) => ipcRenderer.invoke('settings:save-transparency', value),
  getAccentColor: () => ipcRenderer.invoke('settings:get-accent-color'),
  saveAccentColor: (value) => ipcRenderer.invoke('settings:save-accent-color', value),

  // Local Models
  checkLocalModel: (modelId) => ipcRenderer.invoke('local-model:check', modelId),
  downloadLocalModel: (modelId) => ipcRenderer.send('local-model:download', modelId),
  deleteLocalModel: (modelId) => ipcRenderer.invoke('local-model:delete', modelId),
  onDownloadProgress: (callback) => ipcRenderer.on('local-model:progress', (event, data) => callback(data)),
  abort: () => ipcRenderer.send('chat:abort')
})

contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close')
})