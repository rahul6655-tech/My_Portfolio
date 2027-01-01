const argon2 = require('argon2');
const bcrypt = require('bcryptjs');

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
};

async function hashPassword(plainPassword) {
  return argon2.hash(String(plainPassword), ARGON2_OPTIONS);
}

async function verifyPassword(storedHash, plainPassword) {
  if (!storedHash || typeof plainPassword !== 'string') {
    return { valid: false, needsRehash: false };
  }

  // Modern Argon2id hash
  if (storedHash.startsWith('$argon2id$')) {
    const valid = await argon2.verify(storedHash, plainPassword);
    const needsRehash = valid ? argon2.needsRehash(storedHash, ARGON2_OPTIONS) : false;
    return { valid, needsRehash };
  }

  // Legacy bcrypt compatibility — automatically flags migration to Argon2id on success
  if (storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$')) {
    const valid = await bcrypt.compare(plainPassword, storedHash);
    return { valid, needsRehash: valid };
  }

  return { valid: false, needsRehash: false };
}

module.exports = {
  ARGON2_OPTIONS,
  hashPassword,
  verifyPassword,
};
