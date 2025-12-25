// Encryption helper for testing encryption/decryption functionality

const crypto = require('crypto');

class CryptoTestHelper {
  constructor() {
    this.algorithm = 'aes-256-cbc';
    this.keyLength = 32;
    this.ivLength = 16;
  }

  // Generate a random key for testing
  generateKey() {
    return crypto.randomBytes(this.keyLength);
  }

  // Generate a random IV for testing
  generateIV() {
    return crypto.randomBytes(this.ivLength);
  }

  // Encrypt data using AES-256-CBC
  encrypt(text, key, iv) {
    const cipher = crypto.createCipheriv(this.algorithm, key, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  // Decrypt data using AES-256-CBC
  decrypt(encryptedText, key, iv) {
    const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  // Create a mock encryption function similar to the one used in the app
  mockEncrypt(text, secretKey) {
    const iv = crypto.randomBytes(this.ivLength);
    const key = crypto.createHash('sha256').update(secretKey).digest();
    const encrypted = this.encrypt(text, key, iv);
    return { encrypted, iv: iv.toString('hex') };
  }

  // Create a mock decryption function similar to the one used in the app
  mockDecrypt(encryptedText, iv, secretKey) {
    const key = crypto.createHash('sha256').update(secretKey).digest();
    return this.decrypt(encryptedText, key, Buffer.from(iv, 'hex'));
  }

  // Test data encryption roundtrip
  testEncryptionRoundtrip(text, secretKey) {
    const { encrypted, iv } = this.mockEncrypt(text, secretKey);
    const decrypted = this.mockDecrypt(encrypted, iv, secretKey);
    return {
      success: decrypted === text,
      original: text,
      encrypted,
      decrypted
    };
  }

  // Generate test encryption keys for different data types
  getTestKeys() {
    return {
      apiKey: 'test-api-key-secret',
      chat: 'test-chat-secret',
      settings: 'test-settings-secret'
    };
  }
}

module.exports = CryptoTestHelper;
