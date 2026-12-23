import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

/** Encrypts stream keys for the database. The result holds the IV, the tag and the ciphertext. */
export class StreamKeyCipher {
  private readonly secret: Buffer;

  constructor(hexSecret: string) {
    this.secret = Buffer.from(hexSecret, 'hex');
  }

  decrypt(encrypted: string) {
    const bytes = Buffer.from(encrypted, 'base64');
    const decipher = createDecipheriv(ALGORITHM, this.secret, bytes.subarray(0, IV_LENGTH), {
      authTagLength: TAG_LENGTH
    });
    decipher.setAuthTag(bytes.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH));
    return decipher.update(bytes.subarray(IV_LENGTH + TAG_LENGTH), undefined, 'utf8') + decipher.final('utf8');
  }

  encrypt(streamKey: string) {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.secret, iv, { authTagLength: TAG_LENGTH });
    const ciphertext = Buffer.concat([cipher.update(streamKey, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64');
  }
}
