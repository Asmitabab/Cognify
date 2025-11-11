import fernet from 'fernet';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

// The ID you want to encrypt. It MUST match the 'inviteId' in your database.
const idToEncrypt = process.argv[2];

if (!idToEncrypt) {
  console.error("❌ Please provide an ID to encrypt.");
  console.log("Usage: node generate-link.mjs <id-to-encrypt>");
  console.log("Example: node generate-link.mjs local-test-candidate-001");
  process.exit(1);
}

const secretKey = process.env.SECRET_KEY;
if (!secretKey) {
  throw new Error("SECRET_KEY is not defined in your .env.local file. Make sure it's there!");
}

try {
  const secret = new fernet.Secret(secretKey);
  const token = new fernet.Token({ secret });

  // Encrypt the ID
  const encryptedToken = token.encode(idToEncrypt);

  // URL-encode the token, just like the Python script does
  const urlSafeToken = encodeURIComponent(encryptedToken);

  const localUrl = `http://localhost:3000/${urlSafeToken}`;

  console.log("✅ Successfully generated test link!");
  console.log("\n-------------------------------------\n");
  console.log("Original ID:", idToEncrypt);
  console.log("Encrypted Token:", encryptedToken);
  console.log("\n➡️  Copy and paste this URL into your browser:\n");
  console.log("\x1b[32m%s\x1b[0m", localUrl); // Green color for the URL
  console.log("\n-------------------------------------\n");

} catch (e) {
  console.error("❌ Error generating link:", e.message);
}