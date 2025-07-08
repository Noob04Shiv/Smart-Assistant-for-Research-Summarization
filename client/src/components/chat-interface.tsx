import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Send, Bot, User, Clock, CheckCircle, Quote } from "lucide-react";
import type { Message, Conversation } from "@shared/schema";

interface ChatInterfaceProps {
  documentId: number;
}

export function ChatInterface({ documentId }: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: conversation } = useQuery<Conversation | null>({
    queryKey: ['/api/documents', documentId, 'conversation', 'ask'],
    queryFn: () => fetch(`/api/documents/${documentId}/conversation/ask`).then(res => res.ok ? res.json() : null),
    enabled: !!documentId,
  });

  const askMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest('POST', `/api/documents/${documentId}/ask`, { question });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/documents', documentId, 'conversation', 'ask'] 
      });
      setInputValue("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || askMutation.isPending) return;
    askMutation.mutate(inputValue.trim());
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages]);

  const messages = conversation?.messages || [];
  
  // Debug logging
  console.log('Conversation data:', conversation);
  console.log('Messages:', messages);
  console.log('Document ID:', documentId);

  return (
    <Card className="h-96 flex flex-col">
      <CardContent className="flex-1 flex flex-col p-0">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                <Bot className="text-white h-4 w-4" />
              </div>
              <div className="bg-gray-100 rounded-lg p-3 max-w-md">
                <p className="text-sm text-gray-800">
                  Hello! I've analyzed your document. Ask me anything about its content, and I'll provide detailed answers with references.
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

          {/* Typing Indicator */}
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

        {/* Input Area */}
        <div className="border-t border-gray-200 p-4">
          <form onSubmit={handleSubmit} className="flex space-x-3">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask anything about your document..."
              className="flex-1"
              disabled={askMutation.isPending}
            />
            <Button
              type="submit"
              disabled={!inputValue.trim() || askMutation.isPending}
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
                AI Ready
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
