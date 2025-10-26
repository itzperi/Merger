import { supabase } from '@/integrations/supabase/client';
import { encryptPhoto, decryptPhoto, type EncryptedPhotoData, type PhotoEncryptionResult } from './photoEncryption';
import type { Tables } from '@/integrations/supabase/types';

export type EncryptedPhoto = Tables<'encrypted_photos'>;

export interface PhotoUploadResult {
  success: boolean;
  photo?: EncryptedPhoto;
  error?: string;
  decryptionKey?: string;
}

export interface PhotoRetrievalResult {
  success: boolean;
  photo?: EncryptedPhoto;
  error?: string;
}

/**
 * Uploads and encrypts a user's photo
 */
export async function uploadEncryptedPhoto(
  file: File,
  userId: string
): Promise<PhotoUploadResult> {
  try {
    // Encrypt the photo
    const { encryptedPhoto, decryptionKey } = await encryptPhoto(file);

    // Check if user already has a photo
    const { data: existingPhoto } = await supabase
      .from('encrypted_photos')
      .select('*')
      .eq('user_id', userId)
      .single();

    let result;
    if (existingPhoto) {
      // Update existing photo
      const { data, error } = await supabase
        .from('encrypted_photos')
        .update({
          encrypted_data: encryptedPhoto.encryptedData,
          encryption_key_hash: encryptedPhoto.encryptionKeyHash,
          file_name: encryptedPhoto.fileName,
          file_size: encryptedPhoto.fileSize,
          mime_type: encryptedPhoto.mimeType,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      result = data;
    } else {
      // Insert new photo
      const { data, error } = await supabase
        .from('encrypted_photos')
        .insert({
          user_id: userId,
          encrypted_data: encryptedPhoto.encryptedData,
          encryption_key_hash: encryptedPhoto.encryptionKeyHash,
          file_name: encryptedPhoto.fileName,
          file_size: encryptedPhoto.fileSize,
          mime_type: encryptedPhoto.mimeType,
        })
        .select()
        .single();

      if (error) throw error;
      result = data;
    }

    return {
      success: true,
      photo: result,
      decryptionKey,
    };
  } catch (error) {
    console.error('Error uploading encrypted photo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to upload photo',
    };
  }
}

/**
 * Retrieves user's encrypted photo
 */
export async function getEncryptedPhoto(userId: string): Promise<PhotoRetrievalResult> {
  try {
    const { data, error } = await supabase
      .from('encrypted_photos')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No photo found
        return {
          success: true,
          photo: undefined,
        };
      }
      throw error;
    }

    return {
      success: true,
      photo: data,
    };
  } catch (error) {
    console.error('Error retrieving encrypted photo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve photo',
    };
  }
}

/**
 * Deletes user's encrypted photo
 */
export async function deleteEncryptedPhoto(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('encrypted_photos')
      .delete()
      .eq('user_id', userId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error deleting encrypted photo:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete photo',
    };
  }
}

/**
 * Decrypts and returns a photo as a data URL
 */
export function decryptPhotoToDataUrl(
  encryptedPhoto: EncryptedPhoto,
  decryptionKey: string
): string {
  try {
    const decryptedBase64 = decryptPhoto(encryptedPhoto.encrypted_data, decryptionKey);
    return `data:${encryptedPhoto.mime_type};base64,${decryptedBase64}`;
  } catch (error) {
    throw new Error('Failed to decrypt photo. Please check your decryption key.');
  }
}

/**
 * Checks if user has an encrypted photo
 */
export async function hasEncryptedPhoto(userId: string): Promise<boolean> {
  const result = await getEncryptedPhoto(userId);
  return result.success && result.photo !== undefined;
}
