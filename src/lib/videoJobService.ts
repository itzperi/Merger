import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type VideoGenerationJob = Tables<'video_generation_jobs'>;
export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface CreateJobRequest {
  templateId: string;
  scenarioText: string;
  encryptedPhotoId?: string;
  // Kie AI Sora 2 specific parameters
  aspectRatio?: string;
  duration?: string;
  removeWatermark?: boolean;
}

export interface CreateJobResult {
  success: boolean;
  job?: VideoGenerationJob;
  error?: string;
}

export interface JobStatusResult {
  success: boolean;
  job?: VideoGenerationJob;
  error?: string;
}

/**
 * Creates a new video generation job
 */
export async function createVideoGenerationJob(
  userId: string,
  request: CreateJobRequest
): Promise<CreateJobResult> {
  try {
    const { data, error } = await supabase
      .from('video_generation_jobs')
      .insert({
        user_id: userId,
        template_id: request.templateId,
        scenario_text: request.scenarioText,
        encrypted_photo_id: request.encryptedPhotoId,
        status: 'queued',
        progress: 0,
      })
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      job: data,
    };
  } catch (error) {
    console.error('Error creating video generation job:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create job',
    };
  }
}

/**
 * Gets a video generation job by ID
 */
export async function getVideoGenerationJob(
  jobId: string,
  userId: string
): Promise<JobStatusResult> {
  try {
    const { data, error } = await supabase
      .from('video_generation_jobs')
      .select(`
        *,
        templates (
          id,
          title,
          thumbnail_url
        ),
        encrypted_photos (
          id,
          file_name
        )
      `)
      .eq('id', jobId)
      .eq('user_id', userId)
      .single();

    if (error) throw error;

    return {
      success: true,
      job: data as VideoGenerationJob,
    };
  } catch (error) {
    console.error('Error retrieving video generation job:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve job',
    };
  }
}

/**
 * Gets all video generation jobs for a user
 */
export async function getUserVideoGenerationJobs(
  userId: string,
  limit: number = 50
): Promise<{ success: boolean; jobs?: VideoGenerationJob[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('video_generation_jobs')
      .select(`
        *,
        templates (
          id,
          title,
          thumbnail_url
        ),
        encrypted_photos (
          id,
          file_name
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;

    return {
      success: true,
      jobs: data as VideoGenerationJob[],
    };
  } catch (error) {
    console.error('Error retrieving user video generation jobs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve jobs',
    };
  }
}

/**
 * Updates a video generation job status
 */
export async function updateVideoGenerationJob(
  jobId: string,
  updates: {
    status?: JobStatus;
    progress?: number;
    errorMessage?: string;
    soraJobId?: string;
    outputVideoUrl?: string;
    completedAt?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('video_generation_jobs')
      .update(updates)
      .eq('id', jobId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error updating video generation job:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update job',
    };
  }
}

/**
 * Cancels a video generation job
 */
export async function cancelVideoGenerationJob(
  jobId: string,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('video_generation_jobs')
      .update({ 
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
      .eq('user_id', userId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error cancelling video generation job:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel job',
    };
  }
}

/**
 * Gets jobs by status
 */
export async function getJobsByStatus(
  status: JobStatus,
  limit: number = 100
): Promise<{ success: boolean; jobs?: VideoGenerationJob[]; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('video_generation_jobs')
      .select(`
        *,
        profiles (
          id,
          full_name,
          email
        ),
        templates (
          id,
          title
        )
      `)
      .eq('status', status)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;

    return {
      success: true,
      jobs: data as VideoGenerationJob[],
    };
  } catch (error) {
    console.error('Error retrieving jobs by status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to retrieve jobs',
    };
  }
}

/**
 * Formats job status for display
 */
export function formatJobStatus(status: JobStatus): string {
  switch (status) {
    case 'queued':
      return 'Queued';
    case 'processing':
      return 'Processing';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return 'Unknown';
  }
}

/**
 * Gets status color for UI
 */
export function getJobStatusColor(status: JobStatus): string {
  switch (status) {
    case 'queued':
      return 'text-yellow-600 bg-yellow-100';
    case 'processing':
      return 'text-blue-600 bg-blue-100';
    case 'completed':
      return 'text-green-600 bg-green-100';
    case 'failed':
      return 'text-red-600 bg-red-100';
    case 'cancelled':
      return 'text-gray-600 bg-gray-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}
