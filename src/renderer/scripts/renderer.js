const chatContainer = document.getElementById('chat-container');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const modelSelect = document.getElementById('model-select');
const providerSelect = document.getElementById('provider-select');
const historyList = document.getElementById('history-list');
const newChatBtn = document.getElementById('new-chat-btn');
const menuBtn = document.getElementById('menu-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeSettingsBtn = document.querySelector('.close-modal-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');

// Welcome Screen Elements
const welcomeScreen = document.getElementById('welcome-screen');
const greetingText = document.getElementById('greeting-text');
const header = document.getElementById('header');
const headerControls = document.getElementById('header-controls');
const inputArea = document.getElementById('input-area');

function updateGreeting() {
    const hour = new Date().getHours();
    let greeting = 'Olá';
    if (hour >= 5 && hour < 12) greeting = 'Bom dia';
    else if (hour >= 12 && hour < 18) greeting = 'Boa tarde';
    else greeting = 'Boa noite';
    greetingText.textContent = greeting;
}

function showWelcomeScreen() {
    updateGreeting();
    welcomeScreen.style.display = 'flex';
    header.style.display = 'flex';
    headerControls.style.display = 'none';
    chatContainer.style.display = 'none';
    inputArea.style.display = 'none';
    currentChatId = null;
    
    // Remove active class from history items
    document.querySelectorAll('.history-item').forEach(item => item.classList.remove('active'));
}

function showChatInterface() {
    welcomeScreen.style.display = 'none';
    header.style.display = 'flex';
    headerControls.style.display = 'flex';
    chatContainer.style.display = 'flex';
    inputArea.style.display = 'flex';
}

// Window Controls
document.getElementById('min-btn').addEventListener('click', () => window.windowControls.minimize());
document.getElementById('max-btn').addEventListener('click', () => window.windowControls.maximize());
document.getElementById('close-btn').addEventListener('click', () => window.windowControls.close());

// Transparency Logic
const transparencySlider = document.getElementById('transparency-slider');
const transparencyValue = document.getElementById('transparency-value');

function setTransparency(transparency) {
    // transparency is 0 to 1 (0% to 100%)
    // Opacity = 1 - transparency
    // If transparency is 1 (100%), opacity is 0.
    // If transparency is 0 (0%), opacity is 1.
    const opacity = 1 - parseFloat(transparency);
    
    // Ensure opacity doesn't go below a usable minimum if needed, but user asked for 100% transparent.
    // However, fully transparent window might be hard to find/click if not careful, but let's follow instructions.
    
    document.documentElement.style.setProperty('--bg-opacity', opacity);
    transparencyValue.textContent = `${Math.round(transparency * 100)}%`;
    transparencySlider.value = transparency;
}

transparencySlider.addEventListener('input', (e) => {
    setTransparency(e.target.value);
});

let currentChatId = null;

// Settings Modal Logic
settingsBtn.onclick = async () => {
    settingsModal.style.display = "block";
    // Load current keys
    const keys = await window.chat.getApiKeys();
    document.getElementById('key-openrouter').value = keys.openrouter || '';
    document.getElementById('key-openai').value = keys.openai || '';
    document.getElementById('key-anthropic').value = keys.anthropic || '';
    document.getElementById('key-gemini').value = keys.gemini || '';
    
    // Load transparency from DB
    const savedTransparency = await window.chat.getTransparency();
    setTransparency(savedTransparency);
}

closeSettingsBtn.onclick = () => {
    settingsModal.style.display = "none";
}

// Settings Tabs Logic
const sidebarItems = document.querySelectorAll('.sidebar-item');
const configSections = document.querySelectorAll('.config-section');

sidebarItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetId = item.getAttribute('data-target');
        if (!targetId) return;

        // Update Sidebar Active State
        sidebarItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        // Show Target Section
        configSections.forEach(section => {
            section.classList.remove('active');
            if (section.id === targetId) {
                section.classList.add('active');
            }
        });
    });
});

