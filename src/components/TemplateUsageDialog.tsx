import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Upload, 
  Image as ImageIcon, 
  Sparkles, 
  Check, 
  AlertCircle,
  Loader2,
  Play,
  X,
  Settings
} from 'lucide-react';
import { PhotoUpload } from './PhotoUpload';
import { VideoSettings } from './VideoSettings';
import { getEncryptedPhoto, hasEncryptedPhoto, decryptPhotoToDataUrl } from '@/lib/photoService';
import { createVideoGenerationJob, type CreateJobRequest } from '@/lib/videoJobService';
import { useToast } from '@/hooks/use-toast';
import type { Tables } from '@/integrations/supabase/types';

type Template = Tables<'templates'>;

interface TemplateUsageDialogProps {
  template: Template | null;
  isOpen: boolean;
  onClose: () => void;
  onJobCreated?: (jobId: string) => void;
}

export const TemplateUsageDialog = ({ 
  template, 
  isOpen, 
  onClose, 
  onJobCreated 
}: TemplateUsageDialogProps) => {
  const [activeTab, setActiveTab] = useState('scenario');
  const [scenarioText, setScenarioText] = useState('');
  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const [hasExistingPhoto, setHasExistingPhoto] = useState(false);
  const [existingPhotoPreview, setExistingPhotoPreview] = useState<string | null>(null);
  const [useExistingPhoto, setUseExistingPhoto] = useState(true);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Video settings for Kie AI Sora 2
  const [aspectRatio, setAspectRatio] = useState('landscape');
  const [duration, setDuration] = useState('10');
  const [removeWatermark, setRemoveWatermark] = useState(true);
  
  const { toast } = useToast();

  // Get current user ID (you'll need to implement this based on your auth system)
  const userId = 'current-user-id'; // Replace with actual user ID

  useEffect(() => {
    if (isOpen && template) {
      checkExistingPhoto();
      setScenarioText('');
      setError(null);
      setUploadResult(null);
    }
  }, [isOpen, template]);

  const checkExistingPhoto = async () => {
    try {
      const hasPhoto = await hasEncryptedPhoto(userId);
      setHasExistingPhoto(hasPhoto);
      
      if (hasPhoto) {
        const photoResult = await getEncryptedPhoto(userId);
        if (photoResult.success && photoResult.photo) {
          // Note: In a real app, you'd need to get the decryption key from secure storage
          // For demo purposes, we'll just show that a photo exists
          setExistingPhotoPreview('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwIiB5PSI1MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0IiBmaWxsPSIjNjY2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+RXhpc3RpbmcgUGhvdG88L3RleHQ+PC9zdmc+');
        }
      }
    } catch (error) {
      console.error('Error checking existing photo:', error);
    }
  };

  const handleCreateJob = async () => {
    if (!template || !scenarioText.trim()) {
      setError('Please enter a scenario description');
      return;
    }

    setIsCreatingJob(true);
    setError(null);

    try {
      const request: CreateJobRequest = {
        templateId: template.id,
        scenarioText: scenarioText.trim(),
        encryptedPhotoId: useExistingPhoto && hasExistingPhoto ? 'existing-photo-id' : uploadResult?.photo?.id,
        // Add Kie AI Sora 2 specific parameters
        aspectRatio,
        duration,
        removeWatermark,
      };

      const result = await createVideoGenerationJob(userId, request);

      if (result.success && result.job) {
        toast({
          title: "Video generation started",
          description: "Your video is being created. You'll be notified when it's ready.",
        });
        
        onJobCreated?.(result.job.id);
        onClose();
      } else {
        setError(result.error || 'Failed to create video generation job');
      }
    } catch (error) {
      setError('An unexpected error occurred');
      console.error('Error creating job:', error);
    } finally {
      setIsCreatingJob(false);
    }
  };

  const handleUploadComplete = (result: any) => {
    setUploadResult(result);
    if (result.success) {
      setUseExistingPhoto(false);
      setActiveTab('scenario');
    }
  };

  if (!template) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Use Template: {template.title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Template Preview */}
          <Card className="p-4">
            <div className="flex gap-4">
              <img
                src={template.thumbnail_url}
                alt={template.title}
                className="w-20 h-28 object-cover rounded-lg"
              />
              <div className="flex-1">
                <h3 className="font-semibold">{template.title}</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  {template.description}
                </p>
                <Badge variant="secondary">{template.category}</Badge>
              </div>
            </div>
          </Card>

          {/* Video Settings */}
          <VideoSettings
            aspectRatio={aspectRatio}
            duration={duration}
            removeWatermark={removeWatermark}
            onAspectRatioChange={setAspectRatio}
            onDurationChange={setDuration}
            onWatermarkChange={setRemoveWatermark}
          />

          {/* Photo Selection */}
          <div className="space-y-4">
            <Label className="text-base font-semibold">Your Photo</Label>
            
            {hasExistingPhoto && (
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="existing" className="flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    Use Existing Photo
                  </TabsTrigger>
                  <TabsTrigger value="upload" className="flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Upload New Photo
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="existing" className="space-y-4">
                  <Card className="p-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={existingPhotoPreview || ''}
                        alt="Existing photo"
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div className="flex-1">
                        <p className="font-medium">Your stored photo</p>
                        <p className="text-sm text-muted-foreground">
                          This photo will be used for the video generation
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setUseExistingPhoto(true)}
                        disabled={useExistingPhoto}
                      >
                        {useExistingPhoto ? 'Selected' : 'Select'}
                      </Button>
                    </div>
                  </Card>
                </TabsContent>

                <TabsContent value="upload" className="space-y-4">
                  <PhotoUpload
                    userId={userId}
                    onUploadComplete={handleUploadComplete}
                    onUploadStart={() => setError(null)}
                  />
                </TabsContent>
              </Tabs>
            )}

            {!hasExistingPhoto && (
              <div className="space-y-4">
                <Alert>
                  <ImageIcon className="h-4 w-4" />
                  <AlertDescription>
                    You need to upload a photo to use this template. Your photo will be encrypted and stored securely.
                  </AlertDescription>
                </Alert>
                <PhotoUpload
                  userId={userId}
                  onUploadComplete={handleUploadComplete}
                  onUploadStart={() => setError(null)}
                />
              </div>
            )}
          </div>

          {/* Scenario Input */}
          <div className="space-y-4">
            <Label htmlFor="scenario" className="text-base font-semibold">
              Scenario Description
            </Label>
            <Textarea
              id="scenario"
              placeholder="Describe the scenario for your video... (e.g., 'Talk with कृष्ण in महाभारत while betraying कर्ण')"
              value={scenarioText}
              onChange={(e) => setScenarioText(e.target.value)}
              className="min-h-[100px]"
            />
            <p className="text-sm text-muted-foreground">
              Be creative! Describe what you want to happen in your personalized video.
            </p>
          </div>

          {/* Error Display */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={onClose} disabled={isCreatingJob}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateJob}
              disabled={isCreatingJob || !scenarioText.trim() || (!hasExistingPhoto && !uploadResult?.success)}
              className="min-w-[140px]"
            >
              {isCreatingJob ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Create Video
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
