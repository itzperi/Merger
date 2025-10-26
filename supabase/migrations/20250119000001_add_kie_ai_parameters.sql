-- Add Kie AI Sora 2 specific parameters to video_generation_jobs table
ALTER TABLE public.video_generation_jobs 
ADD COLUMN aspect_ratio TEXT DEFAULT 'landscape',
ADD COLUMN duration TEXT DEFAULT '10',
ADD COLUMN remove_watermark BOOLEAN DEFAULT true;

-- Add comments for the new columns
COMMENT ON COLUMN public.video_generation_jobs.aspect_ratio IS 'Video aspect ratio: portrait or landscape';
COMMENT ON COLUMN public.video_generation_jobs.duration IS 'Video duration: 10 or 15 seconds';
COMMENT ON COLUMN public.video_generation_jobs.remove_watermark IS 'Whether to remove watermark from generated video';

-- Add check constraints for valid values
ALTER TABLE public.video_generation_jobs 
ADD CONSTRAINT check_aspect_ratio CHECK (aspect_ratio IN ('portrait', 'landscape'));

ALTER TABLE public.video_generation_jobs 
ADD CONSTRAINT check_duration CHECK (duration IN ('10', '15'));