// Provider Tabs Logic
const tabBtns = document.querySelectorAll('.tab-btn');
const providerContents = document.querySelectorAll('.provider-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        const provider = btn.getAttribute('data-provider');
        
        // Update Tab Active State
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Show Provider Content
        providerContents.forEach(content => {
            content.style.display = 'none';
            if (content.id === `config-${provider}`) {
                content.style.display = 'block';
            }
        });
    });
});

// Accent Color Logic
const accentColorBtn = document.getElementById('accent-color-btn');
const accentColorMenu = document.getElementById('accent-color-menu');
const colorOptions = document.querySelectorAll('.color-option');
const currentAccentName = document.getElementById('current-accent-name');
const currentColorPreview = document.getElementById('current-color-preview');

function hexToRgb(hex) {
    // Expand shorthand form (e.g. "03F") to full form (e.g. "0033FF")
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, function(m, r, g, b) {
        return r + r + g + g + b + b;
    });

    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '37, 99, 235';
}

function setAccentColor(color, hoverColor, name) {
    document.documentElement.style.setProperty('--accent-color', color);
    document.documentElement.style.setProperty('--accent-hover', hoverColor);
    document.documentElement.style.setProperty('--accent-rgb', hexToRgb(color));
    
    currentAccentName.textContent = name;
    currentColorPreview.style.backgroundColor = color;
    
    // Update active state in menu
    colorOptions.forEach(opt => {
        if (opt.dataset.color === color) {
            opt.classList.add('active');
        } else {
            opt.classList.remove('active');
        }
    });
}

accentColorBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    accentColorMenu.classList.toggle('show');
});

window.addEventListener('click', (e) => {
    if (!accentColorBtn.contains(e.target) && !accentColorMenu.contains(e.target)) {
        accentColorMenu.classList.remove('show');
    }
});

colorOptions.forEach(option => {
    option.addEventListener('click', async () => {
        const color = option.dataset.color;
        const hover = option.dataset.hover;
        const name = option.dataset.name;
        
        setAccentColor(color, hover, name);
        await window.chat.saveAccentColor(color);
        
        accentColorMenu.classList.remove('show');
    });
});

saveSettingsBtn.onclick = async () => {
    const keys = {
        openrouter: document.getElementById('key-openrouter').value.trim(),
        openai: document.getElementById('key-openai').value.trim(),
        anthropic: document.getElementById('key-anthropic').value.trim(),
        gemini: document.getElementById('key-gemini').value.trim()
    };
    await window.chat.saveApiKeys(keys);
    
    // Save transparency to DB
    await window.chat.saveTransparency(transparencySlider.value);
    
    settingsModal.style.display = "none";
    showToast('Configurações salvas com sucesso!', 'success');
    // Reload models for current provider
    loadModels(providerSelect.value);
}

