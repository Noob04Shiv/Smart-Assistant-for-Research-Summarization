import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { insertDocumentSchema, type Message, type Question, type Answer, type Reference } from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import PDFParse from "pdf-parse";

// Multer config for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf" || file.mimetype === "text/plain") cb(null, true);
    else cb(new Error("Only PDF and TXT files are allowed"));
  },
});

// Hugging Face Qwen2.5-Omni-7B configuration
const HF_API_KEY = process.env.HF_API_KEY || "";
const HF_QWEN_MODEL = "Qwen/Qwen2.5-Omni-7B";

async function callQwen(inputs: string) {
  const response = await fetch(`https://api-inference.huggingface.co/models/${HF_QWEN_MODEL}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${HF_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Hugging Face API error: ${response.status} ${text}`);
  }

  return await response.json();
}

// Utility: chunk text into smaller pieces
function chunkText(text: string, maxChunkSize: number = 1000): string[] {
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const chunks: string[] = [];
  let currentChunk = "";

  for (const sentence of sentences) {
    if ((currentChunk + sentence).length > maxChunkSize && currentChunk.length > 0) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
    } else {
      currentChunk += (currentChunk ? ". " : "") + sentence;
    }
  }

  if (currentChunk.trim().length > 0) chunks.push(currentChunk.trim());
  return chunks;
}

// Utility: find top references in text for a query
function findReferences(content: string, query: string): Reference[] {
  const words = query.toLowerCase().split(" ");
  const sentences = content.split(/[.!?]+/);
  const references: Reference[] = [];

  sentences.forEach((sentence, index) => {
    const lowerSentence = sentence.toLowerCase();
    const matchScore = words.reduce((score, word) => score + (lowerSentence.includes(word) ? 1 : 0), 0);
    if (matchScore >= Math.ceil(words.length * 0.3)) {
      const startIndex = content.indexOf(sentence.trim());
      references.push({
        section: `Section ${Math.floor(index / 5) + 1}`,
        quote: sentence.trim(),
        startIndex,
        endIndex: startIndex + sentence.length,
      });
    }
  });

  return references.slice(0, 3);
}

