import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Play, 
  Pause, 
  Check, 
  X, 
  AlertCircle, 
  Clock, 
  Download,
  Eye,
  Loader2
} from 'lucide-react';
import { getVideoGenerationJob, cancelVideoGenerationJob, getJobStatusColor, formatJobStatus } from '@/lib/videoJobService';
import { useToast } from '@/hooks/use-toast';
import type { VideoGenerationJob } from '@/lib/videoJobService';

interface JobStatusCardProps {
  jobId: string;
  onJobUpdate?: (job: VideoGenerationJob) => void;
  onJobComplete?: (job: VideoGenerationJob) => void;
  className?: string;
}

export const JobStatusCard = ({ 
  jobId, 
  onJobUpdate, 
  onJobComplete,
  className 
}: JobStatusCardProps) => {
  const [job, setJob] = useState<VideoGenerationJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchJob = async () => {
    try {
      const result = await getVideoGenerationJob(jobId, 'current-user-id'); // Replace with actual user ID
      
      if (result.success && result.job) {
        setJob(result.job);
        onJobUpdate?.(result.job);
        
        // If job is completed, notify parent
        if (result.job.status === 'completed') {
          onJobComplete?.(result.job);
        }
      } else {
        setError(result.error || 'Failed to fetch job');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJob();
    
    // Poll for updates if job is still processing
    const interval = setInterval(() => {
      if (job && ['queued', 'processing'].includes(job.status)) {
        fetchJob();
      }
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [jobId, job?.status]);

  const handleCancel = async () => {
    if (!job) return;
    
    setCancelling(true);
    try {
      const result = await cancelVideoGenerationJob(job.id, 'current-user-id'); // Replace with actual user ID
      
      if (result.success) {
        toast({
          title: "Job cancelled",
          description: "The video generation job has been cancelled.",
        });
        fetchJob(); // Refresh job status
      } else {
        toast({
          title: "Failed to cancel job",
          description: result.error || 'Could not cancel the job',
          variant: "destructive",
        });
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setCancelling(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'queued':
        return <Clock className="w-4 h-4" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'completed':
        return <Check className="w-4 h-4" />;
      case 'failed':
        return <X className="w-4 h-4" />;
      case 'cancelled':
        return <Pause className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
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
  };

  if (loading) {
    return (
      <Card className={`p-6 ${className}`}>
        <div className="flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="ml-2">Loading job status...</span>
        </div>
      </Card>
    );
  }

  if (error || !job) {
    return (
      <Card className={`p-6 ${className}`}>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error || 'Job not found'}
          </AlertDescription>
        </Alert>
      </Card>
    );
  }

  return (
    <Card className={`p-6 ${className}`}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-lg">Video Generation</h3>
            <p className="text-sm text-muted-foreground">
              {job.scenario_text}
            </p>
          </div>
          <Badge className={`${getStatusColor(job.status)} flex items-center gap-1`}>
            {getStatusIcon(job.status)}
            {formatJobStatus(job.status)}
          </Badge>
        </div>

        {/* Progress */}
        {['queued', 'processing'].includes(job.status) && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progress</span>
              <span>{job.progress}%</span>
            </div>
            <Progress value={job.progress} className="w-full" />
          </div>
        )}

        {/* Job Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Created:</span>
            <p>{new Date(job.created_at).toLocaleString()}</p>
          </div>
          {job.completed_at && (
            <div>
              <span className="text-muted-foreground">Completed:</span>
              <p>{new Date(job.completed_at).toLocaleString()}</p>
            </div>
          )}
        </div>

        {/* Error Message */}
        {job.status === 'failed' && job.error_message && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {job.error_message}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {job.status === 'completed' && job.output_video_url && (
            <>
              <Button variant="outline" size="sm" asChild>
                <a href={job.output_video_url} target="_blank" rel="noopener noreferrer">
                  <Eye className="w-4 h-4 mr-2" />
                  View Video
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={job.output_video_url} download>
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </a>
              </Button>
            </>
          )}
          
          {['queued', 'processing'].includes(job.status) && (
            <Button 
              variant="destructive" 
              size="sm" 
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                <>
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
};
