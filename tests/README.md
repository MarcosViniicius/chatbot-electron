# Testes do Projeto Electrum

Este diretório contém todos os testes para o projeto Electrum - um aplicativo Electron de chatbot com múltiplos provedores de IA.

## Estrutura dos Testes

```
tests/
├── unit/                    # Testes unitários
│   ├── encryption.test.js   # Testes de criptografia/descriptografia
│   ├── database.test.js     # Testes de operações do banco de dados
│   └── ipc.test.js          # Testes de comunicação IPC
├── integration/             # Testes de integração
│   ├── aiAPI.test.js        # Testes das APIs de IA (4 provedores)
│   └── markdown.test.js     # Testes de renderização markdown
├── helpers/                 # Utilitários para testes
│   ├── mockData.js          # Dados mockados
│   ├── mockAPI.js           # Mock das APIs
│   └── cryptoHelper.js      # Helper de criptografia
├── fixtures/                # Fixtures de teste
│   └── dbFixture.js         # Fixture do banco de dados
└── setup.js                 # Configuração do ambiente de testes
```

## Pré-requisitos

### Usando npm:
```bash
npm install
```

### Usando bun:
```bash
bun install
```

Isso instalará todas as dependências necessárias.

## Comandos de Teste

### Com npm/Jest:
```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Executar testes com coverage
npm run test:coverage

# Executar apenas testes unitários
npm run test:unit

# Executar apenas testes de integração
npm run test:integration
```

### Com bun:
```bash
# Executar todos os testes
bun test

# Executar testes em modo watch
bun test --watch

# Executar apenas testes unitários
bun test tests/unit

# Executar apenas testes de integração
bun test tests/integration
```

## Suíte de Testes

### 1. Testes de API de IA (`aiAPI.test.js`)
Testa a integração com os 4 provedores de IA:
- **OpenRouter** - Testa envio de mensagens, tratamento de erros e headers
- **OpenAI** - Testa GPT-3.5, GPT-4, autenticação e diferentes modelos
- **Anthropic Claude** - Testa Claude 3, headers específicos e erros
- **Google Gemini** - Testa API Gemini, configurações e streaming
- **Multi-provider** - Testa requisições concorrentes a múltiplos provedores

### 2. Testes de Criptografia (`encryption.test.js`)
Testa a segurança de dados:
- Criptografia AES-256-CBC
- Criptografia de chaves de API
- Criptografia de mensagens e títulos de chat
- Roundtrip de criptografia/descriptografia
- Geração de chaves e IVs
- Casos extremos (caracteres especiais, unicode, textos longos)

### 3. Testes de Banco de Dados (`database.test.js`)
Testa operações do SQLite:
- Tabela de chats (criar, recuperar, listar)
- Tabela de mensagens (usuário/assistente, ordenação)
- Tabela de settings (inserir, atualizar)
- Constraints de foreign key
- Schema do banco de dados
- Dados criptografados no banco

### 4. Testes de IPC (`ipc.test.js`)
Testa comunicação entre processos:
- Handlers do processo principal
- Comunicação do renderer
- Canais permitidos e segurança
- Tratamento de erros
- Gerenciamento de chats via IPC
- Gerenciamento de settings
- Controle de transparência da janela

### 5. Testes de Markdown (`markdown.test.js`)
Testa renderização de respostas da IA:
- Markdown básico (headers, negrito, links)
- Blocos de código
- Syntax highlighting (JavaScript, Python)
- Formatação de respostas da IA
- Tabelas markdown
- Casos extremos

## Mocks e Fixtures

### MockAPI
Classe que mocka as chamadas HTTP para as APIs de IA:
```javascript
const MockAPI = require('./helpers/mockAPI');
const mockAPI = new MockAPI();
mockAPI.mockAxios();
```

### DatabaseFixture
Classe que cria e gerencia um banco de dados de teste:
```javascript
const DatabaseFixture = require('./fixtures/dbFixture');
const dbFixture = new DatabaseFixture('test.db');
await dbFixture.connect();
await dbFixture.setupTables();
```

### CryptoTestHelper
Classe auxiliar para testes de criptografia:
```javascript
const CryptoTestHelper = require('./helpers/cryptoHelper');
const cryptoHelper = new CryptoTestHelper();
const { encrypted, iv } = cryptoHelper.mockEncrypt('text', 'key');
```

## Dados de Teste

O diretório `test-data/` é criado automaticamente durante os testes e contém:
- Banco de dados SQLite temporário
- Arquivos de configuração de teste
- Logs de teste

Este diretório é limpo automaticamente após a execução dos testes.

## Cobertura de Código

Para ver a cobertura de código:
```bash
npm run test:coverage
```

O relatório será gerado no diretório `coverage/`.

## Notas Importantes

- Os testes não modificam o código principal da aplicação
- Os testes usam um banco de dados separado para não afetar os dados reais
- As APIs de IA são mockadas para não consumir cotas reais
- Todos os mocks são limpos após cada teste
