module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '*.js',
    '!node_modules/**',
    '!tests/**',
    '!coverage/**'
  ],
  transform: {
    '^.+\\.js$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(marked|node-llama-cpp)/)'
  ],
  coverageDirectory: 'coverage',
  verbose: true,
  testTimeout: 30000,
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testPathIgnorePatterns: ['/node_modules/'],
  moduleNameMapper: {
    '^@helpers/(.*)$': '<rootDir>/tests/helpers/$1',
    '^@fixtures/(.*)$': '<rootDir>/tests/fixtures/$1',
    '^electron$': '<rootDir>/tests/__mocks__/electron.js',
    '^electron/main$': '<rootDir>/tests/__mocks__/electron.js'
  }
};
