import fernet from 'fernet';

/**
 * Decrypts a URL-safe Fernet token to get the original user ID.
 * @param token The URL-encoded encrypted token from the quiz link.
 * @returns The original user ID string, or null if decryption fails.
 */
export function decryptInviteToken(token: string): string | null {
  try {
    const secretKey = process.env.SECRET_KEY;
    if (!secretKey) {
      throw new Error("SECRET_KEY is not defined in your .env.local file");
    }

    // The key must be a 32-byte, base64-encoded string.
    const secret = new fernet.Secret(secretKey);

    // URL-decode the token string first, as the Python script URL-encodes it.
    const decodedToken = decodeURIComponent(token);

    const fernetToken = new fernet.Token({
      secret: secret,
      token: decodedToken,
      ttl: 0, // Time-to-live set to 0 to disable expiration checks on our side
    });

    // This performs the actual decryption
    const decryptedId = fernetToken.decode();
    return decryptedId;

  } catch (error) {
    console.error("❌ Failed to decrypt token:", error);
    return null; // Return null on any error (e.g., invalid key, bad token)
  }
}