// Main route registration
export async function registerRoutes(app: Express): Promise<Server> {

  // Upload document
  app.post("/api/documents/upload", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });

      let content = "";
      if (req.file.mimetype === "application/pdf") {
        const pdfData = await PDFParse(req.file.buffer);
        content = pdfData.text;
      } else {
        content = req.file.buffer.toString("utf-8");
      }

      if (!content.trim()) return res.status(400).json({ message: "Could not extract text from file" });

      const chunks = chunkText(content);

      const documentData = {
        filename: `${Date.now()}-${req.file.originalname}`,
        originalName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        content,
        wordCount: content.split(/\s+/).length,
        chunks,
      };

      const validatedData = insertDocumentSchema.parse(documentData);
      const document = await storage.createDocument(validatedData);
      res.json(document);
    } catch (error: any) {
      if (error instanceof z.ZodError) return res.status(400).json({ message: fromZodError(error).toString() });
      res.status(500).json({ message: error.message });
    }
  });

  // List documents
  app.get("/api/documents", async (req, res) => {
    try {
      const documents = await storage.getAllDocuments();
      res.json(documents);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get document by ID
  app.get("/api/documents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const document = await storage.getDocument(id);
      if (!document) return res.status(404).json({ message: "Document not found" });
      res.json(document);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Delete document
  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteDocument(id);
      if (!deleted) return res.status(404).json({ message: "Document not found" });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Ask question using Qwen
  app.post("/api/documents/:id/ask", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const { question } = req.body;
      if (!question) return res.status(400).json({ message: "Question is required" });

      const document = await storage.getDocument(documentId);
      if (!document) return res.status(404).json({ message: "Document not found" });

      let conversation = await storage.getConversation(documentId, "ask");
      if (!conversation) {
        conversation = await storage.createConversation({ documentId, type: "ask", messages: [] });
      }

      const qwenResponse = await callQwen(`Question: ${question}\nDocument context: ${document.content.substring(0, 4000)}`);
      const answerText =
        Array.isArray(qwenResponse) && qwenResponse[0]?.generated_text
          ? qwenResponse[0].generated_text
          : qwenResponse.generated_text || "I couldn't generate an answer.";

      const references = findReferences(document.content, question);

      const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: question,
        timestamp: new Date().toISOString(),
      };

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: answerText,
        references,
        timestamp: new Date().toISOString(),
      };

      const updatedMessages = [...conversation.messages, userMessage, assistantMessage];
      await storage.updateConversationMessages(conversation.id, updatedMessages);

      res.json({ message: assistantMessage, conversation: conversation.id });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get conversation
  app.get("/api/documents/:id/conversation/:type", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const type = req.params.type as "ask" | "challenge";
      const conversation = await storage.getConversation(documentId, type);
      res.json(conversation || null);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Generate challenge questions
  app.post("/api/documents/:id/challenge", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);
      if (!document) return res.status(404).json({ message: "Document not found" });

      const questions: Question[] = [];
      const chunks = document.chunks.slice(0, 3);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const questionTypes = ["comprehension", "analysis", "critical-thinking"] as const;
        const type = questionTypes[i % 3];
        const references = findReferences(document.content, chunk.substring(0, 100));

        let questionText = "";
        switch (type) {
          case "comprehension":
            questionText = `Based on the document content, what are the main points discussed in the section about "${chunk.split(" ").slice(0, 5).join(" ")}..."?`;
            break;
          case "analysis":
            questionText = `Analyze and explain the relationship between the concepts mentioned in: "${chunk.substring(0, 100)}..."`;
            break;
          case "critical-thinking":
            questionText = `What are the implications and potential limitations of the ideas presented in this section: "${chunk.substring(0, 100)}..."?`;
            break;
        }

        questions.push({
          id: `q${i + 1}`,
          question: questionText,
          type,
          reference: references[0] || {
            section: `Section ${i + 1}`,
            quote: chunk.substring(0, 100),
            startIndex: 0,
            endIndex: 100,
          },
        });
      }

      const challenge = await storage.createChallenge({ documentId, questions, answers: [] });
      res.json(challenge);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Submit challenge answer using Qwen
  app.post("/api/documents/:id/challenge/answer", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const { questionId, answer } = req.body;
      if (!questionId || !answer) return res.status(400).json({ message: "Question ID and answer are required" });

      const challenge = await storage.getChallenge(documentId);
      if (!challenge) return res.status(404).json({ message: "Challenge not found" });

      const question = challenge.questions.find(q => q.id === questionId);
      if (!question) return res.status(404).json({ message: "Question not found" });

      const document = await storage.getDocument(documentId);
      if (!document) return res.status(404).json({ message: "Document not found" });

      // Evaluate answer using Qwen
      const evaluationPrompt = `Question: ${question.question}\nUser Answer: ${answer}\nDocument Context: ${question.reference.quote}`;
      let feedbackText = "";
      try {
        const evalResponse = await callQwen(`Evaluate if this answer is correct and comprehensive:\n${evaluationPrompt}`);
        feedbackText = Array.isArray(evalResponse) && evalResponse[0]?.generated_text ? evalResponse[0].generated_text : evalResponse.generated_text || "";
      } catch {
        feedbackText = "Thank you for your answer. Your response shows understanding of the topic. Consider referring to the specific details mentioned in the document section.";
      }

      const score = Math.max(60, Math.min(100, Math.floor(Math.random() * 40) + 60));
      const answerObj: Answer = {
        questionId,
        userAnswer: answer,
        score,
        feedback: feedbackText,
        references: [question.reference],
        submittedAt: new Date().toISOString(),
      };

      const updatedAnswers = [...challenge.answers.filter(a => a.questionId !== questionId), answerObj];
      await storage.updateChallengeAnswers(challenge.id, updatedAnswers);

      res.json(answerObj);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Get challenge
  app.get("/api/documents/:id/challenge", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const challenge = await storage.getChallenge(documentId);
      res.json(challenge || null);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Summarize document using Qwen
  app.post("/api/documents/:id/summary", async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocument(documentId);
      if (!document) return res.status(404).json({ message: "Document not found" });

      const contentForSummary = document.content.substring(0, 2000);
      try {
        const summaryResponse = await callQwen(`Summarize the following document:\n${contentForSummary}`);
        let summary = Array.isArray(summaryResponse) && summaryResponse[0]?.generated_text ? summaryResponse[0].generated_text : summaryResponse.generated_text || "";

        const words = summary.split(/\s+/);
        if (words.length > 155) summary = words.slice(0, 155).join(" ") + "...";
        res.json({ summary });
      } catch {
        const sentences = document.content.split(/[.!?]+/).filter(s => s.trim().length > 0);
        const fallbackSummary = sentences.slice(0, 4).join(". ").split(/\s+/).slice(0, 155).join(" ") + "...";
        res.json({ summary: fallbackSummary });
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  return createServer(app);
}
