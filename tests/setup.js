/**
 * Test setup — runs before each test file.
 * Sets required environment variables for test execution.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_testing_only';
process.env.JWT_EXPIRES_IN = '1h';
process.env.PORT = '0'; // Use random port if needed
