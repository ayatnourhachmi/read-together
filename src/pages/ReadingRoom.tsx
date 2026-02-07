import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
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
  ArrowLeft, 
  Users, 
  MessageCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Send,
  Loader2,
  User as UserIcon,
  X,
  MessageSquare,
  Plus,
  Trash2,
  Crown,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Wifi,
  WifiOff
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatDistanceToNow } from "date-fns";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface Room {
  id: string;
  name: string;
  invite_code: string;
  pdf_url: string | null;
  pdf_name: string | null;
  current_page: number;
  total_pages: number | null;
  creator_id: string;
  current_presenter_id: string | null;
}

interface Member {
  id: string;
  user_id: string;
  display_name: string | null;
}

interface Message {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  display_name: string | null;
}

interface Annotation {
  id: string;
  page_number: number;
  content: string;
  annotation_type: string;
  color: string | null;
  created_at: string;
  user_id: string;
  display_name: string | null;
}

const ReadingRoom = () => {
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const { user, loading: authLoading } = useAuth();
  
  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // PDF state
  const [numPages, setNumPages] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pdfWidth, setPdfWidth] = useState(800);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // UI state
  const [copied, setCopied] = useState(false);
  const [isPresenter, setIsPresenter] = useState(false);
  
  // Scroll sync state
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isRemoteScrollRef = useRef(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const presenterIdRef = useRef<string | null>(null);
  const isPresenterRef = useRef(false);
  
  // Name prompt state
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  
  // Annotations state
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [annotationsOpen, setAnnotationsOpen] = useState(false);
  const [newAnnotation, setNewAnnotation] = useState("");
  const [addingAnnotation, setAddingAnnotation] = useState(false);
  
  // Members panel state
  const [membersOpen, setMembersOpen] = useState(false);
  const [transferringTo, setTransferringTo] = useState<string | null>(null);

  // Zoom state
  const [zoomLevel, setZoomLevel] = useState(1);
  const ZOOM_MIN = 0.5;
  const ZOOM_MAX = 2.5;
  const ZOOM_STEP = 0.25;

  // Offline/cache state
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [pdfCached, setPdfCached] = useState(false);
  const [cachedPdfUrl, setCachedPdfUrl] = useState<string | null>(null);

  // Voice chat state
  const [voiceChatActive, setVoiceChatActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [connectedPeers, setConnectedPeers] = useState<string[]>([]);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Redirect if not logged in
  useEffect(() => {
    if (!user && !authLoading) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  // Fetch room data
  useEffect(() => {
    if (!user || !roomId) return;

    const fetchRoom = async () => {
      setLoading(true);
      try {
        // Get room
        const { data: roomData, error: roomError } = await supabase
          .from("rooms")
          .select("*")
          .eq("id", roomId)
          .single();

        if (roomError) throw roomError;
        if (!roomData) throw new Error("Room not found");

        setRoom(roomData);
        setCurrentPage(roomData.current_page || 1);
        setIsPresenter(roomData.current_presenter_id === user.id);
        // Update refs for scroll sync to avoid stale closures
        presenterIdRef.current = roomData.current_presenter_id;
        isPresenterRef.current = roomData.current_presenter_id === user.id;

        // Check if user has a profile with display name
        const { data: profile } = await supabase
          .from("profiles")
          .select("display_name")
          .eq("user_id", user.id)
          .single();

        // Ensure user is a member
        const { data: membership } = await supabase
          .from("room_members")
          .select("id")
          .eq("room_id", roomId)
          .eq("user_id", user.id)
          .single();

        if (!membership && roomData.creator_id !== user.id) {
          // Check if user needs to set display name before joining
          if (!profile?.display_name) {
            setShowNamePrompt(true);
            setLoading(false);
            return;
          }
          
          // Auto-join the room
          await supabase.from("room_members").insert({
            room_id: roomId,
            user_id: user.id,
          });
        }

        // Get members with their profiles (using left join pattern)
        const { data: membersData } = await supabase
          .from("room_members")
          .select("id, user_id")
          .eq("room_id", roomId);

        // Fetch profiles for all members
        const memberUserIds = membersData?.map(m => m.user_id) || [];
        const { data: memberProfiles } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", memberUserIds);

        const profileMap = new Map(memberProfiles?.map(p => [p.user_id, p.display_name]) || []);

        const formattedMembers = membersData?.map(m => ({
          id: m.id,
          user_id: m.user_id,
          display_name: profileMap.get(m.user_id) || null,
        })) || [];

        // Add creator if not in members
        if (!formattedMembers.find(m => m.user_id === roomData.creator_id)) {
          const { data: creatorProfile } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", roomData.creator_id)
            .single();
          
          formattedMembers.unshift({
            id: "creator",
            user_id: roomData.creator_id,
            display_name: creatorProfile?.display_name || "Room Creator",
          });
        }

        setMembers(formattedMembers);

        // Get messages
        const { data: messagesData } = await supabase
          .from("messages")
          .select("id, content, created_at, user_id")
          .eq("room_id", roomId)
          .order("created_at", { ascending: true });

        // Fetch profiles for message authors
        const messageUserIds = [...new Set(messagesData?.map(m => m.user_id) || [])];
        const { data: messageProfiles } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", messageUserIds);

        const messageProfileMap = new Map(messageProfiles?.map(p => [p.user_id, p.display_name]) || []);

        const formattedMessages = messagesData?.map(m => ({
          id: m.id,
          content: m.content,
          created_at: m.created_at,
          user_id: m.user_id,
          display_name: messageProfileMap.get(m.user_id) || null,
        })) || [];

        setMessages(formattedMessages);

        // Get annotations
        const { data: annotationsData } = await supabase
          .from("page_annotations")
          .select("id, page_number, content, annotation_type, color, created_at, user_id")
          .eq("room_id", roomId)
          .order("created_at", { ascending: true });

        // Fetch profiles for annotation authors
        const annotationUserIds = [...new Set(annotationsData?.map(a => a.user_id) || [])];
        const { data: annotationProfiles } = await supabase
          .from("profiles")
          .select("user_id, display_name")
          .in("user_id", annotationUserIds);

        const annotationProfileMap = new Map(annotationProfiles?.map(p => [p.user_id, p.display_name]) || []);

        const formattedAnnotations = annotationsData?.map(a => ({
          id: a.id,
          page_number: a.page_number,
          content: a.content,
          annotation_type: a.annotation_type,
          color: a.color,
          created_at: a.created_at,
          user_id: a.user_id,
          display_name: annotationProfileMap.get(a.user_id) || null,
        })) || [];

        setAnnotations(formattedAnnotations);
      } catch (err) {
        console.error("Error fetching room:", err);
        setError("Failed to load room. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchRoom();
  }, [user, roomId, navigate]);

  // Subscribe to realtime updates
  useEffect(() => {
    if (!roomId || !user) return;

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        (payload) => {
          const newRoom = payload.new as Room;
          setRoom(newRoom);
          if (newRoom.current_presenter_id !== user?.id) {
            setCurrentPage(newRoom.current_page);
          }
          setIsPresenter(newRoom.current_presenter_id === user?.id);
          // Update refs for scroll sync to avoid stale closures
          presenterIdRef.current = newRoom.current_presenter_id;
          isPresenterRef.current = newRoom.current_presenter_id === user?.id;
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${roomId}` },
        async (payload) => {
          const newMsg = payload.new as any;
          // Fetch profile for the message
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", newMsg.user_id)
            .single();
          
          setMessages(prev => [...prev, {
            id: newMsg.id,
            content: newMsg.content,
            created_at: newMsg.created_at,
            user_id: newMsg.user_id,
            display_name: profile?.display_name,
          }]);
        }
      )
      .on(
        "broadcast",
        { event: "scroll" },
        (payload) => {
          // Only sync scroll if we're not the presenter and the message is from the presenter
          const presenterIsScrolling = payload.payload.senderId === presenterIdRef.current;
          const weAreNotPresenter = payload.payload.senderId !== user?.id;
          
          if (presenterIsScrolling && weAreNotPresenter && containerRef.current) {
            isRemoteScrollRef.current = true;
            // Use scroll percentage for cross-device compatibility
            const scrollHeight = containerRef.current.scrollHeight - containerRef.current.clientHeight;
            const targetScrollTop = (payload.payload.scrollPercent / 100) * scrollHeight;
            containerRef.current.scrollTop = targetScrollTop;
            setTimeout(() => {
              isRemoteScrollRef.current = false;
            }, 150);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "page_annotations", filter: `room_id=eq.${roomId}` },
        async (payload) => {
          const newAnnotation = payload.new as any;
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", newAnnotation.user_id)
            .single();
          
          setAnnotations(prev => [...prev, {
            id: newAnnotation.id,
            page_number: newAnnotation.page_number,
            content: newAnnotation.content,
            annotation_type: newAnnotation.annotation_type,
            color: newAnnotation.color,
            created_at: newAnnotation.created_at,
            user_id: newAnnotation.user_id,
            display_name: profile?.display_name,
          }]);
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "page_annotations", filter: `room_id=eq.${roomId}` },
        (payload) => {
          const deletedId = payload.old.id;
          setAnnotations(prev => prev.filter(a => a.id !== deletedId));
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "room_members", filter: `room_id=eq.${roomId}` },
        async (payload) => {
          const newMember = payload.new as any;
          // Fetch profile for the new member
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name")
            .eq("user_id", newMember.user_id)
            .single();
          
          setMembers(prev => {
            // Check if member already exists
            if (prev.some(m => m.user_id === newMember.user_id)) return prev;
            return [...prev, {
              id: newMember.id,
              user_id: newMember.user_id,
              display_name: profile?.display_name || null,
            }];
          });
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, user?.id]);

  // Handle scroll sync - use refs to avoid stale closures
  const handleScroll = useCallback(() => {
    // Use ref instead of state to avoid stale closure
    if (!isPresenterRef.current || isRemoteScrollRef.current || !containerRef.current || !channelRef.current) return;
    
    // Debounce scroll events
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    scrollTimeoutRef.current = setTimeout(() => {
      if (containerRef.current && channelRef.current) {
        // Calculate scroll percentage for cross-device compatibility
        const scrollHeight = containerRef.current.scrollHeight - containerRef.current.clientHeight;
        const scrollPercent = scrollHeight > 0 ? (containerRef.current.scrollTop / scrollHeight) * 100 : 0;
        
        channelRef.current.send({
          type: "broadcast",
          event: "scroll",
          payload: {
            scrollPercent,
            senderId: user?.id,
          },
        });
      }
    }, 50); // 50ms debounce for smooth sync
  }, [user?.id]); // Only depends on user?.id now, not isPresenter

  // Attach scroll listener
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  // Scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Update PDF width on resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth - 48;
        setPdfWidth(Math.min(width, 1000));
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Keyboard shortcuts for page navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        if (isPresenter && currentPage > 1) {
          changePage(currentPage - 1);
        }
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        if (isPresenter && numPages && currentPage < numPages) {
          changePage(currentPage + 1);
        }
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        resetZoom();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPresenter, currentPage, numPages]);

  // Online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Cache PDF for offline viewing
  useEffect(() => {
    if (!room?.pdf_url) return;

    const cachePdf = async () => {
      try {
        // Check if already cached
        const cacheKey = `pdf_cache_${room.id}`;
        const cached = localStorage.getItem(cacheKey);
        
        if (cached) {
          setPdfCached(true);
          return;
        }

        // Fetch and cache the PDF
        const response = await fetch(room.pdf_url!);
        const blob = await response.blob();
        
        // Store in IndexedDB for larger files
        const dbRequest = indexedDB.open("pdfCache", 1);
        
        dbRequest.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains("pdfs")) {
            db.createObjectStore("pdfs");
          }
        };

        dbRequest.onsuccess = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          const transaction = db.transaction(["pdfs"], "readwrite");
          const store = transaction.objectStore("pdfs");
          store.put(blob, room.id);
          localStorage.setItem(cacheKey, "true");
          setPdfCached(true);
        };
      } catch (err) {
        console.error("Error caching PDF:", err);
      }
    };

    cachePdf();
  }, [room?.pdf_url, room?.id]);

  // Load cached PDF when offline
  useEffect(() => {
    if (!isOffline || !room?.id) return;

    const loadCachedPdf = async () => {
      try {
        const dbRequest = indexedDB.open("pdfCache", 1);
        
        dbRequest.onsuccess = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          const transaction = db.transaction(["pdfs"], "readonly");
          const store = transaction.objectStore("pdfs");
          const getRequest = store.get(room.id);

          getRequest.onsuccess = () => {
            if (getRequest.result) {
              const url = URL.createObjectURL(getRequest.result);
              setCachedPdfUrl(url);
            }
          };
        };
      } catch (err) {
        console.error("Error loading cached PDF:", err);
      }
    };

    loadCachedPdf();

    return () => {
      if (cachedPdfUrl) {
        URL.revokeObjectURL(cachedPdfUrl);
      }
    };
  }, [isOffline, room?.id]);

  // Cleanup voice chat on unmount
  useEffect(() => {
    return () => {
      cleanupVoiceChat();
    };
  }, []);

  // Zoom functions
  const zoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + ZOOM_STEP, ZOOM_MAX));
  };

  const zoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - ZOOM_STEP, ZOOM_MIN));
  };

  const resetZoom = () => {
    setZoomLevel(1);
  };

  // Export annotations function
  const exportAnnotations = () => {
    if (annotations.length === 0) return;

    const roomName = room?.name || "room";
    const pdfName = room?.pdf_name || "document";
    
    // Group annotations by page
    const annotationsByPage = annotations.reduce((acc, ann) => {
      if (!acc[ann.page_number]) acc[ann.page_number] = [];
      acc[ann.page_number].push(ann);
      return acc;
    }, {} as Record<number, Annotation[]>);

    let content = `Annotations for "${pdfName}" in room "${roomName}"\n`;
    content += `Exported on ${new Date().toLocaleString()}\n`;
    content += `${"=".repeat(50)}\n\n`;

    Object.entries(annotationsByPage)
      .sort(([a], [b]) => Number(a) - Number(b))
      .forEach(([page, pageAnnotations]) => {
        content += `Page ${page}\n`;
        content += `${"-".repeat(30)}\n`;
        pageAnnotations.forEach((ann) => {
          const author = ann.display_name || "Anonymous";
          const date = new Date(ann.created_at).toLocaleString();
          content += `[${author}] (${date}):\n`;
          content += `  ${ann.content}\n\n`;
        });
        content += "\n";
      });

    // Download as text file
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `annotations_${pdfName.replace(/\.[^/.]+$/, "")}_${new Date().toISOString().split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Voice chat functions
  const startVoiceChat = async () => {
    try {
      // Get local audio stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setVoiceChatActive(true);

      // Join voice chat channel
      const voiceChannel = supabase.channel(`voice:${roomId}`, {
        config: { broadcast: { self: false } },
      });

      voiceChannel
        .on("broadcast", { event: "voice_join" }, async ({ payload }) => {
          if (payload.userId !== user?.id) {
            await createPeerConnection(payload.userId, true);
          }
        })
        .on("broadcast", { event: "voice_offer" }, async ({ payload }) => {
          if (payload.targetId === user?.id) {
            await handleOffer(payload.senderId, payload.offer);
          }
        })
        .on("broadcast", { event: "voice_answer" }, async ({ payload }) => {
          if (payload.targetId === user?.id) {
            await handleAnswer(payload.senderId, payload.answer);
          }
        })
        .on("broadcast", { event: "voice_ice" }, async ({ payload }) => {
          if (payload.targetId === user?.id) {
            await handleIceCandidate(payload.senderId, payload.candidate);
          }
        })
        .on("broadcast", { event: "voice_leave" }, ({ payload }) => {
          removePeer(payload.userId);
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            // Announce joining voice chat
            voiceChannel.send({
              type: "broadcast",
              event: "voice_join",
              payload: { userId: user?.id },
            });
          }
        });

      channelRef.current = voiceChannel;
    } catch (err) {
      console.error("Error starting voice chat:", err);
      alert("Could not access microphone. Please check permissions.");
    }
  };

  const createPeerConnection = async (peerId: string, createOffer: boolean) => {
    const config: RTCConfiguration = {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    };

    const pc = new RTCPeerConnection(config);
    peerConnectionsRef.current.set(peerId, pc);

    // Add local stream tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    // Handle incoming audio
    pc.ontrack = (event) => {
      const audio = new Audio();
      audio.srcObject = event.streams[0];
      audio.autoplay = true;
      audioElementsRef.current.set(peerId, audio);
      setConnectedPeers((prev) => [...prev.filter((id) => id !== peerId), peerId]);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && channelRef.current) {
        channelRef.current.send({
          type: "broadcast",
          event: "voice_ice",
          payload: {
            senderId: user?.id,
            targetId: peerId,
            candidate: event.candidate,
          },
        });
      }
    };

    if (createOffer) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      channelRef.current?.send({
        type: "broadcast",
        event: "voice_offer",
        payload: {
          senderId: user?.id,
          targetId: peerId,
          offer: offer,
        },
      });
    }

    return pc;
  };

  const handleOffer = async (senderId: string, offer: RTCSessionDescriptionInit) => {
    const pc = await createPeerConnection(senderId, false);
    await pc.setRemoteDescription(offer);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    channelRef.current?.send({
      type: "broadcast",
      event: "voice_answer",
      payload: {
        senderId: user?.id,
        targetId: senderId,
        answer: answer,
      },
    });
  };

  const handleAnswer = async (senderId: string, answer: RTCSessionDescriptionInit) => {
    const pc = peerConnectionsRef.current.get(senderId);
    if (pc) {
      await pc.setRemoteDescription(answer);
    }
  };

  const handleIceCandidate = async (senderId: string, candidate: RTCIceCandidateInit) => {
    const pc = peerConnectionsRef.current.get(senderId);
    if (pc) {
      await pc.addIceCandidate(candidate);
    }
  };

  const removePeer = (peerId: string) => {
    const pc = peerConnectionsRef.current.get(peerId);
    if (pc) {
      pc.close();
      peerConnectionsRef.current.delete(peerId);
    }

    const audio = audioElementsRef.current.get(peerId);
    if (audio) {
      audio.srcObject = null;
      audioElementsRef.current.delete(peerId);
    }

    setConnectedPeers((prev) => prev.filter((id) => id !== peerId));
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = isMuted;
      });
      setIsMuted(!isMuted);
    }
  };

  const stopVoiceChat = () => {
    cleanupVoiceChat();
    setVoiceChatActive(false);
    setConnectedPeers([]);
    setIsMuted(false);

    // Announce leaving
    channelRef.current?.send({
      type: "broadcast",
      event: "voice_leave",
      payload: { userId: user?.id },
    });
  };

  const cleanupVoiceChat = () => {
    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // Close all peer connections
    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();

    // Remove all audio elements
    audioElementsRef.current.forEach((audio) => {
      audio.srcObject = null;
    });
    audioElementsRef.current.clear();
  };

  const handleDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    if (room && room.total_pages !== numPages) {
      supabase.from("rooms").update({ total_pages: numPages }).eq("id", room.id);
    }
  };

  const changePage = async (newPage: number) => {
    if (!room || !isPresenter) return;
    if (newPage < 1 || (numPages && newPage > numPages)) return;
    
    setCurrentPage(newPage);
    await supabase
      .from("rooms")
      .update({ current_page: newPage })
      .eq("id", room.id);
  };

  const copyInviteCode = () => {
    if (!room) return;
    navigator.clipboard.writeText(room.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !user || !roomId) return;
    
    setSendingMessage(true);
    try {
      await supabase.from("messages").insert({
        room_id: roomId,
        user_id: user.id,
        content: newMessage.trim(),
      });
      setNewMessage("");
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setSendingMessage(false);
    }
  };

  const handleSaveNameAndJoin = async () => {
    if (!displayName.trim() || !user || !roomId) return;
    
    setSavingName(true);
    try {
      // Save display name
      await supabase.from("profiles").upsert({
        user_id: user.id,
        display_name: displayName.trim(),
      }, { onConflict: 'user_id' });

      // Join the room
      await supabase.from("room_members").insert({
        room_id: roomId,
        user_id: user.id,
      });

      setShowNamePrompt(false);
      // Reload to refresh the data
      window.location.reload();
    } catch (err) {
      console.error("Error saving name:", err);
    } finally {
      setSavingName(false);
    }
  };

  const addAnnotation = async () => {
    if (!newAnnotation.trim() || !user || !roomId) return;
    
    setAddingAnnotation(true);
    try {
      await supabase.from("page_annotations").insert({
        room_id: roomId,
        user_id: user.id,
        page_number: currentPage,
        content: newAnnotation.trim(),
        annotation_type: "comment",
      });
      setNewAnnotation("");
    } catch (err) {
      console.error("Error adding annotation:", err);
    } finally {
      setAddingAnnotation(false);
    }
  };

  const deleteAnnotation = async (annotationId: string) => {
    try {
      await supabase.from("page_annotations").delete().eq("id", annotationId);
    } catch (err) {
      console.error("Error deleting annotation:", err);
    }
  };

  const transferPresenter = async (newPresenterId: string) => {
    if (!room || room.creator_id !== user?.id) return;
    
    setTransferringTo(newPresenterId);
    try {
      await supabase
        .from("rooms")
        .update({ current_presenter_id: newPresenterId })
        .eq("id", room.id);
    } catch (err) {
      console.error("Error transferring presenter:", err);
    } finally {
      setTransferringTo(null);
    }
  };

  // Get annotations for current page
  const currentPageAnnotations = annotations.filter(a => a.page_number === currentPage);
  const totalAnnotationsCount = annotations.length;
  const isRoomCreator = room?.creator_id === user?.id;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-destructive mb-4">{error || "Room not found"}</p>
          <Link to="/dashboard">
            <Button>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    );
  }

  const presenterName = members.find(m => m.user_id === room.current_presenter_id)?.display_name || "Unknown";

  return (
    <div className="h-screen flex flex-col bg-background-soft">
      {/* Header */}
      <header className="bg-background border-b border-border shrink-0">
        <div className="container mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
              <Link 
                to="/dashboard" 
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="min-w-0">
                <h1 className="font-serif text-base sm:text-lg font-medium text-foreground truncate">{room.name}</h1>
                {room.pdf_name && (
                  <p className="text-xs text-muted-foreground truncate max-w-[120px] sm:max-w-none">{room.pdf_name}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-3 shrink-0">
              {/* Presenter indicator */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-sm">
                <div className={`w-2 h-2 rounded-full ${isPresenter ? "bg-primary animate-pulse-soft" : "bg-muted-foreground"}`} />
                <span className="text-muted-foreground">
                  {isPresenter ? "You're presenting" : `Following ${presenterName}`}
                </span>
              </div>

              {/* Invite code */}
              <Button variant="outline" size="sm" onClick={copyInviteCode} className="hidden sm:flex">
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {room.invite_code}
              </Button>
              <Button variant="outline" size="icon" onClick={copyInviteCode} className="sm:hidden" title={room.invite_code}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>

              {/* Members */}
              <Button 
                variant={membersOpen ? "default" : "ghost"} 
                size="icon" 
                className="relative"
                onClick={() => {
                  setMembersOpen(!membersOpen);
                  if (!membersOpen) {
                    setChatOpen(false);
                    setAnnotationsOpen(false);
                  }
                }}
              >
                <Users className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                  {members.length}
                </span>
              </Button>

              {/* Annotations toggle */}
              <Button 
                variant={annotationsOpen ? "default" : "ghost"} 
                size="icon"
                onClick={() => {
                  setAnnotationsOpen(!annotationsOpen);
                  if (!annotationsOpen) {
                    setChatOpen(false);
                    setMembersOpen(false);
                  }
                }}
                className="relative"
              >
                <MessageSquare className="w-5 h-5" />
                {totalAnnotationsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-yellow-500 text-white text-xs flex items-center justify-center">
                    {totalAnnotationsCount}
                  </span>
                )}
              </Button>

              {/* Chat toggle */}
              <Button 
                variant={chatOpen ? "default" : "ghost"} 
                size="icon"
                onClick={() => {
                  setChatOpen(!chatOpen);
                  if (!chatOpen) {
                    setAnnotationsOpen(false);
                    setMembersOpen(false);
                  }
                }}
              >
                <MessageCircle className="w-5 h-5" />
              </Button>

              {/* Voice chat controls */}
              {voiceChatActive ? (
                <div className="flex items-center gap-1">
                  <Button
                    variant={isMuted ? "destructive" : "default"}
                    size="icon"
                    onClick={toggleMute}
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={stopVoiceChat}
                    title="Leave voice chat"
                  >
                    <PhoneOff className="w-5 h-5" />
                  </Button>
                  {connectedPeers.length > 0 && (
                    <span className="text-xs text-muted-foreground ml-1">
                      {connectedPeers.length} connected
                    </span>
                  )}
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={startVoiceChat}
                  title="Join voice chat"
                >
                  <Phone className="w-5 h-5" />
                </Button>
              )}

              {/* Offline/Online indicator */}
              <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                isOffline ? "bg-red-100 text-red-700" : pdfCached ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
              }`}>
                {isOffline ? (
                  <>
                    <WifiOff className="w-3 h-3" />
                    <span>Offline</span>
                  </>
                ) : pdfCached ? (
                  <>
                    <Wifi className="w-3 h-3" />
                    <span>Cached</span>
                  </>
                ) : (
                  <>
                    <Wifi className="w-3 h-3" />
                    <span>Online</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Reading Progress Bar */}
      {numPages && (
        <div className="bg-background border-b border-border px-6 py-2">
          <div className="container mx-auto flex items-center gap-4">
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              Progress: {Math.round((currentPage / numPages) * 100)}%
            </span>
            <Progress value={(currentPage / numPages) * 100} className="flex-1 h-2" />
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              {currentPage} / {numPages} pages
            </span>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* PDF Viewer */}
        <div ref={containerRef} className="flex-1 overflow-auto p-6">
          {room.pdf_url || cachedPdfUrl ? (
            <div className="flex flex-col items-center">
              <Document
                file={isOffline && cachedPdfUrl ? cachedPdfUrl : room.pdf_url}
                onLoadSuccess={handleDocumentLoadSuccess}
                loading={
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                }
                error={
                  <div className="text-center py-20">
                    <p className="text-destructive">Failed to load PDF</p>
                    {isOffline && !cachedPdfUrl && (
                      <p className="text-sm text-muted-foreground mt-2">
                        PDF not cached. Go online to view.
                      </p>
                    )}
                  </div>
                }
              >
                <Page
                  pageNumber={currentPage}
                  width={pdfWidth * zoomLevel}
                  className="shadow-elegant rounded-lg overflow-hidden transition-transform"
                />
              </Document>

              {/* Page and Zoom controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 mt-6 p-2 rounded-2xl sm:rounded-full bg-background border border-border shadow-card">
                {/* Zoom controls */}
                <div className="flex items-center gap-1 px-2 sm:pr-2 sm:border-r border-border">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={zoomOut}
                    disabled={zoomLevel <= ZOOM_MIN}
                    title="Zoom out (-)"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </Button>
                  <span className="text-xs text-muted-foreground min-w-[40px] text-center hidden sm:inline">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={zoomIn}
                    disabled={zoomLevel >= ZOOM_MAX}
                    title="Zoom in (+)"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={resetZoom}
                    title="Reset zoom (0)"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </div>

                {/* Page navigation */}
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => changePage(currentPage - 1)}
                    disabled={currentPage <= 1 || !isPresenter}
                    title="Previous page (←)"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <span className="text-xs sm:text-sm text-muted-foreground min-w-[60px] sm:min-w-[80px] text-center">
                    {currentPage}/{numPages || "..."}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => changePage(currentPage + 1)}
                    disabled={(numPages !== null && currentPage >= numPages) || !isPresenter}
                    title="Next page (→)"
                    className="h-8 w-8 sm:h-9 sm:w-9"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-serif text-xl font-medium text-foreground mb-2">
                  No PDF uploaded yet
                </h3>
                <p className="text-muted-foreground">
                  The room creator hasn't uploaded a document.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Members sidebar */}
        {membersOpen && (
          <div className="fixed inset-0 z-50 md:static md:inset-auto md:z-auto w-full md:w-80 border-l border-border bg-background flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="font-medium text-foreground">Members</h2>
                <p className="text-xs text-muted-foreground">{members.length} participant{members.length !== 1 ? 's' : ''}</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setMembersOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Members list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {members.map((member) => {
                const isMemberPresenter = member.user_id === room.current_presenter_id;
                const isMemberCreator = member.user_id === room.creator_id;
                const isCurrentUser = member.user_id === user?.id;
                
                return (
                  <div
                    key={member.id}
                    className={`p-3 rounded-lg border ${
                      isMemberPresenter 
                        ? 'bg-primary/5 border-primary/20' 
                        : 'bg-secondary/50 border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isMemberPresenter ? 'bg-primary text-primary-foreground' : 'bg-secondary'
                        }`}>
                          {isMemberCreator ? (
                            <Crown className="w-4 h-4" />
                          ) : (
                            <UserIcon className="w-4 h-4 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {member.display_name || 'Anonymous'}
                            {isCurrentUser && <span className="text-muted-foreground"> (You)</span>}
                          </p>
                          <div className="flex items-center gap-2">
                            {isMemberCreator && (
                              <span className="text-xs text-primary">Owner</span>
                            )}
                            {isMemberPresenter && (
                              <span className="text-xs text-primary">Presenting</span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Transfer presenter button - only show if current user is room creator */}
                      {isRoomCreator && !isMemberPresenter && !isCurrentUser && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => transferPresenter(member.user_id)}
                          disabled={transferringTo === member.user_id}
                        >
                          {transferringTo === member.user_id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            'Make Presenter'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {isRoomCreator && (
              <div className="p-4 border-t border-border">
                <p className="text-xs text-muted-foreground text-center">
                  As room owner, you can transfer presenter control to any member.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Annotations sidebar */}
        {annotationsOpen && (
          <div className="fixed inset-0 z-50 md:static md:inset-auto md:z-auto w-full md:w-80 border-l border-border bg-background flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="font-medium text-foreground">Page Notes</h2>
                <p className="text-xs text-muted-foreground">Page {currentPage} ({totalAnnotationsCount} total)</p>
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={exportAnnotations}
                  disabled={annotations.length === 0}
                  title="Export all annotations"
                >
                  <Download className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setAnnotationsOpen(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Annotations list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {currentPageAnnotations.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No notes on this page yet. Add a comment!
                </p>
              ) : (
                currentPageAnnotations.map((annotation) => (
                  <div
                    key={annotation.id}
                    className="p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-yellow-200 dark:bg-yellow-800 flex items-center justify-center">
                          <UserIcon className="w-3 h-3 text-yellow-700 dark:text-yellow-300" />
                        </div>
                        <div>
                          <span className="text-xs font-medium text-foreground">
                            {annotation.user_id === user?.id ? "You" : annotation.display_name || "Anonymous"}
                          </span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {formatDistanceToNow(new Date(annotation.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                      {annotation.user_id === user?.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => deleteAnnotation(annotation.id)}
                        >
                          <Trash2 className="w-3 h-3 text-muted-foreground hover:text-destructive" />
                        </Button>
                      )}
                    </div>
                    <p className="text-sm text-foreground">{annotation.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Add annotation input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  placeholder={`Add note to page ${currentPage}...`}
                  value={newAnnotation}
                  onChange={(e) => setNewAnnotation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && addAnnotation()}
                />
                <Button 
                  size="icon" 
                  onClick={addAnnotation}
                  disabled={addingAnnotation || !newAnnotation.trim()}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white"
                >
                  {addingAnnotation ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Chat sidebar */}
        {chatOpen && (
          <div className="fixed inset-0 z-50 md:static md:inset-auto md:z-auto w-full md:w-80 border-l border-border bg-background flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="font-medium text-foreground">Chat</h2>
              <Button variant="ghost" size="icon" onClick={() => setChatOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No messages yet. Start the conversation!
                </p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`${
                      msg.user_id === user?.id ? "ml-6" : "mr-6"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center">
                        <UserIcon className="w-3 h-3 text-muted-foreground" />
                      </div>
                      <span className="text-xs font-medium text-foreground">
                        {msg.user_id === user?.id ? "You" : msg.display_name || "Anonymous"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    <p className={`text-sm p-3 rounded-lg ${
                      msg.user_id === user?.id 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-secondary text-foreground"
                    }`}>
                      {msg.content}
                    </p>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                />
                <Button 
                  size="icon" 
                  onClick={sendMessage}
                  disabled={sendingMessage || !newMessage.trim()}
                >
                  {sendingMessage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Name Prompt Dialog */}
      <Dialog open={showNamePrompt} onOpenChange={(open) => !open && navigate("/dashboard")}>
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
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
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
            <Button variant="outline" onClick={() => navigate("/dashboard")}>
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

export default ReadingRoom;