// Toast Notification Logic
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icon = type === 'success' ? '✔' : '✖';
    
    toast.innerHTML = `
        <span style="color: ${type === 'success' ? 'var(--success-color)' : 'var(--danger-color)'}; font-weight: bold; font-size: 1.2em;">${icon}</span>
        <span style="font-weight: 500;">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease-out forwards';
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3000);
}

// Delete Modal Logic
const deleteModal = document.getElementById('delete-modal');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
const closeDeleteBtn = document.querySelector('.close-delete');
let chatToDeleteId = null;

function showDeleteModal(chatId) {
    chatToDeleteId = chatId;
    deleteModal.style.display = "block";
}

function hideDeleteModal() {
    deleteModal.style.display = "none";
    chatToDeleteId = null;
}

closeDeleteBtn.onclick = hideDeleteModal;
cancelDeleteBtn.onclick = hideDeleteModal;

confirmDeleteBtn.onclick = async () => {
    if (chatToDeleteId) {
        await window.chat.deleteChat(chatToDeleteId);
        if (currentChatId === chatToDeleteId) {
            showWelcomeScreen();
        }
        loadChatList(); // Always reload list
        hideDeleteModal();
    }
};

// Update window.onclick to handle both modals
window.onclick = (event) => {
    if (event.target == settingsModal) {
        settingsModal.style.display = "none";
    }
    if (event.target == deleteModal) {
        hideDeleteModal();
    }
}

// Provider Change Logic
providerSelect.addEventListener('change', (e) => {
    loadModels(e.target.value);
});

async function loadModels(provider) {
    modelSelect.innerHTML = '<option disabled selected>Carregando...</option>';
    try {
        const models = await window.chat.getModels(provider);
        modelSelect.innerHTML = '';
        
        if (models.length === 0) {
            modelSelect.innerHTML = '<option disabled selected>Nenhum modelo encontrado (Verifique API Key)</option>';
            return;
        }

        models.forEach((model, index) => {
            const option = document.createElement('option');
            option.value = model.id;
            option.text = model.name;
            modelSelect.add(option);
            
            if (index === 0) {
                window.chat.selectModel(model.id, provider);
            }
        });
    } catch (error) {
        console.error("Erro ao carregar modelos:", error);
        modelSelect.innerHTML = '<option>Erro ao carregar modelos</option>';
    }
}

modelSelect.addEventListener('change', (e) => {
    window.chat.selectModel(e.target.value, providerSelect.value);
});

// Toggle Sidebar
menuBtn.addEventListener('click', () => {
    document.body.classList.toggle('sidebar-closed');
});

// Configurar marked para usar highlight.js
if (window.marked && window.hljs) {
    window.marked.setOptions({
        highlight: function(code, lang) {
            const language = window.hljs.getLanguage(lang) ? lang : 'plaintext';
            return window.hljs.highlight(code, { language }).value;
        },
        langPrefix: 'hljs language-'
    });
}

function addMessage(text, sender) {
    const wrapperDiv = document.createElement('div');
    wrapperDiv.classList.add('message-wrapper', sender);

    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender);
    
    // Renderiza Markdown apenas para o bot, ou para ambos se desejar
    if (sender === 'bot' && window.marked) {
        try {
            // Versão síncrona para marked 4.x
            messageDiv.innerHTML = window.marked.parse(text);
        } catch (e) {
            console.error("Erro ao renderizar markdown:", e);
            messageDiv.textContent = text;
        }
    } else {
        messageDiv.textContent = text; // Usuário envia texto puro por enquanto
    }
    wrapperDiv.appendChild(messageDiv);

    // Container de Ações
    const actionsDiv = document.createElement('div');
    actionsDiv.classList.add('message-actions');

    // Botão de Copiar
    const copyBtn = document.createElement('button');
    copyBtn.classList.add('copy-btn');
    copyBtn.innerHTML = `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1.2em" width="1.2em" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
    copyBtn.title = 'Copiar mensagem';
    copyBtn.onclick = (e) => {
        e.stopPropagation(); // Evita disparar outros eventos se houver
        navigator.clipboard.writeText(text).then(() => {
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = `<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" height="1.2em" width="1.2em" xmlns="http://www.w3.org/2000/svg"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            setTimeout(() => copyBtn.innerHTML = originalHTML, 2000);
        }).catch(err => console.error('Erro ao copiar:', err));
    };
    actionsDiv.appendChild(copyBtn);
    wrapperDiv.appendChild(actionsDiv);
    
    chatContainer.appendChild(wrapperDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

const SEND_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>`;
const STOP_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect></svg>`;
let isGenerating = false;

function showLoading() {
    isGenerating = true;
    sendBtn.innerHTML = STOP_ICON;
    
    const loadingDiv = document.createElement('div');
    loadingDiv.className = 'loading-indicator';
    loadingDiv.id = 'loading-indicator';
    
    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.className = 'loading-dot';
        loadingDiv.appendChild(dot);
    }
    
    chatContainer.appendChild(loadingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function hideLoading() {
    isGenerating = false;
    sendBtn.innerHTML = SEND_ICON;
    
    const loadingDiv = document.getElementById('loading-indicator');
    if (loadingDiv) {
        loadingDiv.remove();
    }
}

function sendMessage() {
    if (isGenerating) {
        window.chat.abort();
        hideLoading();
        return;
    }

    const text = messageInput.value.trim();
    if (text) {
        addMessage(text, 'user');
        showLoading();
        window.chat.send(text);
        messageInput.value = '';
    }
}

async function loadChatList() {
    const chats = await window.chat.listChats();
    historyList.innerHTML = '';
    chats.forEach(chat => {
        const div = document.createElement('div');
        div.classList.add('history-item');
        
        const titleSpan = document.createElement('span');
        titleSpan.textContent = chat.title;
        titleSpan.style.flex = '1';
        titleSpan.style.overflow = 'hidden';
        titleSpan.style.textOverflow = 'ellipsis';
        
        const actionsDiv = document.createElement('div');
        actionsDiv.classList.add('actions');
        actionsDiv.style.display = 'none';
        actionsDiv.style.gap = '5px';

        const renameBtn = document.createElement('button');
        renameBtn.textContent = '✎';
        renameBtn.title = 'Renomear';
        renameBtn.onclick = (e) => {
            e.stopPropagation();
            
            // Evita abrir múltiplos editores
            if (div.querySelector('.edit-container')) return;

            const editContainer = document.createElement('div');
            editContainer.className = 'edit-container';
            editContainer.style.display = 'flex';
            editContainer.style.alignItems = 'center';
            editContainer.style.gap = '5px';
            editContainer.style.flex = '1';
            editContainer.style.minWidth = '0';

            const input = document.createElement('input');
            input.type = 'text';
            input.value = chat.title;
            input.style.flex = '1';
            input.style.minWidth = '0';
            input.style.backgroundColor = 'var(--bg-primary)';
            input.style.color = 'var(--text-primary)';
            input.style.border = '1px solid var(--accent-color)';
            input.style.borderRadius = '4px';
            input.style.padding = '4px 8px';
            input.style.outline = 'none';
            
            const confirmBtn = document.createElement('button');
            confirmBtn.textContent = '✔';
            confirmBtn.style.color = 'var(--success-color)';
            confirmBtn.style.background = 'none';
            confirmBtn.style.border = 'none';
            confirmBtn.style.cursor = 'pointer';
            confirmBtn.style.fontSize = '1.1em';
            confirmBtn.title = 'Confirmar';

            const cancelBtn = document.createElement('button');
            cancelBtn.textContent = '✖';
            cancelBtn.style.color = 'var(--danger-color)';
            cancelBtn.style.background = 'none';
            cancelBtn.style.border = 'none';
            cancelBtn.style.cursor = 'pointer';
            cancelBtn.style.fontSize = '1.1em';
            cancelBtn.title = 'Cancelar';

            editContainer.appendChild(input);
            editContainer.appendChild(confirmBtn);
            editContainer.appendChild(cancelBtn);

            // Esconde elementos originais
            titleSpan.style.display = 'none';
            actionsDiv.style.display = 'none';
            
            div.insertBefore(editContainer, actionsDiv);
            input.focus();

            const cleanup = () => {
                editContainer.remove();
                titleSpan.style.display = 'block';
                // Restaura visibilidade dos botões se o mouse estiver em cima
                if (div.matches(':hover')) {
                    actionsDiv.style.display = 'flex';
                } else {
                    actionsDiv.style.display = 'none';
                }
            };

            const save = async () => {
                const newTitle = input.value.trim();
                if (newTitle && newTitle !== chat.title) {
                    await window.chat.renameChat(chat.id, newTitle);
                    loadChatList();
                } else {
                    cleanup();
                }
            };

            confirmBtn.onclick = (e) => {
                e.stopPropagation();
                save();
            };

            cancelBtn.onclick = (e) => {
                e.stopPropagation();
                cleanup();
            };

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    save();
                } else if (e.key === 'Escape') {
                    cleanup();
                }
            });
            
            input.addEventListener('click', (e) => e.stopPropagation());
            editContainer.addEventListener('click', (e) => e.stopPropagation());
        };

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '🗑';
        deleteBtn.title = 'Excluir';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            showDeleteModal(chat.id);
        };

        actionsDiv.appendChild(renameBtn);
        actionsDiv.appendChild(deleteBtn);

        div.appendChild(titleSpan);
        div.appendChild(actionsDiv);

        if (chat.id === currentChatId) {
            div.classList.add('active');
        }

        div.addEventListener('mouseenter', () => {
            actionsDiv.style.display = 'flex';
        });

        div.addEventListener('mouseleave', () => {
            actionsDiv.style.display = 'none';
        });

        div.addEventListener('click', async () => {
            await loadChat(chat.id);
        });
        historyList.appendChild(div);
    });
}


async function loadChat(chatId) {
    const chat = await window.chat.loadChat(chatId);
    if (chat) {
        currentChatId = chat.id;
        showChatInterface(); // Ensure UI is visible
        chatContainer.innerHTML = '';
        chat.messages.forEach(msg => {
            addMessage(msg.content, msg.role === 'user' ? 'user' : 'bot');
        });
        loadChatList(); // Atualiza destaque
    }
}

async function createNewChat() {
    const chat = await window.chat.createChat();
    currentChatId = chat.id;
    showChatInterface(); // Ensure UI is visible
    chatContainer.innerHTML = '<div class="message bot">Novo chat iniciado. Como posso ajudar?</div>';
    loadChatList();
}

sendBtn.addEventListener('click', sendMessage);
newChatBtn.addEventListener('click', createNewChat);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

window.chat.onReceive((message) => {
    hideLoading();
    addMessage(message, 'bot');
});

window.chat.onChatListUpdated(() => {
    loadChatList();
});

// Carregar modelos e histórico ao iniciar
window.addEventListener('DOMContentLoaded', async () => {
    try {
        // Load transparency from DB
        const savedTransparency = await window.chat.getTransparency();
        setTransparency(savedTransparency);

        // Load Accent Color
        const savedAccentColor = await window.chat.getAccentColor();
        if (savedAccentColor) {
            const option = Array.from(colorOptions).find(opt => opt.dataset.color === savedAccentColor);
            if (option) {
                setAccentColor(savedAccentColor, option.dataset.hover, option.dataset.name);
            } else {
                // Fallback
                setAccentColor(savedAccentColor, savedAccentColor, 'Personalizado');
            }
        }

        // Carregar lista de chats
        await loadChatList();

        // Setup Local Models
        setupLocalModels();

        // Sempre mostrar a tela de boas-vindas ao iniciar
        showWelcomeScreen();

        // Carregar configuração salva (Provider e Model)
        const config = await window.chat.getAppConfig();
        if (config.provider) {
            providerSelect.value = config.provider;
            await loadModels(config.provider);
            
            if (config.model) {
                // Verifica se o modelo salvo ainda existe na lista carregada
                const options = Array.from(modelSelect.options);
                const modelExists = options.some(opt => opt.value === config.model);
                if (modelExists) {
                    modelSelect.value = config.model;
                }
            }
        } else {
            // Default para OpenRouter
            providerSelect.value = 'openrouter';
            await loadModels('openrouter');
        }

    } catch (error) {
        console.error("Erro ao inicializar:", error);
    }
});
// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        updateGreeting,
        showWelcomeScreen,
        showChatInterface,
        setTransparency,
        loadModels,
        addMessage,
        sendMessage,
        loadChatList,
        loadChat,
        createNewChat,
        showDeleteModal,
        hideDeleteModal,
        showToast
    };
}
