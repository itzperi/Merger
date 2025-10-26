import CryptoJS from 'crypto-js';

export interface EncryptedPhotoData {
  encryptedData: string;
  encryptionKeyHash: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export interface PhotoEncryptionResult {
  encryptedPhoto: EncryptedPhotoData;
  decryptionKey: string; // This should be stored securely by the user
}

/**
 * Generates a random encryption key
 */
export function generateEncryptionKey(): string {
  return CryptoJS.lib.WordArray.random(256/8).toString();
}

/**
 * Creates a hash of the encryption key for verification
 */
export function hashEncryptionKey(key: string): string {
  return CryptoJS.SHA256(key).toString();
}

/**
 * Encrypts a photo file using AES encryption
 */
export async function encryptPhoto(
  file: File,
  encryptionKey?: string
): Promise<PhotoEncryptionResult> {
  const key = encryptionKey || generateEncryptionKey();
  const keyHash = hashEncryptionKey(key);

  // Convert file to base64
  const base64Data = await fileToBase64(file);
  
  // Encrypt the data
  const encryptedData = CryptoJS.AES.encrypt(base64Data, key).toString();

  return {
    encryptedPhoto: {
      encryptedData,
      encryptionKeyHash: keyHash,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    },
    decryptionKey: key,
  };
}

/**
 * Decrypts a photo using the provided key
 */
export function decryptPhoto(
  encryptedData: string,
  decryptionKey: string
): string {
  try {
    const decrypted = CryptoJS.AES.decrypt(encryptedData, decryptionKey);
    return decrypted.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    throw new Error('Failed to decrypt photo. Invalid key or corrupted data.');
  }
}

/**
 * Converts a File object to base64 string
 */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}

/**
 * Converts base64 string back to a File object
 */
export function base64ToFile(
  base64: string,
  fileName: string,
  mimeType: string
): File {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  
  const byteArray = new Uint8Array(byteNumbers);
  return new File([byteArray], fileName, { type: mimeType });
}

/**
 * Validates if a file is a valid image
 */
export function validateImageFile(file: File): { isValid: boolean; error?: string } {
  const maxSize = 10 * 1024 * 1024; // 10MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  
  if (!allowedTypes.includes(file.type)) {
    return {
      isValid: false,
      error: 'Please upload a valid image file (JPEG, PNG, or WebP)',
    };
  }
  
  if (file.size > maxSize) {
    return {
      isValid: false,
      error: 'Image size must be less than 10MB',
    };
  }
  
  return { isValid: true };
}

/**
 * Creates a preview URL from a File object
 */
export function createPreviewUrl(file: File): string {
  return URL.createObjectURL(file);
}

/**
 * Revokes a preview URL to free memory
 */
export function revokePreviewUrl(url: string): void {
  URL.revokeObjectURL(url);
}
