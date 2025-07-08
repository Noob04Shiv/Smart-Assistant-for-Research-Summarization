# Smart Research Assistant

## Overview

This is a full-stack web application built as an AI-powered document analysis tool. The system allows users to upload PDF and text documents, then interact with them through two main modes: an interactive chat interface for asking questions about the document content, and a challenge mode that generates comprehension questions. The application uses a modern tech stack with React frontend, Express backend, and PostgreSQL database with Drizzle ORM.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Framework**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **Database**: PostgreSQL with Drizzle ORM
- **File Upload**: Multer middleware for handling PDF/TXT files
- **AI Integration**: Hugging Face Inference API for natural language processing

### Development Stack
- **Monorepo Structure**: Shared types and schemas between client/server
- **Development Server**: Vite dev server with HMR in development
- **Production Build**: ESBuild for server bundling, Vite for client bundling

## Key Components

### Document Management
- **File Upload**: Drag-and-drop interface supporting PDF and plain text files (10MB limit)
- **Content Processing**: PDF parsing using pdf-parse library, automatic text chunking for AI processing
- **Storage**: Document metadata and content stored in PostgreSQL with file size and word count tracking

### AI-Powered Features
- **Chat Interface**: Real-time question-answering using Hugging Face models (deepset/roberta-base-squad2)
- **Challenge Mode**: Automatic generation of comprehension questions with three difficulty levels
- **Context-Aware Responses**: Document chunking ensures relevant context is provided to AI models

### User Interface
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Component Library**: Comprehensive shadcn/ui components with Radix UI primitives
- **Real-time Updates**: React Query for optimistic updates and cache management
- **Toast Notifications**: User feedback for all operations

## Data Flow

1. **Document Upload**: User uploads file → Multer processes → Content extracted → Chunked → Stored in database
2. **Chat Interaction**: User asks question → Backend chunks document → Hugging Face API processes → Response stored → UI updated
3. **Challenge Generation**: User requests challenge → Backend analyzes document → Generates questions with AI → Questions stored → UI displays interactive quiz
4. **Data Persistence**: All conversations and challenges are stored and can be retrieved for later review

## External Dependencies

### AI Services
- **Hugging Face Inference API**: Free tier models for natural language processing
  - DialoGPT-medium for conversational responses
  - RoBERTa-base-squad2 for question-answering tasks

### Database
- **Neon Database**: Serverless PostgreSQL with connection pooling
- **Drizzle ORM**: Type-safe database operations with automatic migrations

### UI Components
- **Radix UI**: Headless component primitives for accessibility
- **Lucide React**: Icon library for consistent visual elements
- **React Dropzone**: File upload with drag-and-drop functionality

## Deployment Strategy

### Development Environment
- **Hot Module Replacement**: Vite dev server with Express API proxy
- **Type Safety**: Shared TypeScript schemas between frontend and backend
- **Development Tools**: ESLint, Prettier, and TypeScript checking

### Production Build
- **Client**: Vite builds optimized React bundle to `dist/public`
- **Server**: ESBuild bundles Express server to `dist/index.js`
- **Static Serving**: Express serves client files in production mode
- **Environment Variables**: Database URL and Hugging Face API key required

### Database Management
- **Schema**: Drizzle schema definitions in `shared/schema.ts`
- **Migrations**: Automatic schema pushing with `drizzle-kit push`
- **Connection**: Neon serverless with connection string configuration

## Changelog

- July 08, 2025: Initial setup
- July 08, 2025: Fixed file upload functionality - Added multer memory storage configuration and updated apiRequest to properly handle FormData for file uploads

## User Preferences

Preferred communication style: Simple, everyday language.