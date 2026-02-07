import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  BookOpen, 
  Plus, 
  Users, 
  FileText, 
  Clock, 
  LogOut, 
  Loader2,
  Link as LinkIcon,
  Search,
  User
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Room {
  id: string;
  name: string;
  invite_code: string;
  pdf_name: string | null;
  created_at: string;
  updated_at: string;
  creator_id: string;
  member_count?: number;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, signOut, updateDisplayName, loading: authLoading } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  
  // Name prompt state
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [pendingRoomId, setPendingRoomId] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<{ display_name: string | null } | null>(null);
  const [savingName, setSavingName] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!user && !authLoading) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  // Fetch user's profile
  useEffect(() => {
    if (!user) return;

    const fetchProfile = async () => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .single();
      
      setUserProfile(profile);
      if (profile?.display_name) {
        setDisplayName(profile.display_name);
      }
    };

    fetchProfile();
  }, [user]);

  // Fetch user's rooms
  useEffect(() => {
    if (!user) return;

    const fetchRooms = async () => {
      setLoading(true);
      try {
        // Get rooms where user is creator or member
        const { data: memberRooms, error: memberError } = await supabase
          .from("room_members")
          .select("room_id")
          .eq("user_id", user.id);

        if (memberError) throw memberError;

        const roomIds = memberRooms?.map(rm => rm.room_id) || [];

        // Get created rooms
        const { data: createdRooms, error: createdError } = await supabase
          .from("rooms")
          .select("*")
          .eq("creator_id", user.id);

        if (createdError) throw createdError;

        // Get member rooms
        let allRooms = createdRooms || [];
        
        if (roomIds.length > 0) {
          const { data: joinedRooms, error: joinedError } = await supabase
            .from("rooms")
            .select("*")
            .in("id", roomIds)
            .neq("creator_id", user.id);

          if (joinedError) throw joinedError;
          allRooms = [...allRooms, ...(joinedRooms || [])];
        }

        // Get member counts
        const roomsWithCounts = await Promise.all(
          allRooms.map(async (room) => {
            const { count } = await supabase
              .from("room_members")
              .select("*", { count: "exact", head: true })
              .eq("room_id", room.id);
            return { ...room, member_count: (count || 0) + 1 }; // +1 for creator
          })
        );

        setRooms(roomsWithCounts);
      } catch (error) {
        console.error("Error fetching rooms:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, [user]);

  const handleJoinRoom = async () => {
    if (!joinCode.trim() || !user) return;
    
    setJoiningRoom(true);
    setJoinError(null);

    try {
      // Find room by invite code
      const { data: room, error: findError } = await supabase
        .from("rooms")
        .select("*")
        .eq("invite_code", joinCode.trim().toLowerCase())
        .single();

      if (findError || !room) {
        setJoinError("Room not found. Check the invite code and try again.");
        setJoiningRoom(false);
        return;
      }

      // Check if user has a display name
      if (!userProfile?.display_name) {
        setPendingRoomId(room.id);
        setShowNamePrompt(true);
        setJoiningRoom(false);
        return;
      }

      // Check if already a member
      const { data: existingMember } = await supabase
        .from("room_members")
        .select("id")
        .eq("room_id", room.id)
        .eq("user_id", user.id)
        .single();

      if (!existingMember && room.creator_id !== user.id) {
        // Join the room
        const { error: joinError } = await supabase
          .from("room_members")
          .insert({ room_id: room.id, user_id: user.id });

        if (joinError) throw joinError;
      }

      // Navigate to room
      navigate(`/room/${room.id}`);
    } catch (error) {
      console.error("Error joining room:", error);
      setJoinError("Failed to join room. Please try again.");
    } finally {
      setJoiningRoom(false);
    }
  };

  const handleSaveNameAndJoin = async () => {
    if (!displayName.trim() || !user || !pendingRoomId) return;
    
    setSavingName(true);
    try {
      // Save display name
      await supabase.from("profiles").upsert({
        user_id: user.id,
        display_name: displayName.trim(),
      }, { onConflict: 'user_id' });
      
      setUserProfile({ display_name: displayName.trim() });

      // Check if already a member
      const { data: existingMember } = await supabase
        .from("room_members")
        .select("id")
        .eq("room_id", pendingRoomId)
        .eq("user_id", user.id)
        .single();

      const { data: room } = await supabase
        .from("rooms")
        .select("creator_id")
        .eq("id", pendingRoomId)
        .single();

      if (!existingMember && room?.creator_id !== user.id) {
        await supabase.from("room_members").insert({
          room_id: pendingRoomId,
          user_id: user.id,
        });
      }

      setShowNamePrompt(false);
      navigate(`/room/${pendingRoomId}`);
    } catch (error) {
      console.error("Error saving name:", error);
    } finally {
      setSavingName(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const filteredRooms = rooms.filter(room =>
    room.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    room.pdf_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        <div className="container max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-primary flex items-center justify-center">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-primary-foreground" />
              </div>
              <span className="font-serif text-lg sm:text-xl font-semibold text-foreground">
                ReadTogether
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-4">
              <span className="text-xs sm:text-sm text-muted-foreground hidden sm:block truncate max-w-[200px]">
                {user?.email}
              </span>
              <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-xs sm:text-sm">
                <LogOut className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Welcome section */}
        <div className="mb-6 sm:mb-10">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-foreground mb-2">
            Your Reading Rooms
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Create a new room or continue reading with your group.
          </p>
        </div>

        {/* Actions */}
        <div className="grid sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-10">
          {/* Create Room Card */}
          <Link to="/room/create" className="card-premium p-4 sm:p-6 flex items-center gap-3 sm:gap-4 group">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Plus className="w-6 h-6 sm:w-7 sm:h-7 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-serif text-base sm:text-lg font-medium text-foreground mb-1">
                Create New Room
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Upload a PDF and invite your group
              </p>
            </div>
          </Link>

          {/* Join Room Card */}
          <div className="card-premium p-4 sm:p-6">
            <div className="flex items-center gap-3 sm:gap-4 mb-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                <LinkIcon className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
              </div>
              <div>
                <h3 className="font-serif text-base sm:text-lg font-medium text-foreground mb-1">
                  Join a Room
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Enter an invite code to join
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Enter invite code..."
                value={joinCode}
                onChange={(e) => {
                  setJoinCode(e.target.value);
                  setJoinError(null);
                }}
                onKeyDown={(e) => e.key === "Enter" && handleJoinRoom()}
                className="text-sm sm:text-base"
              />
              <Button onClick={handleJoinRoom} disabled={joiningRoom || !joinCode.trim()}>
                {joiningRoom ? <Loader2 className="w-4 h-4 animate-spin" /> : "Join"}
              </Button>
            </div>
            {joinError && (
              <p className="mt-2 text-sm text-destructive">{joinError}</p>
            )}
          </div>
        </div>

        {/* Search */}
        {rooms.length > 0 && (
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search rooms..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>
        )}

        {/* Rooms list */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-xl font-medium text-foreground mb-2">
              {searchQuery ? "No rooms found" : "No rooms yet"}
            </h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery 
                ? "Try a different search term" 
                : "Create your first reading room to get started"}
            </p>
            {!searchQuery && (
              <Link to="/room/create">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Room
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredRooms.map((room) => (
              <Link
                key={room.id}
                to={`/room/${room.id}`}
                className="card-premium p-6 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  {room.creator_id === user?.id && (
                    <span className="text-xs font-medium text-primary bg-secondary px-2 py-1 rounded-full">
                      Owner
                    </span>
                  )}
                </div>
                
                <h3 className="font-serif text-lg font-medium text-foreground mb-1 group-hover:text-primary transition-colors">
                  {room.name}
                </h3>
                
                {room.pdf_name && (
                  <p className="text-sm text-muted-foreground mb-4 truncate">
                    {room.pdf_name}
                  </p>
                )}
                
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {room.member_count} {room.member_count === 1 ? "member" : "members"}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDistanceToNow(new Date(room.updated_at), { addSuffix: true })}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Name Prompt Dialog */}
      <Dialog open={showNamePrompt} onOpenChange={setShowNamePrompt}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">What's your name?</DialogTitle>
            <DialogDescription>
              Enter a display name so other members can identify you in the room.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  id="displayName"
                  placeholder="Your name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="pl-10"
                  onKeyDown={(e) => e.key === "Enter" && handleSaveNameAndJoin()}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNamePrompt(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveNameAndJoin} disabled={savingName || !displayName.trim()}>
              {savingName ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Join Room
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
