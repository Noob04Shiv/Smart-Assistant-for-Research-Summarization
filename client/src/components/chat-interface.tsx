import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Send, Bot, User, Clock, CheckCircle, Quote, 
  ImageIcon, Mic, Video, Play, Square 
} from "lucide-react";
import type { Message, Conversation } from "@shared/schema";

interface ChatInterfaceProps {
  documentId: number;
}

type MediaType = 'image' | 'audio' | 'video' | null;

export function ChatInterface({ documentId }: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: conversation } = useQuery<Conversation | null>({
    queryKey: ['/api/documents', documentId, 'conversation', 'ask'],
    queryFn: () => fetch(`/api/documents/${documentId}/conversation/ask`).then(res => res.ok ? res.json() : null),
    enabled: !!documentId,
  });

  // Handle audio playback
  useEffect(() => {
    if (!audioRef.current && typeof Audio !== 'undefined') {
      audioRef.current = new Audio();
      audioRef.current.onended = () => setIsPlayingAudio(false);
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      const audioChunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunks, { type: 'audio/wav' });
        setAudioBlob(blob);
        setMediaType('audio');
        // Stop all tracks in the stream
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      toast({
        title: "Microphone access failed",
        description: "Please allow microphone access to record audio",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playAudioResponse = (audioData: string) => {
    if (audioRef.current) {
      audioRef.current.src = `data:audio/wav;base64,${audioData}`;
      audioRef.current.play()
        .then(() => setIsPlayingAudio(true))
        .catch(error => {
          console.error("Audio playback failed:", error);
          toast({
            title: "Audio playback failed",
            description: "Could not play the audio response",
            variant: "destructive",
          });
        });
    }
  };

  const stopAudioPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingAudio(false);
    }
  };

  const askMutation = useMutation({
    mutationFn: async (question: string) => {
      const formData = new FormData();
      formData.append("question", question);
      
      // Add appropriate media file based on type
      if (mediaType === 'image' && mediaFile) {
        formData.append("image", mediaFile);
      } else if (mediaType === 'audio' && audioBlob) {
        formData.append("audio", audioBlob);
      } else if (mediaType === 'video' && mediaFile) {
        formData.append("video", mediaFile);
      }

      const response = await fetch(`/api/documents/${documentId}/ask`, {
        method: "POST",
        body: formData,
      });
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/documents', documentId, 'conversation', 'ask'] 
      });
      setInputValue("");
      setMediaFile(null);
      setAudioBlob(null);
      setMediaType(null);
      
      // If response includes audio, play it
      if (data.audioResponse) {
        playAudioResponse(data.audioResponse);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() && !mediaFile && !audioBlob) return;
    askMutation.mutate(inputValue.trim());
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>, type: MediaType) => {
    const file = e.target.files?.[0] || null;
    setMediaFile(file);
    setMediaType(type);
    setAudioBlob(null); // Clear audio if switching to another media type
  };

  const clearMedia = () => {
    setMediaFile(null);
    setAudioBlob(null);
    setMediaType(null);
    if (isRecording) stopRecording();
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages]);

  const messages = conversation?.messages || [];

  return (
    <Card className="h-96 flex flex-col">
      <CardContent className="flex-1 flex flex-col p-0">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="text-white h-4 w-4" />
              </div>
              <div className="bg-gray-100 rounded-lg p-3 max-w-md">
                <p className="text-sm text-gray-800">
                  Hello! I'm Qwen2.5-Omni, a multimodal AI. I can understand text, images, audio, and video. 
                  Ask me anything about your document or upload media for analysis.
                </p>
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex items-start space-x-3 ${
                message.role === 'user' ? 'justify-end' : ''
              }`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="text-white h-4 w-4" />
                </div>
              )}

              <div
                className={`rounded-lg p-3 max-w-2xl ${
                  message.role === 'user'
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <p className="text-sm">{message.content}</p>
                
                {/* Audio response controls */}
                {message.audioResponse && (
                  <div className="mt-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={isPlayingAudio ? stopAudioPlayback : () => playAudioResponse(message.audioResponse)}
                    >
                      {isPlayingAudio ? (
                        <Square className="h-4 w-4 mr-1" />
                      ) : (
                        <Play className="h-4 w-4 mr-1" />
                      )}
                      {isPlayingAudio ? 'Stop Audio' : 'Play Response'}
                    </Button>
                  </div>
                )}
                
                {message.references && message.references.length > 0 && (
                  <div className="border-t border-gray-200 pt-2 mt-3">
                    {message.references.map((ref, index) => (
                      <p key={index} className="text-xs text-gray-500">
                        <Quote className="inline h-3 w-3 mr-1" />
                        Referenced from: {ref.section} - "{ref.quote.substring(0, 100)}..."
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {message.role === 'user' && (
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="text-gray-600 h-4 w-4" />
                </div>
              )}
            </div>
          ))}

          {askMutation.isPending && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="text-white h-4 w-4" />
              </div>
              <div className="bg-gray-100 rounded-lg p-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="border-t border-gray-200 p-4">
          {/* Media preview */}
          {(mediaFile || audioBlob) && (
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center">
                <span className="text-xs text-gray-500 mr-2">
                  {mediaType === 'image' && <ImageIcon className="h-4 w-4 inline mr-1" />}
                  {mediaType === 'audio' && <Mic className="h-4 w-4 inline mr-1" />}
                  {mediaType === 'video' && <Video className="h-4 w-4 inline mr-1" />}
                  {mediaType}: {mediaFile?.name || 'Audio recording'}
                </span>
              </div>
              <Button variant="ghost" size="sm" onClick={clearMedia} className="h-6 px-2">
                Remove
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex space-x-2 items-center">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about your document or upload media..."
              className="flex-1"
              disabled={askMutation.isPending}
            />
            
            {/* Media input buttons */}
            <label className="cursor-pointer p-2 rounded hover:bg-gray-100">
              <ImageIcon className="h-4 w-4 text-gray-500" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleMediaUpload(e, 'image')}
                disabled={askMutation.isPending}
                className="hidden"
              />
            </label>
            
            <label className="cursor-pointer p-2 rounded hover:bg-gray-100">
              <Video className="h-4 w-4 text-gray-500" />
              <input
                type="file"
                accept="video/*"
                onChange={(e) => handleMediaUpload(e, 'video')}
                disabled={askMutation.isPending}
                className="hidden"
              />
            </label>
            
            {isRecording ? (
              <Button 
                type="button" 
                variant="destructive" 
                size="icon" 
                onClick={stopRecording}
                className="h-10 w-10"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button 
                type="button" 
                variant="outline" 
                size="icon" 
                onClick={startRecording}
                disabled={askMutation.isPending}
                className="h-10 w-10"
              >
                <Mic className="h-4 w-4" />
              </Button>
            )}
            
            <Button
              type="submit"
              disabled={(!inputValue.trim() && !mediaFile && !audioBlob) || askMutation.isPending}
              className="flex items-center"
            >
              <Send className="mr-2 h-4 w-4" />
              Send
            </Button>
          </form>

          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-gray-500">Press Enter to send, Shift+Enter for new line</p>
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span>
                <Clock className="mr-1 h-3 w-3 inline" />
                Response time: ~3s
              </span>
              <span>
                <CheckCircle className="text-green-500 mr-1 h-3 w-3 inline" />
                Qwen2.5-Omni Ready
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}