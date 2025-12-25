// Database Operations Unit Tests

jest.unmock('sqlite3'); // Force use of real sqlite3
const DatabaseFixture = require('../fixtures/dbFixture');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

describe('Database Operations Tests', () => {
  let dbFixture;

  beforeAll(async () => {
    dbFixture = new DatabaseFixture(':memory:');
    await dbFixture.connect();
    await dbFixture.setupTables();
  });

  afterAll(async () => {
    await dbFixture.close();
    await dbFixture.cleanup();
  });

  beforeEach(async () => {
    // Clean tables before each test
    await new Promise((resolve, reject) => {
      dbFixture.db.run('DELETE FROM messages', () => {
        dbFixture.db.run('DELETE FROM chats', () => {
          dbFixture.db.run('DELETE FROM settings', resolve);
        });
      });
    });
  });

  describe('Chat Table Operations', () => {
    test('should create a new chat', async () => {
      const chat = await dbFixture.insertChat('Test Chat 1');

      expect(chat).toBeDefined();
      expect(chat.id).toBeDefined();
      expect(chat.title).toBe('Test Chat 1');
      expect(chat.timestamp).toBeDefined();
    });

    test('should retrieve a chat by ID', async () => {
      const createdChat = await dbFixture.insertChat('Retrieve Test');
      const retrievedChat = await dbFixture.getChatById(createdChat.id);

      expect(retrievedChat).toBeDefined();
      expect(retrievedChat.id).toBe(createdChat.id);
      expect(retrievedChat.title).toBe('Retrieve Test');
    });

    test('should retrieve all chats', async () => {
      await dbFixture.insertChat('Chat 1');
      await dbFixture.insertChat('Chat 2');
      await dbFixture.insertChat('Chat 3');

      const chats = await dbFixture.getAllChats();

      expect(chats).toHaveLength(3);
      expect(chats[0].title).toBeDefined();
    });

    test('should order chats by timestamp descending', async () => {
      const chat1 = await dbFixture.insertChat('First Chat');
      await new Promise(resolve => setTimeout(resolve, 10));
      const chat2 = await dbFixture.insertChat('Second Chat');

      const chats = await dbFixture.getAllChats();

      expect(chats[0].id).toBe(chat2.id);
      expect(chats[1].id).toBe(chat1.id);
    });

    test('should handle encrypted chat titles', async () => {
      const encryptedTitle = 'U2FsdGVkX1+encrypted_title_data';

      const chat = await dbFixture.insertChat(encryptedTitle);

      expect(chat.title).toBe(encryptedTitle);
    });
  });

  describe('Messages Table Operations', () => {
    test('should create a user message', async () => {
      const chat = await dbFixture.insertChat('Message Test Chat');
      const message = await dbFixture.insertMessage(
        chat.id,
        'user',
        'Hello, AI!'
      );

      expect(message).toBeDefined();
      expect(message.id).toBeDefined();
      expect(message.chat_id).toBe(chat.id);
      expect(message.role).toBe('user');
      expect(message.content).toBe('Hello, AI!');
    });

    test('should create an assistant message', async () => {
      const chat = await dbFixture.insertChat('Assistant Test Chat');
      const message = await dbFixture.insertMessage(
        chat.id,
        'assistant',
        'Hi there!'
      );

      expect(message.role).toBe('assistant');
      expect(message.content).toBe('Hi there!');
    });

    test('should retrieve all messages for a chat', async () => {
      const chat = await dbFixture.insertChat('Chat with Messages');

      await dbFixture.insertMessage(chat.id, 'user', 'Message 1');
      await dbFixture.insertMessage(chat.id, 'assistant', 'Response 1');
      await dbFixture.insertMessage(chat.id, 'user', 'Message 2');

      const messages = await dbFixture.getMessagesByChatId(chat.id);

      expect(messages).toHaveLength(3);
      expect(messages[0].role).toBe('user');
      expect(messages[1].role).toBe('assistant');
      expect(messages[2].role).toBe('user');
    });

    test('should order messages by timestamp ascending', async () => {
      const chat = await dbFixture.insertChat('Ordered Messages Chat');

      await dbFixture.insertMessage(chat.id, 'user', 'First');
      await new Promise(resolve => setTimeout(resolve, 10));
      await dbFixture.insertMessage(chat.id, 'user', 'Second');
      await new Promise(resolve => setTimeout(resolve, 10));
      await dbFixture.insertMessage(chat.id, 'user', 'Third');

      const messages = await dbFixture.getMessagesByChatId(chat.id);

      expect(messages[0].content).toBe('First');
      expect(messages[1].content).toBe('Second');
      expect(messages[2].content).toBe('Third');
    });

    test('should handle encrypted message content', async () => {
      const chat = await dbFixture.insertChat('Encrypted Message Chat');
      const encryptedContent = 'U2FsdGVkX1+encrypted_content_data';

      const message = await dbFixture.insertMessage(
        chat.id,
        'user',
        encryptedContent
      );

      expect(message.content).toBe(encryptedContent);
    });

    test('should handle long message content', async () => {
      const chat = await dbFixture.insertChat('Long Message Chat');
      const longContent = 'A'.repeat(10000);

      const message = await dbFixture.insertMessage(
        chat.id,
        'assistant',
        longContent
      );

      expect(message.content).toBe(longContent);
    });
  });

  describe('Settings Table Operations', () => {
    test('should insert a new setting', async () => {
      const setting = await dbFixture.insertSetting('api_key', 'test-key-123');

      expect(setting).toBeDefined();
      expect(setting.key).toBe('api_key');
      expect(setting.value).toBe('test-key-123');
    });

    test('should update an existing setting', async () => {
      await dbFixture.insertSetting('provider', 'openrouter');
      await dbFixture.insertSetting('provider', 'openai');

      const retrieved = await new Promise((resolve, reject) => {
        dbFixture.db.get(
          'SELECT * FROM settings WHERE key = ?',
          ['provider'],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      expect(retrieved.value).toBe('openai');
    });

    test('should handle encrypted settings values', async () => {
      const encryptedValue = 'U2FsdGVkX1+encrypted_value';

      await dbFixture.insertSetting('api_key', encryptedValue);

      const retrieved = await new Promise((resolve, reject) => {
        dbFixture.db.get(
          'SELECT * FROM settings WHERE key = ?',
          ['api_key'],
          (err, row) => {
            if (err) reject(err);
            else resolve(row);
          }
        );
      });

      expect(retrieved.value).toBe(encryptedValue);
    });
  });

  describe('Foreign Key Constraints', () => {
    test('should maintain chat-message relationship', async () => {
      const chat = await dbFixture.insertChat('Related Chat');
      const message = await dbFixture.insertMessage(
        chat.id,
        'user',
        'Related message'
      );

      const retrievedChat = await dbFixture.getChatById(chat.id);
      const messages = await dbFixture.getMessagesByChatId(chat.id);

      expect(retrievedChat.id).toBe(message.chat_id);
      expect(messages[0].chat_id).toBe(chat.id);
    });

    test('should retrieve empty messages array for chat with no messages', async () => {
      const chat = await dbFixture.insertChat('Empty Chat');
      const messages = await dbFixture.getMessagesByChatId(chat.id);

      expect(messages).toEqual([]);
    });
  });

  describe('Database Schema Tests', () => {
    test('should have all required tables', async () => {
      const tables = await new Promise((resolve, reject) => {
        dbFixture.db.all(
          "SELECT name FROM sqlite_master WHERE type='table'",
          [],
          (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.name));
          }
        );
      });

      expect(tables).toContain('chats');
      expect(tables).toContain('messages');
      expect(tables).toContain('settings');
    });

    test('chats table should have correct columns', async () => {
      const columns = await new Promise((resolve, reject) => {
        dbFixture.db.all('PRAGMA table_info(chats)', [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(r => r.name));
        });
      });

      expect(columns).toContain('id');
      expect(columns).toContain('title');
      expect(columns).toContain('timestamp');
    });

    test('messages table should have correct columns', async () => {
      const columns = await new Promise((resolve, reject) => {
        dbFixture.db.all('PRAGMA table_info(messages)', [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(r => r.name));
        });
      });

      expect(columns).toContain('id');
      expect(columns).toContain('chat_id');
      expect(columns).toContain('role');
      expect(columns).toContain('content');
      expect(columns).toContain('timestamp');
    });

    test('settings table should have correct columns', async () => {
      const columns = await new Promise((resolve, reject) => {
        dbFixture.db.all('PRAGMA table_info(settings)', [], (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(r => r.name));
        });
      });

      expect(columns).toContain('key');
      expect(columns).toContain('value');
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty chat title', async () => {
      const chat = await dbFixture.insertChat('');

      expect(chat.title).toBe('');
    });

    test('should handle special characters in messages', async () => {
      const chat = await dbFixture.insertChat('Special Chat');
      const specialContent = 'Special: !@#$%^&*()_+-=[]{}|;:,.<>?';

      const message = await dbFixture.insertMessage(
        chat.id,
        'user',
        specialContent
      );

      expect(message.content).toBe(specialContent);
    });

    test('should handle unicode in messages', async () => {
      const chat = await dbFixture.insertChat('Unicode Chat');
      const unicodeContent = 'Unicode: 你好 🌍 🚀';

      const message = await dbFixture.insertMessage(
        chat.id,
        'user',
        unicodeContent
      );

      expect(message.content).toBe(unicodeContent);
    });
  });
});
