import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DocumentUpload } from "@/components/document-upload";
import { ChatInterface } from "@/components/chat-interface";
import { ChallengeMode } from "@/components/challenge-mode";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, HelpCircle, Settings, Search, Puzzle, Quote } from "lucide-react";
import type { Document } from "@shared/schema";

export default function Home() {
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  const { data: documents } = useQuery<Document[]>({
    queryKey: ['/api/documents'],
  });

  // Use the most recently uploaded document if none is selected
  const currentDocument = selectedDocument || (documents && documents[0]) || null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Brain className="text-white h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Smart Research Assistant</h1>
                <p className="text-sm text-gray-500">AI-Powered Document Analysis</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-gray-500 hover:text-gray-700">
                <HelpCircle className="h-5 w-5" />
              </button>
              <button className="text-gray-500 hover:text-gray-700">
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Document Upload Section */}
          <div className="lg:col-span-1">
            <DocumentUpload
              currentDocument={currentDocument}
              onDocumentUploaded={setSelectedDocument}
            />
          </div>

          {/* Interaction Panel */}
          <div className="lg:col-span-2">
            {currentDocument ? (
              <Card>
                <Tabs defaultValue="ask" className="w-full">
                  <div className="border-b border-gray-200">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="ask" className="flex items-center">
                        <HelpCircle className="mr-2 h-4 w-4" />
                        Ask Anything
                      </TabsTrigger>
                      <TabsTrigger value="challenge" className="flex items-center">
                        <Puzzle className="mr-2 h-4 w-4" />
                        Challenge Me
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  
                  <TabsContent value="ask" className="m-0">
                    <ChatInterface documentId={currentDocument.id} />
                  </TabsContent>
                  
                  <TabsContent value="challenge" className="m-0">
                    <ChallengeMode documentId={currentDocument.id} />
                  </TabsContent>
                </Tabs>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-12 text-center">
                  <Brain className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No Document Selected
                  </h3>
                  <p className="text-gray-500">
                    Upload a PDF or TXT document to start analyzing and asking questions.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Feature Cards */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Search className="text-primary h-6 w-6" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Deep Comprehension</h3>
              <p className="text-sm text-gray-600">
                AI understands context and provides intelligent answers beyond keyword matching.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Brain className="text-orange-500 h-6 w-6" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Logic-Based Questions</h3>
              <p className="text-sm text-gray-600">
                Automatically generated questions to test your understanding and reasoning skills.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Quote className="text-green-500 h-6 w-6" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">Source References</h3>
              <p className="text-sm text-gray-600">
                Every answer includes precise references to the original document sections.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
