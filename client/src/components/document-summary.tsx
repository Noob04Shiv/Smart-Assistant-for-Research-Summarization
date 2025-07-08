import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { FileText, Sparkles, Loader2 } from "lucide-react";
import type { Document } from "@shared/schema";

interface DocumentSummaryProps {
  document: Document;
}

export function DocumentSummary({ document }: DocumentSummaryProps) {
  const [summary, setSummary] = useState<string>("");
  const { toast } = useToast();

  const generateSummaryMutation = useMutation({
    mutationFn: async (documentId: number) => {
      const response = await apiRequest('POST', `/api/documents/${documentId}/summary`);
      return await response.json();
    },
    onSuccess: (data) => {
      setSummary(data.summary);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate summary",
        description: error.message,
        variant: "destructive",
      });
      // Fallback summary
      setSummary(generateFallbackSummary(document.content));
    },
  });

  const generateFallbackSummary = (content: string): string => {
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const firstSentences = sentences.slice(0, 3).join(". ");
    const words = firstSentences.split(" ");
    
    if (words.length > 150) {
      return words.slice(0, 150).join(" ") + "...";
    }
    
    return firstSentences + ".";
  };

  useEffect(() => {
    if (document && !summary) {
      generateSummaryMutation.mutate(document.id);
    }
  }, [document]);

  const getWordCount = (text: string) => text.split(/\s+/).filter(word => word.length > 0).length;

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium text-gray-900 flex items-center">
            <FileText className="mr-2 h-4 w-4" />
            Document Summary
          </h3>
          <div className="flex items-center text-xs text-gray-500">
            <Sparkles className="mr-1 h-3 w-3" />
            AI Generated
          </div>
        </div>
        
        {generateSummaryMutation.isPending ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary mr-2" />
            <span className="text-gray-600">Generating summary...</span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-3 rounded-lg">
              {summary || "Summary not available"}
            </div>
            
            {summary && (
              <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t border-gray-200">
                <span>{getWordCount(summary)} words in summary</span>
                <span>Original: {document.wordCount.toLocaleString()} words</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}