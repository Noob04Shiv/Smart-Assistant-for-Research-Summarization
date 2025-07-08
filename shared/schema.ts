import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  content: text("content").notNull(),
  wordCount: integer("word_count").notNull(),
  chunks: jsonb("chunks").$type<string[]>().notNull().default([]),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id).notNull(),
  type: text("type").$type<"ask" | "challenge">().notNull(),
  messages: jsonb("messages").$type<Message[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id").references(() => documents.id).notNull(),
  questions: jsonb("questions").$type<Question[]>().notNull(),
  answers: jsonb("answers").$type<Answer[]>().notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  references?: Reference[];
  timestamp: string;
};

export type Question = {
  id: string;
  question: string;
  type: "comprehension" | "analysis" | "critical-thinking";
  reference: Reference;
  expectedAnswer?: string;
};

export type Answer = {
  questionId: string;
  userAnswer: string;
  score: number;
  feedback: string;
  references: Reference[];
  submittedAt: string;
};

export type Reference = {
  page?: number;
  section: string;
  quote: string;
  startIndex: number;
  endIndex: number;
};

export const insertDocumentSchema = createInsertSchema(documents).pick({
  filename: true,
  originalName: true,
  fileSize: true,
  mimeType: true,
  content: true,
  wordCount: true,
  chunks: true,
});

export const insertConversationSchema = createInsertSchema(conversations).pick({
  documentId: true,
  type: true,
  messages: true,
});

export const insertChallengeSchema = createInsertSchema(challenges).pick({
  documentId: true,
  questions: true,
  answers: true,
});

export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type InsertChallenge = z.infer<typeof insertChallengeSchema>;

export type Document = typeof documents.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
