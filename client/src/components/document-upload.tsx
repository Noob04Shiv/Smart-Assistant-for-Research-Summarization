import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FileUpload } from "@/components/ui/file-upload";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Upload, FileText, Clock } from "lucide-react";
import type { Document } from "@shared/schema";

interface DocumentUploadProps {
  onDocumentUploaded?: (document: Document) => void;
  currentDocument?: Document | null;
}

export function DocumentUpload({ onDocumentUploaded, currentDocument }: DocumentUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await apiRequest('POST', '/api/documents/upload', formData);
      return await response.json();
    },
    onSuccess: (document: Document) => {
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['/api/documents'] });
      onDocumentUploaded?.(document);
      toast({
        title: "Document uploaded successfully",
        description: `${document.originalName} has been processed and is ready for analysis.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    uploadMutation.mutate(file);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number) => {
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  };

  const estimateReadingTime = (wordCount: number) => {
    return Math.ceil(wordCount / 200); // Assuming 200 words per minute
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <Upload className="text-primary mr-2 h-5 w-5" />
            Document Upload
          </h2>
          
          <FileUpload
            onFileSelect={handleFileSelect}
            currentFile={selectedFile}
            onRemoveFile={handleRemoveFile}
            uploading={uploadMutation.isPending}
          />

          {currentDocument && !selectedFile && (
            <div className="mt-6">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="text-primary text-lg mr-3 h-5 w-5" />
                    <div>
                      <p className="font-medium text-gray-900">{currentDocument.originalName}</p>
                      <p className="text-sm text-gray-500">
                        {formatFileSize(currentDocument.fileSize)} • {currentDocument.wordCount.toLocaleString()} words
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: "100%" }} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Processing complete</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">{currentDocument.wordCount.toLocaleString()}</p>
                  <p className="text-sm text-gray-500">Words</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">{estimateReadingTime(currentDocument.wordCount)}</p>
                  <p className="text-sm text-gray-500">Min Read</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {currentDocument && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-medium text-gray-900">Document Preview</h3>
            </div>
            <div className="max-h-64 overflow-y-auto">
              <div className="text-sm text-gray-600 leading-relaxed">
                <p>{currentDocument.content.substring(0, 500)}...</p>
                {currentDocument.content.length > 500 && (
                  <p className="text-gray-400 mt-2">[Document continues...]</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
