jest.mock('expo-crypto', () => ({ hmacAsync: jest.fn().mockResolvedValue('00'), CryptoDigestAlgorithm: { SHA1: 'SHA1', SHA256: 'SHA256' } }));
