const { app, BrowserWindow, ipcMain, Menu } = require('electron/main')
const path = require('node:path')
const crypto = require('crypto');
const sqlite3 = require('sqlite3');
const fs = require('fs');
const https = require('https');
let nodeLlamaCpp; // Will be loaded dynamically

// Otimizações de Inicialização e Memória
// Desabilita o menu padrão imediatamente para evitar overhead na inicialização
Menu.setApplicationMenu(null);

app.commandLine.appendSwitch('disable-site-isolation-trials');
app.commandLine.appendSwitch('renderer-process-limit', '1');
app.commandLine.appendSwitch('disable-features', 'OutOfBlinkCors');

const SITE_URL = 'https://electron-chatbot.local';
const SITE_NAME = 'Electron Chatbot';

const SYSTEM_PROMPT = "Você é um assistente útil, inteligente e amigável. Responda sempre em Português do Brasil. Todo código, comando de execução, planilhas e dados estruturados devem ser sempre gerados e exibidos de forma organizada em Markdown.";

// Configuração de Segurança Local
const SECRET_PHRASE = 'electrum-local-project-secret';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(SECRET_PHRASE).digest();
const IV_LENGTH = 16;

function encrypt(text) {
    if (!text) return text;
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
    if (!text) return text;
    try {
        const textParts = text.split(':');
        if (textParts.length < 2) return text; // Não parece encriptado
        const iv = Buffer.from(textParts.shift(), 'hex');
        const encryptedText = Buffer.from(textParts.join(':'), 'hex');
        const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (e) {
        return text; 
    }
}

// Banco de dados local na pasta do projeto (Root)
const DB_PATH = path.join(app.getAppPath(), 'chatbot.db');
const db = new sqlite3.Database(DB_PATH);

// Inicializar Banco de Dados
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS chats (
    id TEXT PRIMARY KEY,
    title TEXT,
    timestamp INTEGER
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chat_id TEXT,
    role TEXT,
    content TEXT,
    timestamp INTEGER,
    FOREIGN KEY(chat_id) REFERENCES chats(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  )`);
});

let activeChatId = null;
let currentModel = '';
let currentProvider = 'openrouter';

// Carregar configurações
db.get("SELECT value FROM settings WHERE key = 'currentModel'", (err, row) => {
  if (row) currentModel = row.value;
});
db.get("SELECT value FROM settings WHERE key = 'currentProvider'", (err, row) => {
  if (row) currentProvider = row.value;
});

function getApiKey(provider) {
    return new Promise((resolve) => {
        db.get("SELECT value FROM settings WHERE key = ?", [`key-${provider}`], (err, row) => {
            resolve(row ? decrypt(row.value) : null);
        });
    });
}

const MODELS_DIR = path.join(app.getPath('userData'), 'models');
if (!fs.existsSync(MODELS_DIR)) fs.mkdirSync(MODELS_DIR, { recursive: true });

const LOCAL_MODELS = {
    'tinyllama': {
        name: 'TinyLlama 1.1B Chat',
        filename: 'tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf',
        url: 'https://huggingface.co/TheBloke/TinyLlama-1.1B-Chat-v1.0-GGUF/resolve/main/tinyllama-1.1b-chat-v1.0.Q4_K_M.gguf'
    },
    'phi3': {
        name: 'Phi-3 Mini 4k',
        filename: 'Phi-3-mini-4k-instruct-q4.gguf',
        url: 'https://huggingface.co/microsoft/Phi-3-mini-4k-instruct-gguf/resolve/main/Phi-3-mini-4k-instruct-q4.gguf'
    },
    'qwen': {
        name: 'Qwen 1.5 1.8B Chat',
        filename: 'qwen1_5-1_8b-chat-q4_k_m.gguf',
        url: 'https://huggingface.co/Qwen/Qwen1.5-1.8B-Chat-GGUF/resolve/main/qwen1_5-1_8b-chat-q4_k_m.gguf'
    }
};

function createWindow () {
  const win = new BrowserWindow({
    width: 1080,
    height: 720,
    frame: false, // Remove a moldura nativa
    transparent: true, // Habilita transparência
    backgroundColor: '#00000000', // Fundo transparente inicial
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      spellcheck: false, // Otimização de RAM
      backgroundThrottling: true // Reduz recursos quando em segundo plano
    }
  })

  win.removeMenu(); // Remove menu nativo para economizar memória
  
  // Open external links in default browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    require('electron').shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, '../renderer/index.html'))
}

// Window Controls Handlers (Global)
ipcMain.on('window:minimize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.minimize();
});

ipcMain.on('window:maximize', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) {
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
  }
});

ipcMain.on('window:close', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) win.close();
});

app.whenReady().then(() => {
  createWindow()

  // --- Settings Handlers ---
  ipcMain.handle('settings:get-keys', async () => {
    const keys = {};
    const providers = ['openrouter', 'openai', 'anthropic', 'gemini'];
    for (const p of providers) {
        keys[p] = await getApiKey(p);
    }
    return keys;
  });

  ipcMain.handle('settings:save-keys', async (event, keys) => {
    db.serialize(() => {
        for (const [provider, key] of Object.entries(keys)) {
            const encryptedValue = encrypt(key);
            db.run("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [`key-${provider}`, encryptedValue]);
        }
    });
    return true;
  });

  ipcMain.handle('settings:get-config', () => {
    return { provider: currentProvider, model: currentModel };
  });

  ipcMain.handle('settings:save-transparency', (event, value) => {
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('appTransparency', ?)", [value]);
      return true;
  });

  ipcMain.handle('settings:get-transparency', () => {
      return new Promise((resolve) => {
          db.get("SELECT value FROM settings WHERE key = 'appTransparency'", (err, row) => {
              // Default 0.9 (90% transparency = 10% opacity)
              resolve(row ? parseFloat(row.value) : 0.9); 
          });
      });
  });

  ipcMain.handle('settings:save-accent-color', (event, value) => {
      db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('accentColor', ?)", [value]);
      return true;
  });

  ipcMain.handle('settings:get-accent-color', () => {
      return new Promise((resolve) => {
          db.get("SELECT value FROM settings WHERE key = 'accentColor'", (err, row) => {
              resolve(row ? row.value : '#2563eb'); // Default blue
          });
      });
  });

  // --- Local Models Handlers ---
  ipcMain.handle('local-model:check', (event, modelId) => {
      const config = LOCAL_MODELS[modelId];
      if (!config) return 'not-found';
      const modelPath = path.join(MODELS_DIR, config.filename);
      if (fs.existsSync(modelPath)) return 'ready';
      // Check if downloading (simple check via temp file existence)
      if (fs.existsSync(modelPath + '.download')) return 'downloading';
      return 'not-downloaded';
  });

  ipcMain.handle('local-model:delete', (event, modelId) => {
      const config = LOCAL_MODELS[modelId];
      if (!config) return false;
      const modelPath = path.join(MODELS_DIR, config.filename);
      if (fs.existsSync(modelPath)) fs.unlinkSync(modelPath);
      return true;
  });

  ipcMain.on('local-model:download', (event, modelId) => {
      const config = LOCAL_MODELS[modelId];
      if (!config) return;

      const destPath = path.join(MODELS_DIR, config.filename);
      const tempPath = destPath + '.download';
      const file = fs.createWriteStream(tempPath);

      https.get(config.url, (response) => {
          // Handle redirects
          if (response.statusCode === 301 || response.statusCode === 302) {
              https.get(response.headers.location, (redirectResponse) => {
                  handleDownload(redirectResponse, file, event, modelId, tempPath, destPath);
              });
          } else {
              handleDownload(response, file, event, modelId, tempPath, destPath);
          }
      }).on('error', (err) => {
          fs.unlink(tempPath, () => {});
          event.reply('local-model:error', err.message);
      });
  });

  function handleDownload(response, file, event, modelId, tempPath, destPath) {
      const totalLength = parseInt(response.headers['content-length'], 10);
      let downloaded = 0;

      response.pipe(file);

      response.on('data', (chunk) => {
          downloaded += chunk.length;
          const progress = (downloaded / totalLength) * 100;
          event.reply('local-model:progress', { modelId, progress });
      });

      file.on('finish', () => {
          file.close(() => {
              fs.renameSync(tempPath, destPath);
              event.reply('local-model:progress', { modelId, progress: 100 });
          });
      });
  }

  // --- Models Handler ---
  ipcMain.handle('models:get', async (event, provider) => {
    const apiKey = await getApiKey(provider);
    
    try {
        if (provider === 'openrouter') {
            const response = await fetch('https://openrouter.ai/api/v1/models');
            const data = await response.json();
            
            // Filtra apenas modelos gratuitos (pricing zero)
            const freeModels = data.data.filter(model => {
                const promptPrice = parseFloat(model.pricing.prompt);
                const completionPrice = parseFloat(model.pricing.completion);
                return promptPrice === 0 && completionPrice === 0;
            }).sort((a, b) => a.name.localeCompare(b.name));

            return freeModels;
        } 
        else if (provider === 'openai') {
            if (!apiKey) return [{id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo (Requer Key)'}, {id: 'gpt-4', name: 'GPT-4 (Requer Key)'}];
            const response = await fetch('https://api.openai.com/v1/models', {
                headers: { 'Authorization': `Bearer ${apiKey}` }
            });
            const data = await response.json();
            return data.data.filter(m => m.id.includes('gpt')).sort((a, b) => a.id.localeCompare(b.id));
        }
        else if (provider === 'anthropic') {
             // Anthropic doesn't have a public models endpoint like OpenAI easily accessible without setup, 
             // returning static list for simplicity or if key is missing.
             return [
                 {id: 'claude-3-opus-20240229', name: 'Claude 3 Opus'},
                 {id: 'claude-3-sonnet-20240229', name: 'Claude 3 Sonnet'},
                 {id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku'}
             ];
        }
        else if (provider === 'gemini') {
            if (!apiKey) return [{id: 'gemini-pro', name: 'Gemini Pro (Requer Key)'}];
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
            const data = await response.json();
            return data.models.map(m => ({id: m.name.replace('models/', ''), name: m.displayName}));
        }
        else if (provider === 'local') {
            const models = [];
            for (const [id, config] of Object.entries(LOCAL_MODELS)) {
                const modelPath = path.join(MODELS_DIR, config.filename);
                if (fs.existsSync(modelPath)) {
                    models.push({id: id, name: config.name});
                }
            }
            if (models.length === 0) return [{id: 'none', name: 'Nenhum modelo baixado (Vá em Configurações)'}];
            return models;
        }
        return [];
    } catch (error) {
        console.error(`Erro ao buscar modelos para ${provider}:`, error);
        return [];
    }
  });

  // Handler para obter lista de chats (resumo)
  ipcMain.handle('chat:list', () => {
    return new Promise((resolve, reject) => {
      db.all("SELECT * FROM chats ORDER BY timestamp DESC", (err, rows) => {
        if (err) reject(err);
        else {
            const decryptedRows = rows.map(row => ({
                ...row,
                title: decrypt(row.title)
            }));
            resolve(decryptedRows);
        }
      });
    });
  });

  // Handler para criar novo chat
  ipcMain.handle('chat:create', () => {
    const id = crypto.randomUUID();
    const timestamp = Date.now();
    const title = encrypt('Novo Chat');
    
    return new Promise((resolve, reject) => {
      db.run("INSERT INTO chats (id, title, timestamp) VALUES (?, ?, ?)", [id, title, timestamp], (err) => {
        if (err) reject(err);
        else {
          activeChatId = id;
          resolve({ id, title: 'Novo Chat', timestamp, messages: [] });
        }
      });
    });
  });

  // Handler para carregar um chat específico
  ipcMain.handle('chat:load', (event, chatId) => {
    return new Promise((resolve, reject) => {
      db.all("SELECT * FROM messages WHERE chat_id = ? ORDER BY timestamp ASC", [chatId], (err, rows) => {
        if (err) reject(err);
        else {
          activeChatId = chatId;
          db.get("SELECT * FROM chats WHERE id = ?", [chatId], (err, chat) => {
             if (chat) {
                 const messages = rows.map(row => ({
                     ...row,
                     content: decrypt(row.content)
                 }));
                 resolve({ ...chat, title: decrypt(chat.title), messages: messages });
             }
             else resolve(null);
          });
        }
      });
    });
  });

  // Handler para deletar chat
  ipcMain.handle('chat:delete', (event, chatId) => {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run("DELETE FROM messages WHERE chat_id = ?", [chatId]);
        db.run("DELETE FROM chats WHERE id = ?", [chatId], (err) => {
          if (err) reject(err);
          else {
            if (activeChatId === chatId) activeChatId = null;
            resolve(true);
          }
        });
      });
    });
  });

  // Handler para renomear chat
  ipcMain.handle('chat:rename', (event, chatId, newTitle) => {
    return new Promise((resolve, reject) => {
      db.run("UPDATE chats SET title = ? WHERE id = ?", [encrypt(newTitle), chatId], (err) => {
        if (err) reject(err);
        else resolve(true);
      });
    });
  });

  // Handler para selecionar modelo
  ipcMain.on('models:select', async (event, modelId, provider) => {
    // Abort current generation if exists
    if (global.currentAbortController) {
        global.currentAbortController.abort();
        global.currentAbortController = null;
    }

    // Cleanup local model if switching away or changing model
    if (provider !== 'local' || (global.currentLoadedModel && global.currentLoadedModel !== modelId)) {
        if (global.llamaModel || global.llamaContext || global.llamaSession) {
            console.log('Disposing local model resources...');
            try {
                if (global.llamaSession) {
                     // Check if dispose exists (it might not in all versions, but good practice)
                     if (typeof global.llamaSession.dispose === 'function') await global.llamaSession.dispose();
                }
                if (global.llamaContext) await global.llamaContext.dispose();
                if (global.llamaModel) await global.llamaModel.dispose();
                
                // Attempt to dispose the Llama instance if stored
                if (global.llamaInstance && typeof global.llamaInstance.dispose === 'function') {
                    await global.llamaInstance.dispose();
                }
            } catch (e) { console.error('Error disposing model:', e); }
            
            global.llamaModel = null;
            global.llamaContext = null;
            global.llamaSession = null;
            global.llamaInstance = null;
            global.currentLoadedModel = null;
        }
    }

    currentModel = modelId;
    currentProvider = provider;
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('currentModel', ?)", [modelId]);
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('currentProvider', ?)", [provider]);
    console.log(`Modelo selecionado: ${currentModel} (${currentProvider})`);
  });


  ipcMain.on('chat:abort', () => {
      if (global.currentAbortController) {
          global.currentAbortController.abort();
          global.currentAbortController = null;
      }
  });

  ipcMain.on('chat:message', async (event, message) => {
    // Initialize AbortController
    if (global.currentAbortController) global.currentAbortController.abort();
    global.currentAbortController = new AbortController();
    const signal = global.currentAbortController.signal;

    if (!currentModel) {
      event.reply('chat:reply', 'Erro: Nenhum modelo selecionado.');
      return;
    }

    const apiKey = await getApiKey(currentProvider);
    if (!apiKey && currentProvider !== 'openrouter' && currentProvider !== 'local') { // OpenRouter has free models, others usually don't
         event.reply('chat:reply', `Erro: API Key para ${currentProvider} não configurada.`);
         return;
    }

    // Se não houver chat ativo, cria um
    if (!activeChatId) {
        const id = crypto.randomUUID();
        const timestamp = Date.now();
        const title = message.substring(0, 30) + (message.length > 30 ? '...' : '');
        
        await new Promise((resolve) => {
            db.run("INSERT INTO chats (id, title, timestamp) VALUES (?, ?, ?)", [id, encrypt(title), timestamp], (err) => {
                if (!err) activeChatId = id;
                resolve();
            });
        });
        
        event.sender.send('chat:list-updated');
    } else {
        db.run("UPDATE chats SET timestamp = ? WHERE id = ?", [Date.now(), activeChatId]);
        db.get("SELECT title FROM chats WHERE id = ?", [activeChatId], (err, row) => {
            if (row) {
                 const currentTitle = decrypt(row.title);
                 if (currentTitle === 'Novo Chat') {
                     const newTitle = message.substring(0, 30) + (message.length > 30 ? '...' : '');
                     db.run("UPDATE chats SET title = ? WHERE id = ?", [encrypt(newTitle), activeChatId]);
                     event.sender.send('chat:list-updated');
                 }
            }
        });
    }

    db.run("INSERT INTO messages (chat_id, role, content, timestamp) VALUES (?, ?, ?, ?)", 
        [activeChatId, 'user', encrypt(message), Date.now()]);

    try {
      const history = await new Promise((resolve) => {
          db.all("SELECT role, content FROM messages WHERE chat_id = ? ORDER BY timestamp ASC", [activeChatId], (err, rows) => {
              const decryptedRows = rows ? rows.map(r => ({ role: r.role, content: decrypt(r.content) })) : [];
              resolve(decryptedRows);
          });
      });

      let aiMessage = '';

      if (currentProvider === 'openrouter' || currentProvider === 'openai') {
          const url = currentProvider === 'openrouter' 
            ? 'https://openrouter.ai/api/v1/chat/completions' 
            : 'https://api.openai.com/v1/chat/completions';
          
          const headers = {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          };
          if (currentProvider === 'openrouter') {
              headers['HTTP-Referer'] = SITE_URL;
              headers['X-Title'] = SITE_NAME;
          }

          const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({
              model: currentModel,
              messages: [
                  { role: 'system', content: SYSTEM_PROMPT },
                  ...history.map(m => ({role: m.role, content: m.content}))
              ]
            }),
            signal: signal
          });

          if (!response.ok) {
              const errText = await response.text();
              let errMsg = errText;
              try {
                  const errObj = JSON.parse(errText);
                  if (errObj.error && errObj.error.message) {
                      errMsg = errObj.error.message;
                  }
              } catch (e) {}
              
              if (response.status === 402) {
                  throw new Error(`Créditos insuficientes ou modelo pago selecionado. (${errMsg})`);
              }
              throw new Error(`API Error ${response.status}: ${errMsg}`);
          }
          const data = await response.json();
          aiMessage = data.choices[0].message.content;
      } 
      else if (currentProvider === 'anthropic') {
          const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                model: currentModel,
                max_tokens: 1024,
                system: SYSTEM_PROMPT,
                messages: history.map(m => ({role: m.role, content: m.content}))
            }),
            signal: signal
          });
          if (!response.ok) throw new Error(await response.text());
          const data = await response.json();
          aiMessage = data.content[0].text;
      }
      else if (currentProvider === 'gemini') {
          const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${currentModel}:generateContent?key=${apiKey}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
                  contents: history.map(m => ({
                      role: m.role === 'user' ? 'user' : 'model',
                      parts: [{ text: m.content }]
                  }))
              }),
              signal: signal
          });
          if (!response.ok) throw new Error(await response.text());
          const data = await response.json();
          aiMessage = data.candidates[0].content.parts[0].text;
      }
      else if (currentProvider === 'local') {
          // Dynamic Import for ESM module
          if (!nodeLlamaCpp) {
              try {
                  nodeLlamaCpp = await import("node-llama-cpp");
              } catch (e) {
                  throw new Error("Falha ao carregar engine local (node-llama-cpp): " + e.message);
              }
          }
          
          const modelConfig = LOCAL_MODELS[currentModel];
          if (!modelConfig) throw new Error("Modelo local não encontrado.");
          
          const modelPath = path.join(MODELS_DIR, modelConfig.filename);
          if (!fs.existsSync(modelPath)) throw new Error("Arquivo do modelo não encontrado. Baixe-o nas configurações.");

          // Load model on demand or if chat changed
          if (!global.llamaSession || global.currentLoadedModel !== currentModel || global.currentChatId !== activeChatId) {
              const { getLlama, LlamaChatSession } = nodeLlamaCpp;
              
              // Dispose previous resources if exists
              if (global.llamaContext) await global.llamaContext.dispose();
              if (global.llamaModel && global.currentLoadedModel !== currentModel) await global.llamaModel.dispose();

              // Initialize Llama (v3)
              const llama = await getLlama();
              global.llamaInstance = llama;
              
              // Load model only if changed or not loaded
              if (!global.llamaModel || global.currentLoadedModel !== currentModel) {
                  global.llamaModel = await llama.loadModel({
                      modelPath: modelPath
                  });
              }
              
              // Create new context for the session
              global.llamaContext = await global.llamaModel.createContext();
              
              // Prepare history for Llama
              const initialHistory = history.map(msg => ({
                  type: msg.role === 'user' ? 'user' : 'model',
                  text: msg.content
              }));

              global.llamaSession = new LlamaChatSession({
                  contextSequence: global.llamaContext.getSequence(),
                  systemPrompt: SYSTEM_PROMPT,
                  initialChatHistory: initialHistory
              });
              global.currentLoadedModel = currentModel;
              global.currentChatId = activeChatId;
          }

          // Setup AbortController for this request
          const controller = new AbortController();
          global.currentAbortController = controller;

          try {
              if (!global.llamaSession) throw new Error("Sessão encerrada ou inválida.");
              aiMessage = await global.llamaSession.prompt(message, {
                  signal: controller.signal
              });
          } finally {
              global.currentAbortController = null;
          }
      }

      db.run("INSERT INTO messages (chat_id, role, content, timestamp) VALUES (?, ?, ?, ?)", 
        [activeChatId, 'assistant', encrypt(aiMessage), Date.now()]);

      event.reply('chat:reply', aiMessage);

    } catch (error) {
      if (error.name === 'AbortError' || error.message.includes('aborted')) {
          console.log('Geração abortada pelo usuário.');
          return;
      }
      console.error('Erro na API:', error);
      event.reply('chat:reply', `Erro ao conectar com a IA (${currentProvider}): ${error.message}`);
    }
  })

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Export for testing
module.exports = {
  encrypt,
  decrypt,
  db,
  app
};