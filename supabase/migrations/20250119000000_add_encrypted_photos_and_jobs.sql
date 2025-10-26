-- Add encrypted_photos table for secure user photo storage
CREATE TABLE public.encrypted_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  encrypted_data TEXT NOT NULL, -- Base64 encoded encrypted photo data
  encryption_key_hash TEXT NOT NULL, -- Hash of the encryption key for verification
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id) -- One photo per user
);

-- Enable RLS for encrypted_photos
ALTER TABLE public.encrypted_photos ENABLE ROW LEVEL SECURITY;

-- Policies for encrypted_photos
CREATE POLICY "Users can view own encrypted photos"
  ON public.encrypted_photos FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own encrypted photos"
  ON public.encrypted_photos FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own encrypted photos"
  ON public.encrypted_photos FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own encrypted photos"
  ON public.encrypted_photos FOR DELETE
  USING (auth.uid() = user_id);

-- Add video generation jobs table
CREATE TABLE public.video_generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES public.templates(id),
  encrypted_photo_id UUID REFERENCES public.encrypted_photos(id),
  scenario_text TEXT NOT NULL,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed', 'cancelled')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  error_message TEXT,
  sora_job_id TEXT, -- External Sora API job ID
  output_video_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Enable RLS for video_generation_jobs
ALTER TABLE public.video_generation_jobs ENABLE ROW LEVEL SECURITY;

-- Policies for video_generation_jobs
CREATE POLICY "Users can view own video generation jobs"
  ON public.video_generation_jobs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own video generation jobs"
  ON public.video_generation_jobs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own video generation jobs"
  ON public.video_generation_jobs FOR UPDATE
  USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_encrypted_photos_user_id ON public.encrypted_photos(user_id);
CREATE INDEX idx_video_generation_jobs_user_id ON public.video_generation_jobs(user_id);
CREATE INDEX idx_video_generation_jobs_status ON public.video_generation_jobs(status);
CREATE INDEX idx_video_generation_jobs_created_at ON public.video_generation_jobs(created_at);

-- Create storage bucket for encrypted photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('encrypted-photos', 'encrypted-photos', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for encrypted photos (private bucket)
CREATE POLICY "Users can upload own encrypted photos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'encrypted-photos' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own encrypted photos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'encrypted-photos' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update own encrypted photos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'encrypted-photos' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own encrypted photos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'encrypted-photos' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Create storage bucket for generated videos
INSERT INTO storage.buckets (id, name, public)
VALUES ('generated-videos', 'generated-videos', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for generated videos (private bucket)
CREATE POLICY "Users can view own generated videos"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'generated-videos' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Add function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Add triggers for updated_at
CREATE TRIGGER update_encrypted_photos_updated_at
  BEFORE UPDATE ON public.encrypted_photos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_video_generation_jobs_updated_at
  BEFORE UPDATE ON public.video_generation_jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add function to clean up old failed jobs (optional maintenance)
CREATE OR REPLACE FUNCTION public.cleanup_old_failed_jobs()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM public.video_generation_jobs
  WHERE status = 'failed' 
  AND created_at < NOW() - INTERVAL '7 days';
END;
$$;
