// Encryption/Decryption Unit Tests

const { encrypt, decrypt } = require('../../src/main/main');

describe('Encryption/Decryption Tests', () => {

  describe('AES-256-CBC Encryption', () => {
    test('should encrypt text correctly', () => {
      const plaintext = 'Hello, World!';
      const encrypted = encrypt(plaintext);
      
      expect(encrypted).toBeDefined();
      expect(encrypted).not.toBe(plaintext);
      expect(encrypted).toContain(':'); // IV:Content format
      expect(typeof encrypted).toBe('string');
    });

    test('should decrypt encrypted text correctly', () => {
      const plaintext = 'Secret message';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(plaintext);
    });

    test('should produce different ciphertext for same plaintext (due to random IV)', () => {
      const plaintext = 'Same message';
      const encrypted1 = encrypt(plaintext);
      const encrypted2 = encrypt(plaintext);

      expect(encrypted1).not.toBe(encrypted2);
    });
    
    test('should return original text if decryption fails or format is wrong', () => {
        const plain = "Not Encrypted";
        const res = decrypt(plain);
        expect(res).toBe(plain);
    });
  });

  describe('Application-specific Encryption', () => {
    test('should encrypt API keys', () => {
      const apiKey = 'sk-test-api-key-12345';
      const encrypted = encrypt(apiKey);
      expect(encrypted).not.toBe(apiKey);
      expect(decrypt(encrypted)).toBe(apiKey);
    });

    test('should encrypt chat messages', () => {
      const message = 'This is a private chat message';
      const encrypted = encrypt(message);
      expect(encrypted).not.toBe(message);
      expect(decrypt(encrypted)).toBe(message);
    });

    test('should encrypt chat titles', () => {
      const title = 'My Private Chat';
      const encrypted = encrypt(title);
      expect(encrypted).not.toBe(title);
      expect(decrypt(encrypted)).toBe(title);
    });
  });

  describe('Edge Cases', () => {
    test('should handle special characters in encryption', () => {
      const specialText = 'Special chars: !@#$%^&*()_+-=[]{}|;:,.<>?';
      const encrypted = encrypt(specialText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(specialText);
    });

    test('should handle unicode characters in encryption', () => {
      const unicodeText = 'Unicode: 你好 🌍 🚀';
      const encrypted = encrypt(unicodeText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(unicodeText);
    });

    test('should handle long text in encryption', () => {
      const longText = 'A'.repeat(10000);
      const encrypted = encrypt(longText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(longText);
    });
    
    test('should handle empty string', () => {
        const empty = '';
        const res = encrypt(empty);
        // Based on main.js implementation: if (!text) return text;
        expect(res).toBe('');
    });
  });
});
