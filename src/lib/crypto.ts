/**
 * Utility for client-side encryption and decryption using the Web Crypto API (AES-GCM).
 * This ensures that sensitive documents, contracts, and notes are encrypted on the client
 * before being sent to the cloud, preserving absolute user privacy.
 */

// Helper to convert a string to an ArrayBuffer
function stringToBuffer(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

// Helper to convert an ArrayBuffer to a string
function bufferToString(buf: ArrayBuffer): string {
  return new TextDecoder().decode(buf);
}

// Convert ArrayBuffer to Hex string
function bufToHex(buffer: ArrayBuffer): string {
  return Array.prototype.map.call(new Uint8Array(buffer), x => ('00' + x.toString(16)).slice(-2)).join('');
}

// Convert Hex string to ArrayBuffer
function hexToBuf(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

/**
 * Encrypts a plaintext string using a password.
 * Returns a hexadecimal string containing the salt, iv, and ciphertext.
 */
export async function encryptData(plaintext: string, passcode: string): Promise<string> {
  try {
    if (!plaintext) return "";
    
    // Generate a random salt (16 bytes) and initialization vector (12 bytes)
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));

    // Import the password as a CryptoKey
    const passwordKey = await window.crypto.subtle.importKey(
      "raw",
      stringToBuffer(passcode),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    // Derive an AES-GCM 256-bit key from the password and salt using PBKDF2
    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      passwordKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt"]
    );

    // Encrypt the plaintext
    const ciphertext = await window.crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv
      },
      aesKey,
      stringToBuffer(plaintext)
    );

    // Combine salt, iv, and ciphertext into a single hex string:
    // [salt hex (32 chars)] + [iv hex (24 chars)] + [ciphertext hex]
    const saltHex = bufToHex(salt);
    const ivHex = bufToHex(iv);
    const ciphertextHex = bufToHex(ciphertext);

    return `${saltHex}:${ivHex}:${ciphertextHex}`;
  } catch (err) {
    console.error("Encryption error:", err);
    throw new Error("Gagal mengenkripsi data. Pastikan browser Anda mendukung Web Crypto.");
  }
}

/**
 * Decrypts a hex package string using a password.
 * Returns the decrypted plaintext.
 */
export async function decryptData(encryptedHex: string, passcode: string): Promise<string> {
  try {
    if (!encryptedHex) return "";
    
    const parts = encryptedHex.split(":");
    if (parts.length !== 3) {
      throw new Error("Format data terenkripsi tidak valid.");
    }

    const salt = hexToBuf(parts[0]);
    const iv = hexToBuf(parts[1]);
    const ciphertext = hexToBuf(parts[2]);

    // Import the password as a CryptoKey
    const passwordKey = await window.crypto.subtle.importKey(
      "raw",
      stringToBuffer(passcode),
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    // Derive the same AES-GCM key
    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: salt,
        iterations: 100000,
        hash: "SHA-256"
      },
      passwordKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    // Decrypt the ciphertext
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv
      },
      aesKey,
      ciphertext
    );

    return bufferToString(decryptedBuffer);
  } catch (err) {
    console.error("Decryption error:", err);
    throw new Error("Kata sandi salah atau berkas rusak.");
  }
}
