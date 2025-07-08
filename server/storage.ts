import { 
  documents, 
  conversations, 
  challenges,
  type Document, 
  type Conversation,
  type Challenge,
  type InsertDocument, 
  type InsertConversation,
  type InsertChallenge,
  type Message,
  type Question,
  type Answer
} from "@shared/schema";

export interface IStorage {
  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: number): Promise<Document | undefined>;
  getAllDocuments(): Promise<Document[]>;
  deleteDocument(id: number): Promise<boolean>;

  // Conversation operations
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  getConversation(documentId: number, type: "ask" | "challenge"): Promise<Conversation | undefined>;
  updateConversationMessages(id: number, messages: Message[]): Promise<Conversation | undefined>;

  // Challenge operations
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  getChallenge(documentId: number): Promise<Challenge | undefined>;
  updateChallengeAnswers(id: number, answers: Answer[]): Promise<Challenge | undefined>;
}

export class MemStorage implements IStorage {
  private documents: Map<number, Document>;
  private conversations: Map<number, Conversation>;
  private challenges: Map<number, Challenge>;
  private currentDocumentId: number;
  private currentConversationId: number;
  private currentChallengeId: number;

  constructor() {
    this.documents = new Map();
    this.conversations = new Map();
    this.challenges = new Map();
    this.currentDocumentId = 1;
    this.currentConversationId = 1;
    this.currentChallengeId = 1;
  }

  async createDocument(insertDocument: InsertDocument): Promise<Document> {
    const id = this.currentDocumentId++;
    const document: Document = { 
      ...insertDocument, 
      id,
      uploadedAt: new Date(),
      chunks: insertDocument.chunks as string[]
    };
    this.documents.set(id, document);
    return document;
  }

  async getDocument(id: number): Promise<Document | undefined> {
    return this.documents.get(id);
  }

  async getAllDocuments(): Promise<Document[]> {
    return Array.from(this.documents.values()).sort((a, b) => 
      b.uploadedAt.getTime() - a.uploadedAt.getTime()
    );
  }

  async deleteDocument(id: number): Promise<boolean> {
    const deleted = this.documents.delete(id);
    if (deleted) {
      // Also delete related conversations and challenges
      Array.from(this.conversations.entries()).forEach(([convId, conv]) => {
        if (conv.documentId === id) {
          this.conversations.delete(convId);
        }
      });
      Array.from(this.challenges.entries()).forEach(([chalId, chal]) => {
        if (chal.documentId === id) {
          this.challenges.delete(chalId);
        }
      });
    }
    return deleted;
  }

  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = this.currentConversationId++;
    const conversation: Conversation = {
      id,
      documentId: insertConversation.documentId,
      type: insertConversation.type as "ask" | "challenge",
      messages: insertConversation.messages as Message[],
      createdAt: new Date()
    };
    this.conversations.set(id, conversation);
    return conversation;
  }

  async getConversation(documentId: number, type: "ask" | "challenge"): Promise<Conversation | undefined> {
    return Array.from(this.conversations.values()).find(
      conv => conv.documentId === documentId && conv.type === type
    );
  }

  async updateConversationMessages(id: number, messages: Message[]): Promise<Conversation | undefined> {
    const conversation = this.conversations.get(id);
    if (!conversation) return undefined;
    
    const updated = { ...conversation, messages };
    this.conversations.set(id, updated);
    return updated;
  }

  async createChallenge(insertChallenge: InsertChallenge): Promise<Challenge> {
    const id = this.currentChallengeId++;
    const challenge: Challenge = {
      id,
      documentId: insertChallenge.documentId,
      questions: insertChallenge.questions as Question[],
      answers: insertChallenge.answers as Answer[],
      createdAt: new Date()
    };
    this.challenges.set(id, challenge);
    return challenge;
  }

  async getChallenge(documentId: number): Promise<Challenge | undefined> {
    return Array.from(this.challenges.values()).find(
      challenge => challenge.documentId === documentId
    );
  }

  async updateChallengeAnswers(id: number, answers: Answer[]): Promise<Challenge | undefined> {
    const challenge = this.challenges.get(id);
    if (!challenge) return undefined;
    
    const updated = { ...challenge, answers };
    this.challenges.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
