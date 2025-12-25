// Database fixture for testing

const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

class DatabaseFixture {
  constructor(testDbPath = 'test-chatbot.db') {
    if (testDbPath === ':memory:') {
      this.dbPath = ':memory:';
    } else {
      this.dbPath = path.join(__dirname, '..', '..', 'test-data', testDbPath);
    }
    this.db = null;
  }

  async connect() {
    // Create directory if it doesn't exist and not using memory db
    if (this.dbPath !== ':memory:') {
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }

    console.log('Connecting to DB at:', this.dbPath);
    console.log('sqlite3.Database is mock?', jest.isMockFunction(sqlite3.Database));

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        console.log('DB Callback called with err:', err);
        if (err) reject(err);
        else resolve();
      });
    });
  }

  async close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }

  async setupTables() {
    return new Promise((resolve, reject) => {
      const queries = [
        `CREATE TABLE IF NOT EXISTS chats (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT,
          timestamp INTEGER
        )`,
        `CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          chat_id INTEGER,
          role TEXT,
          content TEXT,
          timestamp INTEGER,
          FOREIGN KEY (chat_id) REFERENCES chats(id)
        )`,
        `CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT
        )`
      ];

      let completed = 0;
      queries.forEach(query => {
        this.db.run(query, (err) => {
          if (err) reject(err);
          completed++;
          if (completed === queries.length) resolve();
        });
      });
    });
  }

  async dropTables() {
    return new Promise((resolve, reject) => {
      this.db.run('DROP TABLE IF EXISTS messages', () => {
        this.db.run('DROP TABLE IF EXISTS chats', () => {
          this.db.run('DROP TABLE IF EXISTS settings', (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });
    });
  }

  async insertChat(title = 'Test Chat') {
    return new Promise((resolve, reject) => {
      const timestamp = Date.now();
      this.db.run(
        'INSERT INTO chats (title, timestamp) VALUES (?, ?)',
        [title, timestamp],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, title, timestamp });
        }
      );
    });
  }

  async insertMessage(chatId, role, content) {
    return new Promise((resolve, reject) => {
      const timestamp = Date.now();
      this.db.run(
        'INSERT INTO messages (chat_id, role, content, timestamp) VALUES (?, ?, ?, ?)',
        [chatId, role, content, timestamp],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, chat_id: chatId, role, content, timestamp });
        }
      );
    });
  }

  async insertSetting(key, value) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
        [key, value],
        function(err) {
          if (err) reject(err);
          else resolve({ key, value });
        }
      );
    });
  }

  async getChatById(id) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM chats WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  async getAllChats() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM chats ORDER BY timestamp DESC', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async getMessagesByChatId(chatId) {
    return new Promise((resolve, reject) => {
      this.db.all(
        'SELECT * FROM messages WHERE chat_id = ? ORDER BY timestamp ASC',
        [chatId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  }

  async cleanup() {
    return new Promise((resolve, reject) => {
      if (fs.existsSync(this.dbPath)) {
        fs.unlink(this.dbPath, (err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = DatabaseFixture;
