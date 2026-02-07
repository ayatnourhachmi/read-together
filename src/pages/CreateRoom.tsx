import { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  BookOpen, 
  ArrowLeft, 
  Upload, 
  FileText, 
  Loader2,
  X
} from "lucide-react";

const CreateRoom = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  
  const [name, setName] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!user && !authLoading) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === "application/pdf") {
        setPdfFile(file);
        setError(null);
      } else {
        setError("Please upload a PDF file");
      }
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type === "application/pdf") {
        setPdfFile(file);
        setError(null);
      } else {
        setError("Please upload a PDF file");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;

    setUploading(true);
    setError(null);

    try {
      let pdfUrl = null;
      let pdfName = null;

      // Upload PDF if provided
      if (pdfFile) {
        const fileExt = pdfFile.name.split(".").pop();
        const fileName = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from("pdfs")
          .upload(fileName, pdfFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from("pdfs")
          .getPublicUrl(fileName);

        pdfUrl = publicUrl;
        pdfName = pdfFile.name;
      }

      // Create room
      const { data: room, error: roomError } = await supabase
        .from("rooms")
        .insert({
          name: name.trim(),
          creator_id: user.id,
          current_presenter_id: user.id,
          pdf_url: pdfUrl,
          pdf_name: pdfName,
        })
        .select()
        .single();

      if (roomError) throw roomError;

      // Add creator as a member
      await supabase.from("room_members").insert({
        room_id: room.id,
        user_id: user.id,
        role: "moderator",
      });

      // Navigate to room
      navigate(`/room/${room.id}`);
    } catch (err) {
      console.error("Error creating room:", err);
      setError("Failed to create room. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-soft">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container max-w-3xl mx-auto px-6">
          <div className="flex items-center h-16">
            <Link to="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
              <span className="text-sm">Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-semibold text-foreground mb-2">
            Create a Reading Room
          </h1>
          <p className="text-muted-foreground">
            Set up your room and optionally upload a PDF to read together.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Room Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Room Name</Label>
            <Input
              id="name"
              placeholder="e.g., Book Club - Chapter 5"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-lg h-12"
              required
            />
          </div>

          {/* PDF Upload */}
          <div className="space-y-2">
            <Label>PDF Document (Optional)</Label>
            <div
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                dragActive 
                  ? "border-primary bg-primary/5" 
                  : pdfFile 
                    ? "border-primary/50 bg-secondary" 
                    : "border-border hover:border-primary/50"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {pdfFile ? (
                <div className="flex items-center justify-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-foreground">{pdfFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(pdfFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setPdfFile(null)}
                    className="ml-auto"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-7 h-7 text-muted-foreground" />
                  </div>
                  <p className="text-foreground font-medium mb-1">
                    Drop your PDF here or click to browse
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Maximum file size: 50MB
                  </p>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center gap-4 pt-4">
            <Button type="submit" size="lg" disabled={uploading || !name.trim()}>
              {uploading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Creating...
                </>
              ) : (
                <>
                  <BookOpen className="w-5 h-5 mr-2" />
                  Create Room
                </>
              )}
            </Button>
            <Link to="/dashboard">
              <Button type="button" variant="ghost" size="lg">
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </main>
    </div>
  );
};

export default CreateRoom;
