import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LogOut, Video, Download, Loader2 } from "lucide-react";

export const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate("/auth");
      return;
    }
    setUser(user);
    loadProfile(user.id);
    loadVideos(user.id);
  };

  const loadProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    setProfile(data);
  };

  const loadVideos = async (userId: string) => {
    const { data } = await supabase
      .from("videos")
      .select("*, templates(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setVideos(data || []);
    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "text-green-500";
      case "processing": return "text-yellow-500";
      case "failed": return "text-red-500";
      default: return "text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto">
        <Card className="p-6 bg-card/60 backdrop-blur-xl mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                My Profile
              </h1>
              <p className="text-muted-foreground mt-1">{profile?.email || user?.email}</p>
            </div>
            <Button variant="outline" onClick={handleSignOut}>
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </Card>

        <div className="mb-6">
          <h2 className="text-2xl font-bold mb-4">My Videos</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : videos.length === 0 ? (
          <Card className="p-12 bg-card/60 backdrop-blur-xl text-center">
            <Video className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl font-semibold mb-2">No videos yet</h3>
            <p className="text-muted-foreground mb-6">
              Start creating amazing AI videos with our templates
            </p>
            <Button variant="gradient" onClick={() => navigate("/")}>
              Browse Templates
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {videos.map((video) => (
              <Card key={video.id} className="p-4 bg-card/60 backdrop-blur-xl">
                <div className="aspect-[9/16] bg-muted rounded-lg overflow-hidden mb-4">
                  {video.output_video_url ? (
                    <video
                      src={video.output_video_url}
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={video.input_image_url}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <h3 className="font-semibold mb-1">{video.title}</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Template: {video.templates?.title}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-medium capitalize ${getStatusColor(video.status)}`}>
                      {video.status}
                    </span>
                    {video.status === "completed" && video.output_video_url && (
                      <Button variant="outline" size="sm" asChild>
                        <a href={video.output_video_url} download>
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
