
import { BookOpen, Palette, Sparkles, Save, Library, Play, Pause, RotateCcw, Eraser, Download, Home, Wand2, Globe, Volume2, FileText, X, ChevronLeft, ChevronRight, BookA, LucideIcon } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

export interface BookTypeConfig {
  id: 'colorful_single' | 'text_only' | 'coloring_single' | 'long_story_5_page';
  labelKey: string;
  descKey: string;
  icon: LucideIcon;
  color: string;
}

export interface StyleConfig {
  id: string;
  label: string;
  color: string;
}

export interface LanguageConfig {
  code: string;
  label: string;
}

export interface Chapter {
  title: string;
  summary?: string; // Only for outline
  content?: string; // Full text
  image?: string; // Base64 image
  audio?: string; // Base64 audio PCM
  imagePrompt?: string; // Prompt used for image
}

export interface Story {
  id?: string; // Firebase doc ID
  title: string;
  content?: string; // For single page stories
  chapters?: Chapter[]; // For multi-page stories
  moral: string;
  image?: string; // Cover image or single page image
  audio?: string; // Single page story audio
  coloringPage?: string; // Base64 coloring page image
  coloringPrompt?: string; // Prompt for coloring page
  bookType: BookTypeConfig['id'];
  language: string;
  style: string;
  createdAt?: Timestamp;
  userId?: string;
  // Metadata for rendering/UI
  currentPageIndex?: number; // For multi-page stories
}
