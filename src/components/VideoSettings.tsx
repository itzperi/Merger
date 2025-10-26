import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Info } from 'lucide-react';

interface VideoSettingsProps {
  aspectRatio: string;
  duration: string;
  removeWatermark: boolean;
  onAspectRatioChange: (value: string) => void;
  onDurationChange: (value: string) => void;
  onWatermarkChange: (value: boolean) => void;
  className?: string;
}

export const VideoSettings = ({
  aspectRatio,
  duration,
  removeWatermark,
  onAspectRatioChange,
  onDurationChange,
  onWatermarkChange,
  className
}: VideoSettingsProps) => {
  return (
    <Card className={`p-4 ${className}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold">Video Settings</h3>
          <Badge variant="secondary" className="text-xs">
            Kie AI Sora 2
          </Badge>
        </div>

        {/* Aspect Ratio */}
        <div className="space-y-2">
          <Label htmlFor="aspect-ratio">Aspect Ratio</Label>
          <Select value={aspectRatio} onValueChange={onAspectRatioChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select aspect ratio" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="landscape">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-4 bg-primary/20 rounded border"></div>
                  <span>Landscape (16:9)</span>
                </div>
              </SelectItem>
              <SelectItem value="portrait">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-8 bg-primary/20 rounded border"></div>
                  <span>Portrait (9:16)</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Duration */}
        <div className="space-y-2">
          <Label htmlFor="duration">Duration</Label>
          <Select value={duration} onValueChange={onDurationChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">
                <div className="flex items-center gap-2">
                  <span>10 seconds</span>
                  <Badge variant="outline" className="text-xs">Standard</Badge>
                </div>
              </SelectItem>
              <SelectItem value="15">
                <div className="flex items-center gap-2">
                  <span>15 seconds</span>
                  <Badge variant="outline" className="text-xs">Extended</Badge>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Watermark Removal */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label htmlFor="watermark">Remove Watermark</Label>
            <p className="text-xs text-muted-foreground">
              Remove Kie AI watermark from generated video
            </p>
          </div>
          <Switch
            id="watermark"
            checked={removeWatermark}
            onCheckedChange={onWatermarkChange}
          />
        </div>

        {/* Info */}
        <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
          <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="text-xs text-muted-foreground">
            <p className="font-medium mb-1">About Kie AI Sora 2:</p>
            <ul className="space-y-1 text-xs">
              <li>• High-quality AI video generation</li>
              <li>• Supports up to 5000 character prompts</li>
              <li>• Landscape or portrait orientation</li>
              <li>• 10-15 second video duration</li>
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
};
