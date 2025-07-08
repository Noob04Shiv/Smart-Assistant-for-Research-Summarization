import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { cn } from "@/lib/utils";
import { Upload, File, X } from "lucide-react";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  accept?: Record<string, string[]>;
  maxSize?: number;
  className?: string;
  currentFile?: File | null;
  onRemoveFile?: () => void;
  uploading?: boolean;
}

export function FileUpload({
  onFileSelect,
  accept = {
    "application/pdf": [".pdf"],
    "text/plain": [".txt"]
  },
  maxSize = 10 * 1024 * 1024, // 10MB
  className,
  currentFile,
  onRemoveFile,
  uploading = false
}: FileUploadProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
    disabled: uploading
  });

  if (currentFile) {
    return (
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <File className={cn(
              "text-lg mr-3",
              currentFile.type === "application/pdf" ? "text-red-500" : "text-blue-500"
            )} />
            <div>
              <p className="font-medium text-gray-900">{currentFile.name}</p>
              <p className="text-sm text-gray-500">
                {(currentFile.size / 1024 / 1024).toFixed(1)} MB
              </p>
            </div>
          </div>
          {onRemoveFile && !uploading && (
            <button
              onClick={onRemoveFile}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {uploading && (
          <div className="mt-3">
            <div className="bg-gray-200 rounded-full h-2">
              <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: "60%" }} />
            </div>
            <p className="text-xs text-gray-500 mt-1">Processing document...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary transition-colors cursor-pointer",
        isDragActive && "border-primary bg-blue-50",
        uploading && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <input {...getInputProps()} />
      <Upload className="text-4xl text-gray-400 mb-4 mx-auto h-12 w-12" />
      <p className="text-gray-600 mb-2">
        {isDragActive ? "Drop your document here" : "Drag & drop your document here"}
      </p>
      <p className="text-sm text-gray-500 mb-4">or click to browse</p>
      <button 
        type="button"
        className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        disabled={uploading}
      >
        Choose File
      </button>
      <p className="text-xs text-gray-400 mt-3">Supports PDF and TXT files (max 10MB)</p>
    </div>
  );
}
