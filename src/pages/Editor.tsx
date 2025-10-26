import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Sparkles, ArrowLeft, Loader2 } from "lucide-react";

export const Editor = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get("template");
  
  const [template, setTemplate] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    checkUser();
    if (templateId) loadTemplate();
  }, [templateId]);

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Please sign in to use the editor");
      navigate("/auth");
      return;
    }
    setUser(user);
  };

  const loadTemplate = async () => {
    const { data, error } = await supabase
      .from("templates")
      .select("*")
      .eq("id", templateId)
      .single();
    
    if (error) {
      toast.error("Template not found");
      navigate("/");
    } else {
      setTemplate(data);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleRender = async () => {
    if (!selectedFile || !user || !templateId) return;

    setUploading(true);
    try {
      // Upload image to storage
      const fileExt = selectedFile.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from("user-uploads")
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("user-uploads")
        .getPublicUrl(fileName);

      // Create video record
      const { data: video, error: videoError } = await supabase
        .from("videos")
        .insert({
          user_id: user.id,
          template_id: templateId,
          title: `${template?.title || "Video"} - ${new Date().toLocaleDateString()}`,
          input_image_url: publicUrl,
          status: "processing",
        })
        .select()
        .single();

      if (videoError) throw videoError;

      toast.success("Upload successful! Starting AI rendering...");
      setUploading(false);
      setRendering(true);

      // Call AI rendering edge function
      const { data: renderData, error: renderError } = await supabase.functions.invoke(
        "render-video",
        {
          body: {
            videoId: video.id,
            imageUrl: publicUrl,
            templateId: templateId,
          },
        }
      );

      if (renderError) throw renderError;

      toast.success("Video rendering started! You'll be notified when it's ready.");
      navigate("/profile");
    } catch (error: any) {
      console.error("Render error:", error);
      toast.error(error.message || "Failed to start rendering");
    } finally {
      setUploading(false);
      setRendering(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Templates
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Template Preview */}
          <Card className="p-6 bg-card/60 backdrop-blur-xl">
            <h2 className="text-2xl font-bold mb-4">Template</h2>
            {template ? (
              <div className="space-y-4">
                <div className="aspect-[9/16] bg-muted rounded-lg overflow-hidden">
                  <img
                    src={template.thumbnail_url}
                    alt={template.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">{template.title}</h3>
                  <p className="text-sm text-muted-foreground">{template.description}</p>
                  <p className="text-sm text-primary mt-2">{template.category}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            )}
          </Card>

          {/* Upload & Preview */}
          <Card className="p-6 bg-card/60 backdrop-blur-xl">
            <h2 className="text-2xl font-bold mb-4">Your Image</h2>
            
            {!previewUrl ? (
              <label className="flex flex-col items-center justify-center aspect-[9/16] border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                <Upload className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-sm text-muted-foreground mb-2">Click to upload image</p>
                <p className="text-xs text-muted-foreground">PNG, JPG up to 10MB</p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="aspect-[9/16] bg-muted rounded-lg overflow-hidden">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreviewUrl("");
                    }}
                    className="flex-1"
                  >
                    Change Image
                  </Button>
                  <Button
                    variant="gradient"
                    onClick={handleRender}
                    disabled={uploading || rendering}
                    className="flex-1"
                  >
                    {uploading || rendering ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        {uploading ? "Uploading..." : "Rendering..."}
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        Render Video
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-6 p-4 bg-primary/10 rounded-lg">
              <h3 className="font-semibold text-sm mb-2">Tips for best results:</h3>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Use high-quality, well-lit photos</li>
                <li>• Face should be clearly visible</li>
                <li>• Avoid heavy filters or edits</li>
                <li>• Square or portrait orientation works best</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
