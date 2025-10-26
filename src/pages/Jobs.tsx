import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Video, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Pause, 
  Loader2,
  Plus,
  RefreshCw
} from 'lucide-react';
import { JobStatusCard } from '@/components/JobStatusCard';
import { getUserVideoGenerationJobs, type VideoGenerationJob } from '@/lib/videoJobService';
import { useNavigate } from 'react-router-dom';

export const Jobs = () => {
  const [jobs, setJobs] = useState<VideoGenerationJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const fetchJobs = async () => {
    try {
      setError(null);
      const result = await getUserVideoGenerationJobs('current-user-id', 100); // Replace with actual user ID
      
      if (result.success && result.jobs) {
        setJobs(result.jobs);
      } else {
        setError(result.error || 'Failed to fetch jobs');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchJobs();
  };

  const handleJobUpdate = (updatedJob: VideoGenerationJob) => {
    setJobs(prevJobs => 
      prevJobs.map(job => 
        job.id === updatedJob.id ? updatedJob : job
      )
    );
  };

  const handleJobComplete = (completedJob: VideoGenerationJob) => {
    // You could show a toast notification here
    console.log('Job completed:', completedJob);
  };

  const getJobsByStatus = (status: string) => {
    return jobs.filter(job => job.status === status);
  };

  const getStatusCounts = () => {
    return {
      all: jobs.length,
      queued: getJobsByStatus('queued').length,
      processing: getJobsByStatus('processing').length,
      completed: getJobsByStatus('completed').length,
      failed: getJobsByStatus('failed').length,
      cancelled: getJobsByStatus('cancelled').length,
    };
  };

  const counts = getStatusCounts();

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="ml-2">Loading your jobs...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">My Videos</h1>
            <p className="text-muted-foreground">
              Track your video generation jobs and download completed videos
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button onClick={() => navigate('/')}>
              <Plus className="w-4 h-4 mr-2" />
              Create New Video
            </Button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Status Tabs */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="all" className="flex items-center gap-2">
              <Video className="w-4 h-4" />
              All ({counts.all})
            </TabsTrigger>
            <TabsTrigger value="queued" className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              Queued ({counts.queued})
            </TabsTrigger>
            <TabsTrigger value="processing" className="flex items-center gap-2">
              <Loader2 className="w-4 h-4" />
              Processing ({counts.processing})
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              Completed ({counts.completed})
            </TabsTrigger>
            <TabsTrigger value="failed" className="flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              Failed ({counts.failed})
            </TabsTrigger>
            <TabsTrigger value="cancelled" className="flex items-center gap-2">
              <Pause className="w-4 h-4" />
              Cancelled ({counts.cancelled})
            </TabsTrigger>
          </TabsList>

          {/* All Jobs */}
          <TabsContent value="all" className="space-y-4">
            {jobs.length === 0 ? (
              <Card className="p-8 text-center">
                <Video className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No videos yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first AI-powered video using our templates
                </p>
                <Button onClick={() => navigate('/')}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Video
                </Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {jobs.map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Queued Jobs */}
          <TabsContent value="queued" className="space-y-4">
            {getJobsByStatus('queued').length === 0 ? (
              <Card className="p-8 text-center">
                <Clock className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No queued jobs</h3>
                <p className="text-muted-foreground">
                  Jobs waiting to be processed will appear here
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {getJobsByStatus('queued').map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Processing Jobs */}
          <TabsContent value="processing" className="space-y-4">
            {getJobsByStatus('processing').length === 0 ? (
              <Card className="p-8 text-center">
                <Loader2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No processing jobs</h3>
                <p className="text-muted-foreground">
                  Jobs currently being processed will appear here
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {getJobsByStatus('processing').map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Completed Jobs */}
          <TabsContent value="completed" className="space-y-4">
            {getJobsByStatus('completed').length === 0 ? (
              <Card className="p-8 text-center">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No completed videos</h3>
                <p className="text-muted-foreground">
                  Your completed videos will appear here
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {getJobsByStatus('completed').map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Failed Jobs */}
          <TabsContent value="failed" className="space-y-4">
            {getJobsByStatus('failed').length === 0 ? (
              <Card className="p-8 text-center">
                <XCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No failed jobs</h3>
                <p className="text-muted-foreground">
                  Failed jobs will appear here with error details
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {getJobsByStatus('failed').map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Cancelled Jobs */}
          <TabsContent value="cancelled" className="space-y-4">
            {getJobsByStatus('cancelled').length === 0 ? (
              <Card className="p-8 text-center">
                <Pause className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No cancelled jobs</h3>
                <p className="text-muted-foreground">
                  Cancelled jobs will appear here
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                {getJobsByStatus('cancelled').map((job) => (
                  <JobStatusCard
                    key={job.id}
                    jobId={job.id}
                    onJobUpdate={handleJobUpdate}
                    onJobComplete={handleJobComplete}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};
