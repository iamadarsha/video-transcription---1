
export interface TranscriptSegment {
  timestamp: string;
  visual: string;
  audio: string;
  insight: string;
  tags: string[];
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface StepSummary {
  stepNumber: number;
  title: string;
  subcopy: string;
  keyShortcuts: string[];
  keyMenuClicks: string[];
}

export interface AnalysisResult {
  title: string;
  summary: string;
  detailedSummary: string; // NEW: Detailed educational core content
  keyTopics: string[];
  steps: StepSummary[]; // NEW
  sources?: GroundingSource[]; // For YouTube grounding citations
}

export enum AppState {
  IDLE = 'IDLE',
  PROCESSING = 'PROCESSING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface VideoMetadata {
  name: string;
  size: number;
  type: string;
  file?: File;  // For uploaded files
}

export type LogType = 'info' | 'success' | 'warning' | 'error';

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: LogType;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
