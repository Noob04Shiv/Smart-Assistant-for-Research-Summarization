import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Puzzle, Wand2, Book, CheckCircle, Quote } from "lucide-react";
import type { Challenge, Answer } from "@shared/schema";

interface ChallengeModeProps {
  documentId: number;
}

export function ChallengeMode({ documentId }: ChallengeModeProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: challenge } = useQuery<Challenge | null>({
    queryKey: ['/api/documents', documentId, 'challenge'],
    queryFn: () => fetch(`/api/documents/${documentId}/challenge`).then(res => res.ok ? res.json() : null),
    enabled: !!documentId,
  });

  const generateQuestionsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/documents/${documentId}/challenge`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/documents', documentId, 'challenge'] 
      });
      setAnswers({});
      toast({
        title: "Questions generated",
        description: "New challenge questions have been created based on your document.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to generate questions",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const submitAnswerMutation = useMutation({
    mutationFn: async ({ questionId, answer }: { questionId: string; answer: string }) => {
      const response = await apiRequest('POST', `/api/documents/${documentId}/challenge/answer`, {
        questionId,
        answer,
      });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ 
        queryKey: ['/api/documents', documentId, 'challenge'] 
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to submit answer",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitAnswer = (questionId: string) => {
    const answer = answers[questionId];
    if (!answer?.trim()) return;
    
    submitAnswerMutation.mutate({ questionId, answer: answer.trim() });
  };

  const getQuestionTypeColor = (type: string) => {
    switch (type) {
      case 'comprehension':
        return 'bg-blue-100 text-blue-800';
      case 'analysis':
        return 'bg-purple-100 text-purple-800';
      case 'critical-thinking':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getAnswerForQuestion = (questionId: string): Answer | undefined => {
    return challenge?.answers.find(a => a.questionId === questionId);
  };

  const getCompletedCount = () => {
    return challenge?.answers.length || 0;
  };

  const getAverageScore = () => {
    if (!challenge?.answers.length) return 0;
    const totalScore = challenge.answers.reduce((sum, answer) => sum + answer.score, 0);
    return Math.round(totalScore / challenge.answers.length);
  };

  // Debug logging
  console.log('Challenge data:', challenge);
  console.log('Challenge questions:', challenge?.questions);
  console.log('Document ID:', documentId);

  return (
    <div className="p-6 space-y-6">
      {/* Challenge Introduction */}
      <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
        <h3 className="font-medium text-orange-900 mb-2">
          <Puzzle className="text-orange-600 mr-2 h-5 w-5 inline" />
          Logic Challenge Mode
        </h3>
        <p className="text-sm text-orange-800">
          I'll generate three comprehension questions based on your document. Answer them to test your understanding!
        </p>
      </div>

      {/* Generate Questions Button */}
      <div className="text-center">
        <Button
          onClick={() => generateQuestionsMutation.mutate()}
          disabled={generateQuestionsMutation.isPending}
          size="lg"
          className="bg-orange-500 hover:bg-orange-600"
        >
          <Wand2 className="mr-2 h-5 w-5" />
          {generateQuestionsMutation.isPending ? 'Generating...' : 'Generate New Questions'}
        </Button>
      </div>

      {/* Questions */}
      {challenge && challenge.questions && challenge.questions.length > 0 && (
        <div className="space-y-6">
          {challenge.questions.map((question, index) => {
            const userAnswer = getAnswerForQuestion(question.id);
            const currentAnswer = answers[question.id] || '';

            return (
              <Card key={question.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-medium text-gray-900">
                      Question {index + 1} of {challenge.questions.length}
                    </h4>
                    <Badge className={getQuestionTypeColor(question.type)}>
                      {question.type.replace('-', ' ')}
                    </Badge>
                  </div>
                  
                  <p className="text-gray-800 mb-4">{question.question}</p>
                  
                  <Textarea
                    value={userAnswer ? userAnswer.userAnswer : currentAnswer}
                    onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                    placeholder="Type your answer here..."
                    rows={3}
                    disabled={!!userAnswer}
                    className="mb-3"
                  />

                  {/* AI Feedback */}
                  {userAnswer && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
                      <div className="flex items-start space-x-2">
                        <CheckCircle className="text-green-500 mt-0.5 h-4 w-4" />
                        <div>
                          <p className="text-sm font-medium text-green-900">
                            Score: {userAnswer.score}/100
                          </p>
                          <p className="text-sm text-green-800 mt-1">{userAnswer.feedback}</p>
                          {userAnswer.references.map((ref, refIndex) => (
                            <div key={refIndex} className="mt-2 text-xs text-green-700">
                              <Quote className="inline h-3 w-3 mr-1" />
                              Supporting reference: "{ref.quote.substring(0, 100)}..."
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <p className="text-xs text-gray-500">
                      <Book className="mr-1 h-3 w-3 inline" />
                      Referenced from: {question.reference.section}
                    </p>
                    {userAnswer ? (
                      <span className="text-green-500 text-sm font-medium">
                        <CheckCircle className="mr-1 h-4 w-4 inline" />
                        Answered
                      </span>
                    ) : (
                      <Button
                        onClick={() => handleSubmitAnswer(question.id)}
                        disabled={!currentAnswer.trim() || submitAnswerMutation.isPending}
                        size="sm"
                      >
                        Submit Answer
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}

          {/* Challenge Summary */}
          <Card>
            <CardContent className="p-4 bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">Challenge Progress</h4>
                  <p className="text-sm text-gray-600">
                    {getCompletedCount()} of {challenge?.questions?.length || 0} questions completed
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-primary">{getAverageScore()}%</p>
                  <p className="text-xs text-gray-500">Average Score</p>
                </div>
              </div>
              <div className="mt-3">
                <div className="bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all" 
                    style={{ 
                      width: `${challenge?.questions?.length ? (getCompletedCount() / challenge.questions.length) * 100 : 0}%` 
                    }} 
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
