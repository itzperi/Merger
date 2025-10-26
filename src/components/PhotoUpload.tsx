import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, X, Check, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { validateImageFile, createPreviewUrl, revokePreviewUrl } from '@/lib/photoEncryption';
import { uploadEncryptedPhoto, type PhotoUploadResult } from '@/lib/photoService';
import { useToast } from '@/hooks/use-toast';

interface PhotoUploadProps {
  userId: string;
  onUploadComplete?: (result: PhotoUploadResult) => void;
  onUploadStart?: () => void;
  className?: string;
}

export const PhotoUpload = ({ 
  userId, 
  onUploadComplete, 
  onUploadStart,
  className 
}: PhotoUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (file: File) => {
    setError(null);
    
    // Validate file
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      setError(validation.error || 'Invalid file');
      return;
    }

    // Create preview
    const url = createPreviewUrl(file);
    setPreviewUrl(url);

    // Start upload
    setIsUploading(true);
    setUploadProgress(0);
    onUploadStart?.();

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const result = await uploadEncryptedPhoto(file, userId);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      if (result.success) {
        toast({
          title: "Photo uploaded successfully",
          description: "Your photo has been encrypted and stored securely.",
        });
      } else {
        setError(result.error || 'Upload failed');
        toast({
          title: "Upload failed",
          description: result.error || 'Failed to upload photo',
          variant: "destructive",
        });
      }

      onUploadComplete?.(result);
    } catch (err) {
      setError('Upload failed');
      toast({
        title: "Upload failed",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const clearPreview = () => {
    if (previewUrl) {
      revokePreviewUrl(previewUrl);
      setPreviewUrl(null);
    }
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={className}>
      <Card className={`relative overflow-hidden transition-all duration-300 ${
        dragActive ? 'border-primary bg-primary/5' : 'border-border'
      }`}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {previewUrl ? (
          <div className="relative">
            <img
              src={previewUrl}
              alt="Preview"
              className="w-full h-64 object-cover"
            />
            <Button
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2"
              onClick={clearPreview}
            >
              <X className="w-4 h-4" />
            </Button>
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <div className="bg-white rounded-lg p-4 w-64">
                  <div className="flex items-center gap-2 mb-2">
                    <Upload className="w-4 h-4 animate-pulse" />
                    <span className="text-sm font-medium">Uploading...</span>
                  </div>
                  <Progress value={uploadProgress} className="w-full" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {uploadProgress}% complete
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`p-8 text-center cursor-pointer transition-colors ${
              dragActive ? 'bg-primary/10' : 'hover:bg-muted/50'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <ImageIcon className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-2">
                  Upload Your Photo
                </h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Drag and drop your photo here, or click to browse
                </p>
                <Button variant="outline" disabled={isUploading}>
                  <Upload className="w-4 h-4 mr-2" />
                  Choose Photo
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Supports JPEG, PNG, WebP up to 10MB
              </p>
            </div>
          </div>
        )}

        {error && (
          <Alert variant="destructive" className="m-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </Card>
    </div>
  );
};
