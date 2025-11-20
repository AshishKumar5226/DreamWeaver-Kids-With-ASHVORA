
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  BookOpen, 
  Palette, 
  Sparkles, 
  Save, 
  Library, 
  Play, 
  Pause, 
  RotateCcw, 
  Eraser, 
  Download,
  Home,
  Wand2,
  Globe,
  Volume2,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  BookA,
  Loader,
  BadgeInfo
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  onSnapshot, 
  orderBy, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { GoogleGenAI, Modality, Type, GenerateContentResponse, Chat } from "@google/genai";
import { Story, Chapter, BookTypeConfig, StyleConfig, LanguageConfig } from './types';


// Declare global variables that are expected to be injected by the environment
// and are accessible via the window object.
declare global {
  interface Window {
    __firebase_config: string;
    __app_id: string;
  }
}

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(window.__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof window.__app_id !== 'undefined' ? window.__app_id : 'dreamweaver-kids';

// --- API Helper Constants ---
// apiKey is assumed to be injected into process.env.API_KEY by the environment
// The explicit apiKey = "" is removed as per guidelines.
// const apiKey = ""; // Injected by environment

// --- Constants & Assets ---
const STYLES: StyleConfig[] = [
  { id: 'comic', label: 'Comic Book', color: 'from-red-600 to-yellow-500' },
  { id: 'anime', label: 'Anime Style', color: 'from-pink-600 to-red-400' },
  { id: 'indian', label: 'Indian Folktale', color: 'from-orange-500 to-green-500' },
  { id: 'fairytale', label: 'Fairy Tale', color: 'from-pink-400 to-purple-500' },
  { id: 'scifi', label: 'Space Adventure', color: 'from-blue-400 to-indigo-600' },
  { id: 'animals', label: 'Talking Animals', color: 'from-green-400 to-emerald-600' },
  { id: 'superhero', label: 'Superhero', color: 'from-red-400 to-orange-500' },
  { id: 'mystery', label: 'Mystery', color: 'from-violet-400 to-fuchsia-600' }
];

const LANGUAGES: LanguageConfig[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'ja', label: '日本語' }
];

const BOOK_TYPES: BookTypeConfig[] = [
    { id: 'colorful_single', labelKey: 'colorfulSingle', descKey: 'colorfulSingleDesc', icon: BookOpen, color: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
    { id: 'text_only', labelKey: 'textOnly', descKey: 'textOnlyDesc', icon: FileText, color: 'bg-green-100 text-green-800 border-green-300' },
    { id: 'coloring_single', labelKey: 'coloringSingle', descKey: 'coloringSingleDesc', icon: Palette, color: 'bg-red-100 text-red-800 border-red-300' },
    { id: 'long_story_5_page', labelKey: 'longStory5Page', descKey: 'longStory5PageDesc', icon: BookA, color: 'bg-purple-100 text-purple-800 border-purple-300' },
];

const VOICES = {
  'en': 'Puck', // Playful English
  'hi': 'Leda', // Youthful Hindi
  'es': 'Puck', 
  'fr': 'Charon',
  'de': 'Fenrir',
  'ja': 'Kore'
};

// --- Dictionary for UI Translations ---
const DICTIONARY: Record<string, Record<string, string | ((...args: any[]) => string)>> = {
  en: {
    'language': 'Language',
    'appTitle': 'DreamWeaver Kids',
    'appSubtitle': 'with ASHVORA',
    'tagline': 'Create magical stories, listen to them, and color your adventures!',
    'createBook': 'Create a Book',
    'createBookDesc': 'Choose your style, language, and book type.',
    'myLibrary': 'My Library',
    'myLibraryDesc': 'Reread your saved adventures.',
    'backHome': 'Back Home',
    'magicBookMachine': 'The Magic Book Machine',
    'step1BookType': '1. Choose Book Type',
    'colorfulSingle': 'Colorful Single Page Story',
    'colorfulSingleDesc': 'Text, image, moral, and audio for one story.',
    'textOnly': 'Text Only Story',
    'textOnlyDesc': 'Just the story text and moral, fastest generation.',
    'coloringSingle': 'Coloring Book Page',
    'coloringSingleDesc': 'Only a black and white image outline for coloring.',
    'longStory5Page': '5-Page Long Story',
    'longStory5PageDesc': 'A multi-chapter story with unique images for each page.',
    'step2Topic': '2. What is your story about?',
    'topicPlaceholder': 'Example: A brave cat named Luna who flies to the moon...',
    'step3Language': '3. Story Language',
    'step4Style': '4. Art Style',
    'createMyBook': 'Create My Book!',
    'loadingStory': 'Your magical story is being written...',
    'loadingPlot': '1/7: Creating 5-chapter plot outline...',
    'loadingChapter': (i: number) => `Generating content for Chapter ${i}...`,
    'loadingImage': (i: number) => `Creating illustration for Chapter ${i}...`,
    'loadingCover': 'Creating cover illustration...',
    'loadingColoring': 'Creating a coloring page outline...',
    'loadingAudio': 'Generating audio narration...',
    'errorGeneric': 'Oh no! The magic wand failed. Please try again.',
    'saveStorySuccess': 'Story saved to your Library!',
    'saveStoryErrorBig': 'This story is too big to save! Images are too detailed.',
    'saveStoryErrorGeneric': 'Could not save story.',
    'readBook': 'Read Book',
    'noStories': 'No stories yet! Create some magic.',
    'createBookBtn': 'Create Book',
    'singlePage': 'Single Page',
    'multiPage': 'Multi-Page',
    'coloringPage': 'Coloring',
    'storyTitle': 'The Story',
    'lessonLearned': 'The Lesson Learned',
    'readAloud': (lang: string) => `Read Aloud (${lang})`,
    'aiNarration': 'AI Narration',
    'backToStory': 'Back to Story',
    'coloringCorner': (title: string) => `Coloring Corner: ${title}`,
    'useTouch': 'Use your finger or mouse to paint!',
    'reset': 'Reset',
    'saveArtwork': 'Save Artwork',
    'eraser': 'Eraser',
    'brushSize': 'Brush Size',
    'storyControlsHome': 'Home',
    'storyControlsColoring': 'Coloring Page',
    'storyControlsSave': 'Save',
    'storyControlsDownloadPDF': '.tex File Download (For PDF)',
    'downloadSuccess1': 'Your story has been downloaded as a LaTeX (.tex) file.',
    'downloadSuccess2': 'How to create PDF:',
    'downloadSuccess3': 'To convert this file to PDF, please use **Overleaf** or any other online LaTeX compiler. This compiler will convert your file into a readable PDF.',
    'loading': 'It might take a moment...',
    'adventure': 'Adventure',
    'chapter': 'Chapter',
    'page': 'Page',
    'pageOf': (current: number, total: number) => `Page ${current} / ${total}`,
    'finished': 'Finished!',
    'previous': 'Previous',
    'next': 'Next',
    'error': 'Error!',
    'success': 'Success!',
    'ok': 'OK!',
    'read': 'Read',
  },
  hi: {
    'language': 'भाषा',
    'appTitle': 'DreamWeaver Kids',
    'appSubtitle': 'के साथ ASHVORA',
    'tagline': 'जादुई कहानियाँ बनाएं, उन्हें सुनें, और अपने साहसिक कार्यों को रंग दें!',
    'createBook': 'एक किताब बनाएं',
    'createBookDesc': 'अपनी शैली, भाषा और किताब का प्रकार चुनें।',
    'myLibrary': 'मेरी लाइब्रेरी',
    'myLibraryDesc': 'अपने सहेजे गए साहसिक कार्यों को फिर से पढ़ें।',
    'backHome': 'वापस होम',
    'magicBookMachine': 'जादुई पुस्तक मशीन',
    'step1BookType': '1. किताब का प्रकार चुनें',
    'colorfulSingle': 'रंगीन एकल पृष्ठ कहानी',
    'colorfulSingleDesc': 'एक कहानी के लिए पाठ, छवि, नैतिक और ऑडियो।',
    'textOnly': 'केवल पाठ कहानी',
    'textOnlyDesc': 'केवल कहानी का पाठ और नैतिक, तेज जनरेशन।',
    'coloringSingle': 'रंग भरने वाली किताब का पेज',
    'coloringSingleDesc': 'रंग भरने के लिए केवल एक काली और सफेद छवि की रूपरेखा।',
    'longStory5Page': '5-पृष्ठों वाली लंबी कहानी',
    'longStory5PageDesc': 'प्रत्येक पृष्ठ के लिए अद्वितीय छवियों के साथ एक बहु-अध्याय कहानी।',
    'step2Topic': '2. आपकी कहानी किस बारे में है?',
    'topicPlaceholder': 'उदाहरण: Luna नाम की एक बहादुर बिल्ली जो चाँद पर उड़ती है...',
    'step3Language': '3. कहानी की भाषा',
    'step4Style': '4. कला शैली',
    'createMyBook': 'मेरी किताब बनाएं!',
    'loadingStory': 'आपकी जादुई कहानी लिखी जा रही है...',
    'loadingPlot': '1/7: 5-अध्याय प्लॉट की रूपरेखा बनाई जा रही है...',
    'loadingChapter': (i: number) => `अध्याय ${i} का जनरेशन हो रहा है...`,
    'loadingImage': (i: number) => `अध्याय ${i} के लिए चित्रण बन रहा है...`,
    'loadingCover': 'कवर चित्र बनाया जा रहा है...',
    'loadingColoring': 'एक रंग भरने वाला पेज बनाया जा रहा है...',
    'loadingAudio': 'ऑडियो कथन जनरेट किया जा रहा है...',
    'errorGeneric': 'अरे नहीं! जादू की छड़ी काम नहीं कर पाई। कृपया पुनः प्रयास करें।',
    'saveStorySuccess': 'कहानी आपकी लाइब्रेरी में सहेजी गई!',
    'saveStoryErrorBig': 'यह कहानी बचाने के लिए बहुत बड़ी है! चित्र बहुत विस्तृत हैं।',
    'saveStoryErrorGeneric': 'कहानी सहेजी नहीं जा सकी।',
    'readBook': 'किताब पढ़ें',
    'noStories': 'अभी तक कोई कहानी नहीं! कुछ जादू बनाएं।',
    'createBookBtn': 'किताब बनाएं',
    'singlePage': 'एकल पृष्ठ',
    'multiPage': 'बहु-पृष्ठ',
    'coloringPage': 'रंग',
    'storyTitle': 'कहानी',
    'lessonLearned': 'कहानी का नैतिक',
    'readAloud': (lang: string) => `मुझे पढ़कर सुनाओ (${lang})`,
    'aiNarration': 'AI द्वारा कथन',
    'backToStory': 'वापस कहानी पर',
    'coloringCorner': (title: string) => `रंग भरने का कोना: ${title}`,
    'useTouch': 'पेंट करने के लिए अपनी उंगली या माउस का उपयोग करें!',
    'reset': 'रीसेट करें',
    'saveArtwork': 'कलाकृति सहेजें',
    'eraser': 'इरेज़र',
    'brushSize': 'ब्रश का आकार',
    'storyControlsHome': 'होम',
    'storyControlsColoring': 'रंग पेज',
    'storyControlsSave': 'सहेजें',
    'storyControlsDownloadPDF': '.tex फ़ाइल डाउनलोड करें (PDF के लिए)',
    'downloadSuccess1': 'आपकी कहानी को LaTeX (.tex) फ़ाइल के रूप में डाउनलोड कर दिया गया है।',
    'downloadSuccess2': 'PDF कैसे बनाएं (How to create PDF):',
    'downloadSuccess3': 'इस फ़ाइल को PDF में बदलने के लिए, कृपया **Overleaf** या किसी अन्य ऑनलाइन LaTeX कंपाइलर का उपयोग करें। यह कंपाइलर आपकी फ़ाइल को पढ़ने योग्य PDF में बदल देगा।',
    'loading': 'इसमें थोड़ा समय लग सकता है...',
    'adventure': 'साहसिक',
    'chapter': 'अध्याय',
    'page': 'पृष्ठ',
    'pageOf': (current: number, total: number) => `पृष्ठ ${current} / ${total}`,
    'finished': 'समाप्त!',
    'previous': 'पिछला',
    'next': 'अगला',
    'error': 'त्रुटि!',
    'success': 'सफलता!',
    'ok': 'ठीक है!',
    'read': 'पढ़ें',
  },
};
const t = (key: keyof typeof DICTIONARY['en'], ...args: any[]): string => {
  const lang = localStorage.getItem('uiLanguage') || 'en';
  const dictionary = DICTIONARY[lang] || DICTIONARY['en'];
  const text = dictionary[key];
  if (typeof text === 'function') {
    return text(...args);
  }
  return text as string || DICTIONARY['en'][key] as string || key; // Fallback to English, then key itself
};


// --- Styles Constants ---
const BTN_PRIMARY = "bg-purple-600 text-white font-bold py-2 px-6 rounded-xl shadow-md hover:bg-purple-700 transition-transform active:scale-95";
const BTN_SECONDARY = "bg-white text-gray-700 font-bold py-2 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors shadow-sm";
const BTN_GHOST = "text-gray-500 hover:text-purple-600 font-bold py-2 px-4 rounded-xl hover:bg-purple-50 transition-colors";
const NAV_BTN_BASE = "p-2 sm:px-4 rounded-lg font-bold transition-colors flex items-center gap-2";

// --- Helper Functions ---

/**
 * Downloads content as a file.
 * @param {string} content - The file content.
 * @param {string} filename - The name of the downloaded file.
 * @param {string} mimeType - The MIME type of the content.
 */
const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// Image Compression Helper
const compressImage = (base64Str: string, maxWidth = 800, quality = 0.6): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality)); 
      } else {
        resolve(base64Str); // Fallback if canvas context not available
      }
    };
    img.onerror = () => { resolve(base64Str); };
  });
};

// Function to escape basic LaTeX breaking characters
const escapeLatex = (text: string | undefined): string => {
    if (typeof text !== 'string') return '';
    return text
        .replace(/&/g, '\\&')
        .replace(/%/g, '\\%')
        .replace(/\$/g, '\\$')
        .replace(/#/g, '\\#')
        .replace(/_/g, '\\_')
        .replace(/{/g, '\\{')
        .replace(/}/g, '\\}')
        .replace(/~/g, '\\textasciitilde{}')
        .replace(/\^/g, '\\textasciicircum{}')
        .replace(/\\/g, '\\textbackslash{}'); // Escape backslash itself
};

// PCM to WAV Converter
function pcmToWav(base64PCM: string): string {
  const binaryString = window.atob(base64PCM);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  const sampleRate = 24000; // Gemini TTS default sample rate
  const numChannels = 1; // Gemini TTS is mono
  const bitsPerSample = 16; // Gemini TTS is 16-bit PCM

  const dataLength = bytes.length;
  const headerLength = 44;
  const wavHeader = new ArrayBuffer(headerLength + dataLength);
  const view = new DataView(wavHeader);
  
  const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true); // ChunkSize
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true); // NumChannels
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true); // ByteRate
  view.setUint16(32, numChannels * (bitsPerSample / 8), true); // BlockAlign
  view.setUint16(34, bitsPerSample, true); // BitsPerSample

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataLength, true); // Subchunk2Size

  const wavBytes = new Uint8Array(wavHeader);
  wavBytes.set(bytes, headerLength);

  const blob = new Blob([wavBytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}


// --- LLM Generation Functions (Refactored to use @google/genai SDK) ---

const getGenAIInstance = () => {
  // Ensure the API key is always fetched fresh for each call, as per guidelines for Veo API (applied generally).
  // This helps if the API key is selected via window.aistudio.openSelectKey().
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// 1. Generate Outline for Multi-Page Story
async function generateLongStoryOutline(prompt: string, language: string, style: string) {
  const ai = getGenAIInstance();
  const systemPrompt = `You are a children's book plot designer. Create a high-level plot outline for a 5-chapter children's story (around 800 words total). Language: ${language}. Style: ${style}. Return ONLY valid JSON with this structure:
    {
      "title": "Story Title",
      "moral": "A short sweet lesson learned in the end",
      "chapters": [
        {"title": "Chapter 1 Title", "summary": "Detailed summary of the beginning, setup, and character introduction."},
        // ... four more chapters with detailed summaries for rising action, climax, falling action, and resolution.
      ]
    }`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Using gemini-2.5-flash as it's a general text task.
      contents: [{ parts: [{ text: `Topic: ${prompt}` }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });
    const text = response.text;
    if (!text) throw new Error("Failed to generate story outline: empty response.");
    return JSON.parse(text);
  } catch (e) {
    console.error("Outline generation error:", e);
    throw e;
  }
}

// 2. Generate Chapter Content (Text and Image Prompt)
async function generateChapterContent(outline: any, chapterIndex: number, language: string, style: string) {
  const ai = getGenAIInstance();
  const systemPrompt = `You are a children's book writer. Based on the overall plot outline, write the full text (approx 100-150 words) for Chapter ${chapterIndex + 1}. Language: ${language}. Style: ${style}. Return ONLY valid JSON with this structure:
    {
      "content": "Full story text for this chapter...",
      "imagePrompt": "A vivid, specific description of the main scene for an image generator (children's book illustration style)."
    }`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Using gemini-2.5-flash as it's a general text task.
      contents: [{ parts: [{ text: `Overall Plot: ${JSON.stringify(outline)}. Now, write Chapter ${chapterIndex + 1} based on this summary: ${outline.chapters[chapterIndex].summary}` }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });
    const text = response.text;
    if (!text) throw new Error(`Failed to generate chapter ${chapterIndex + 1} content: empty response.`);
    return JSON.parse(text);
  } catch (e) {
    console.error(`Chapter ${chapterIndex + 1} generation error:`, e);
    throw e;
  }
}


// 3. Generate Single-Page Story
async function generateSingleStory(prompt: string, language: string, style: string) {
  const ai = getGenAIInstance();
  const systemPrompt = `You are a children's book author. Write a short, engaging story (approx 150-200 words) for kids aged 5-10. 
  Language: ${language}. Style: ${style}.
  Return ONLY valid JSON with this structure:
  {
    "title": "Story Title",
    "content": "Full story text...",
    "moral": "A short sweet lesson learned",
    "imagePrompt": "A vivid description of the main scene for an image generator",
    "coloringPrompt": "A description for a black and white coloring page outline of the main character"
  }`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash', // Basic text task
      contents: [{ parts: [{ text: `Topic: ${prompt}` }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });
    
    const text = response.text;
    if (!text) throw new Error("Failed to generate story text: empty response.");
    return JSON.parse(text);
  } catch (e) {
    console.error(e);
    throw e;
  }
}

// 4. Image Generation
async function generateImage(prompt: string) {
  const ai = getGenAIInstance();
  try {
    // Using gemini-3-pro-image-preview for potentially higher quality and tool access if needed in future.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview', // High-Quality Image Generation as per guidelines
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated or found in response parts.");
  } catch (e) {
    console.error("Image gen failed", e);
    return null;
  }
}

// 5. TTS Generation
async function generateSpeech(text: string, langCode: string) {
  const ai = getGenAIInstance();
  try {
    const voiceName = VOICES[langCode] || 'Puck';
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName }
          }
        }
      }
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return base64Audio; // Base64 PCM
    }
    return null;
  } catch (e) {
    console.error("TTS failed", e);
    return null;
  }
}


type AppState = 'home' | 'create' | 'library' | 'story' | 'coloring' | 'download_info';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<AppState>('home');
  const [selectedBookType, setSelectedBookType] = useState<BookTypeConfig['id'] | null>(null);
  const [storyTopic, setStoryTopic] = useState<string>('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>(localStorage.getItem('uiLanguage') || 'en');
  const [selectedStyle, setSelectedStyle] = useState<string>('comic');
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [generatedStory, setGeneratedStory] = useState<Story | null>(null);
  const [libraryStories, setLibraryStories] = useState<Story[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showDownloadInfo, setShowDownloadInfo] = useState<boolean>(false);

  // Firebase Auth Effect
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        signInAnonymously(auth).catch(console.error);
      }
    });
    return () => unsubscribe();
  }, []);

  // Fetch Library Stories Effect
  useEffect(() => {
    if (currentUser) {
      const q = query(collection(db, `users/${currentUser.uid}/stories`), orderBy('createdAt', 'desc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const stories: Story[] = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data() as Omit<Story, 'id'>,
          createdAt: doc.data().createdAt instanceof Timestamp ? doc.data().createdAt : new Timestamp(0,0), // Ensure Timestamp type
        }));
        setLibraryStories(stories);
      });
      return () => unsubscribe();
    }
  }, [currentUser]);

  // Audio Player Control
  const playAudio = useCallback((base64PCM: string) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      URL.revokeObjectURL(audioRef.current.src);
    }
    const audioUrl = pcmToWav(base64PCM);
    audioRef.current = new Audio(audioUrl);
    audioRef.current.play();
    setIsPlaying(true);
    audioRef.current.onended = () => setIsPlaying(false);
    audioRef.current.onpause = () => setIsPlaying(false);
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, []);

  const toggleAudio = useCallback((base64PCM: string | undefined) => {
    if (!base64PCM) return;
    if (isPlaying) {
      stopAudio();
    } else {
      playAudio(base64PCM);
    }
  }, [isPlaying, playAudio, stopAudio]);


  const handleCreateBook = useCallback(async () => {
    setLoading(true);
    setError(null);
    setGeneratedStory(null);
    stopAudio();

    try {
      if (!selectedBookType || !storyTopic) {
        throw new Error("Please select a book type and enter a topic.");
      }

      let storyData: Story = {
        title: '',
        moral: '',
        bookType: selectedBookType,
        language: selectedLanguage,
        style: selectedStyle,
      };

      if (selectedBookType === 'long_story_5_page') {
        setLoadingMessage(t('loadingPlot'));
        const outline = await generateLongStoryOutline(storyTopic, selectedLanguage, selectedStyle);
        storyData.title = outline.title;
        storyData.moral = outline.moral;
        storyData.chapters = [];

        for (let i = 0; i < outline.chapters.length; i++) {
          setLoadingMessage(t('loadingChapter', i + 1));
          const chapterContent = await generateChapterContent(outline, i, selectedLanguage, selectedStyle);
          let chapter: Chapter = {
            title: outline.chapters[i].title,
            content: chapterContent.content,
            imagePrompt: chapterContent.imagePrompt,
          };
          if (chapter.imagePrompt) {
            setLoadingMessage(t('loadingImage', i + 1));
            chapter.image = await generateImage(chapter.imagePrompt);
          }
          storyData.chapters.push(chapter);
        }
      } else {
        // Single page stories (colorful_single, text_only, coloring_single)
        setLoadingMessage(t('loadingStory'));
        const singleStory = await generateSingleStory(storyTopic, selectedLanguage, selectedStyle);
        storyData.title = singleStory.title;
        storyData.content = singleStory.content;
        storyData.moral = singleStory.moral;

        if (selectedBookType === 'colorful_single') {
          setLoadingMessage(t('loadingCover'));
          storyData.image = await generateImage(singleStory.imagePrompt);
          setLoadingMessage(t('loadingAudio'));
          storyData.audio = await generateSpeech(singleStory.content, selectedLanguage);
        } else if (selectedBookType === 'coloring_single') {
          setLoadingMessage(t('loadingColoring'));
          storyData.coloringPage = await generateImage(singleStory.coloringPrompt);
        }
      }
      
      setGeneratedStory(storyData);
      setCurrentPage('story');

    } catch (e: any) {
      console.error("Story generation failed:", e);
      setError(e.message || t('errorGeneric'));
    } finally {
      setLoading(false);
      setLoadingMessage('');
    }
  }, [selectedBookType, storyTopic, selectedLanguage, selectedStyle, stopAudio]);

  const handleSaveStory = useCallback(async (storyToSave: Story) => {
    if (!currentUser) {
      setError(t('saveStoryErrorGeneric'));
      return;
    }

    try {
      // Compress images before saving to Firestore to avoid exceeding document size limits
      const compressedStory: Story = { ...storyToSave };
      if (compressedStory.image) {
        compressedStory.image = await compressImage(compressedStory.image);
      }
      if (compressedStory.coloringPage) {
        compressedStory.coloringPage = await compressImage(compressedStory.coloringPage);
      }
      if (compressedStory.chapters) {
        for (const chapter of compressedStory.chapters) {
          if (chapter.image) {
            chapter.image = await compressImage(chapter.image);
          }
        }
      }

      await addDoc(collection(db, `users/${currentUser.uid}/stories`), {
        ...compressedStory,
        createdAt: serverTimestamp(),
        userId: currentUser.uid,
      });
      alert(t('saveStorySuccess'));
    } catch (e: any) {
      console.error("Error saving story:", e);
      if (e.message.includes('bigger than maximum allowed')) {
        setError(t('saveStoryErrorBig'));
      } else {
        setError(t('saveStoryErrorGeneric'));
      }
    }
  }, [currentUser]);

  const handleReadStory = useCallback((story: Story) => {
    setGeneratedStory({ ...story, currentPageIndex: 0 });
    setCurrentPage('story');
  }, []);

  const handleLanguageChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
    localStorage.setItem('uiLanguage', newLang);
  }, []);


  // --- Coloring Page Logic ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [brushColor, setBrushColor] = useState<string>('#000000');
  const [brushSize, setBrushSize] = useState<number>(5);
  const [isErasing, setIsErasing] = useState<boolean>(false);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const lastPoint = useRef<{ x: number, y: number } | null>(null);

  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !generatedStory?.coloringPage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = generatedStory.coloringPage;
    img.onload = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const aspectRatio = img.width / img.height;
      let targetWidth = parent.clientWidth * 0.9;
      let targetHeight = targetWidth / aspectRatio;

      if (targetHeight > window.innerHeight * 0.7) {
        targetHeight = window.innerHeight * 0.7;
        targetWidth = targetHeight * aspectRatio;
      }
      
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
  }, [generatedStory?.coloringPage]);

  useEffect(() => {
    if (currentPage === 'coloring' && generatedStory?.coloringPage) {
      setupCanvas();
    }
  }, [currentPage, generatedStory?.coloringPage, setupCanvas]);

  const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsDrawing(true);
    lastPoint.current = getCanvasPoint(e);
  }, []);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentPoint = getCanvasPoint(e);
    if (!currentPoint || !lastPoint.current) return;

    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(currentPoint.x, currentPoint.y);
    ctx.strokeStyle = isErasing ? '#FFFFFF' : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPoint.current = currentPoint;
  }, [isDrawing, isErasing, brushColor, brushSize]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
    lastPoint.current = null;
  }, []);

  const resetColoring = useCallback(() => {
    setupCanvas();
  }, [setupCanvas]);

  const saveColoringArtwork = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas && generatedStory?.title) {
      const dataURL = canvas.toDataURL('image/png');
      downloadFile(dataURL, `coloring-artwork-${generatedStory.title}.png`, 'image/png');
    }
  }, [generatedStory?.title]);

  // LaTeX PDF Download
  const generateLatexContent = useCallback((story: Story) => {
    let latexContent = `
\\documentclass{article}
\\usepackage{graphicx}
\\usepackage{geometry}
\\usepackage{titlesec}
\\usepackage{fancyhdr}
\\usepackage{hyperref}
\\usepackage{xurl} % For better URL breaks
\\geometry{a4paper, margin=1in}
\\graphicspath{{./}} % Assume images are in the same directory or adjust path

% Custom title style
\\titleformat{\\section}[display]
  {\\normalfont\\huge\\bfseries\\centering}{\\thesection}{1em}{}
\\titleformat{\\subsection}[hang]
  {\\normalfont\\Large\\bfseries}{\\thesubsection}{1em}{}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyhead[L]{${escapeLatex(story.title)}}
\\fancyfoot[C]{\\thepage}
\\renewcommand{\\headrulewidth}{0.4pt}
\\renewcommand{\\footrulewidth}{0.4pt}

\\begin{document}

\\begin{center}
  {\\Huge\\bfseries ${escapeLatex(story.title)}} \\\\
  \\vspace{0.5cm}
  {\\Large\\itshape A story for children} \\\\
  \\vspace{1cm}
`;

    if (story.bookType !== 'text_only' && story.image) {
      latexContent += `
  \\includegraphics[width=0.8\\textwidth]{{${story.title.replace(/[^a-zA-Z0-9]/g, '')}-cover.png}} \\\\
  \\vspace{1cm}
`;
    }

    latexContent += `
\\end{center}

\\newpage

`;

    if (story.bookType === 'long_story_5_page' && story.chapters) {
      story.chapters.forEach((chapter, index) => {
        latexContent += `
\\section*{${t('chapter')} ${index + 1}: ${escapeLatex(chapter.title)}}
\\addcontentsline{toc}{section}{Chapter ${index + 1}: ${escapeLatex(chapter.title)}}

${escapeLatex(chapter.content)}

`;
        if (chapter.image) {
          latexContent += `
\\begin{center}
  \\includegraphics[width=0.8\\textwidth]{{${story.title.replace(/[^a-zA-Z0-9]/g, '')}-chapter-${index + 1}.png}}
\\end{center}

`;
        }
        if (index < story.chapters!.length - 1) {
          latexContent += '\\newpage\n';
        }
      });
    } else if (story.content) {
      latexContent += `
\\section*{${t('storyTitle')}}
${escapeLatex(story.content)}

`;
      if (story.image) {
        latexContent += `
\\begin{center}
  \\includegraphics[width=0.8\\textwidth]{{${story.title.replace(/[^a-zA-Z0-9]/g, '')}-main.png}}
\\end{center}

`;
      }
    }

    latexContent += `
\\section*{${t('lessonLearned')}}
${escapeLatex(story.moral)}

\\end{document}
`;
    return latexContent;
  }, [selectedLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownloadPDF = useCallback((story: Story) => {
    const latexContent = generateLatexContent(story);
    downloadFile(latexContent, `${story.title.replace(/[^a-zA-Z0-9]/g, '')}.tex`, 'application/x-tex');
    setShowDownloadInfo(true);
  }, [generateLatexContent]);


  // Main App Rendering
  const renderHomePage = () => (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] p-4 sm:p-8">
      <h1 className="text-5xl sm:text-7xl font-extrabold text-purple-800 text-center mb-4 leading-tight">
        {t('appTitle')}
        <span className="block text-3xl sm:text-4xl font-normal text-pink-600">{t('appSubtitle')}</span>
      </h1>
      <p className="text-lg sm:text-xl text-gray-600 text-center mb-12 max-w-2xl">
        {t('tagline')}
      </p>

      <div className="flex flex-col sm:flex-row gap-6">
        <button
          onClick={() => setCurrentPage('create')}
          className={`${BTN_PRIMARY} flex items-center justify-center text-lg sm:text-xl p-6 min-w-[280px]`}
        >
          <Sparkles className="mr-3 w-7 h-7" /> {t('createBook')}
        </button>
        <button
          onClick={() => setCurrentPage('library')}
          className={`${BTN_SECONDARY} flex items-center justify-center text-lg sm:text-xl p-6 min-w-[280px]`}
        >
          <Library className="mr-3 w-7 h-7" /> {t('myLibrary')}
        </button>
      </div>
    </div>
  );

  const renderCreateBookPage = () => (
    <div className="min-h-screen p-4 sm:p-8 bg-gradient-to-br from-blue-50 to-purple-50">
      <button onClick={() => setCurrentPage('home')} className={`${BTN_GHOST} mb-6 flex items-center`}>
        <Home className="mr-2" /> {t('backHome')}
      </button>

      <h2 className="text-4xl font-bold text-purple-700 mb-8 text-center sm:text-left">
        {t('magicBookMachine')}
      </h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">{t('error')}</strong>
          <span className="block sm:inline ml-2">{error}</span>
          <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}>
            <X className="h-6 w-6 text-red-500 cursor-pointer" />
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* Step 1: Choose Book Type */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border-t-4 border-purple-500">
          <h3 className="text-2xl font-semibold text-purple-800 mb-4 flex items-center">
            <BookA className="mr-3 text-purple-500" /> {t('step1BookType')}
          </h3>
          <div className="grid grid-cols-1 gap-4">
            {BOOK_TYPES.map((type) => {
              const Icon = type.icon;
              return (
                <label
                  key={type.id}
                  className={`flex items-start p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 
                              ${selectedBookType === type.id ? 'border-purple-600 ring-4 ring-purple-200 shadow-lg' : 'border-gray-200 hover:border-purple-300'}
                              ${type.color}`} // Using type.color for card background/text
                >
                  <input
                    type="radio"
                    name="bookType"
                    value={type.id}
                    checked={selectedBookType === type.id}
                    onChange={(e) => setSelectedBookType(e.target.value as BookTypeConfig['id'])}
                    className="mt-1 mr-3 h-5 w-5 text-purple-600 focus:ring-purple-500"
                  />
                  <div className="flex-grow">
                    <span className="font-bold text-lg flex items-center">
                      <Icon className="mr-2 h-6 w-6" /> {t(type.labelKey as keyof typeof DICTIONARY['en'])}
                    </span>
                    <p className="text-sm text-gray-700 mt-1">{t(type.descKey as keyof typeof DICTIONARY['en'])}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Step 2: Topic */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border-t-4 border-blue-500">
          <h3 className="text-2xl font-semibold text-blue-800 mb-4 flex items-center">
            <Wand2 className="mr-3 text-blue-500" /> {t('step2Topic')}
          </h3>
          <textarea
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 transition-colors text-lg"
            rows={4}
            placeholder={t('topicPlaceholder')}
            value={storyTopic}
            onChange={(e) => setStoryTopic(e.target.value)}
          ></textarea>
        </div>

        {/* Step 3 & 4: Language and Style */}
        <div className="bg-white rounded-2xl shadow-xl p-6 border-t-4 border-pink-500 md:col-span-2 lg:col-span-1">
          <h3 className="text-2xl font-semibold text-pink-800 mb-4 flex items-center">
            <Globe className="mr-3 text-pink-500" /> {t('step3Language')}
          </h3>
          <select
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-pink-500 focus:border-pink-500 transition-colors text-lg mb-8"
            value={selectedLanguage}
            onChange={handleLanguageChange}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>

          <h3 className="text-2xl font-semibold text-pink-800 mb-4 flex items-center">
            <Palette className="mr-3 text-pink-500" /> {t('step4Style')}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {STYLES.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedStyle(style.id)}
                className={`p-3 rounded-lg text-sm font-semibold transition-all duration-200 
                            ${selectedStyle === style.id ? `bg-gradient-to-br ${style.color} text-white shadow-lg ring-4 ring-pink-200` : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                {style.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="text-center mt-12 mb-8">
        <button
          onClick={handleCreateBook}
          disabled={loading || !selectedBookType || !storyTopic}
          className={`${BTN_PRIMARY} text-2xl px-12 py-4 flex items-center justify-center mx-auto min-w-[300px]`}
        >
          {loading ? (
            <Loader className="animate-spin mr-4 h-7 w-7" />
          ) : (
            <Sparkles className="mr-4 h-7 w-7" />
          )}
          {loading ? t('loading') : t('createMyBook')}
        </button>
        {loading && <p className="mt-4 text-purple-700 text-lg animate-pulse">{loadingMessage}</p>}
      </div>
    </div>
  );

  const renderLibraryPage = () => (
    <div className="min-h-screen p-4 sm:p-8 bg-gradient-to-br from-green-50 to-blue-50">
      <button onClick={() => setCurrentPage('home')} className={`${BTN_GHOST} mb-6 flex items-center`}>
        <Home className="mr-2" /> {t('backHome')}
      </button>
      <h2 className="text-4xl font-bold text-green-700 mb-8 text-center sm:text-left">
        <Library className="inline-block mr-4 h-10 w-10" /> {t('myLibrary')}
      </h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">{t('error')}</strong>
          <span className="block sm:inline ml-2">{error}</span>
          <span className="absolute top-0 bottom-0 right-0 px-4 py-3" onClick={() => setError(null)}>
            <X className="h-6 w-6 text-red-500 cursor-pointer" />
          </span>
        </div>
      )}

      {libraryStories.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl shadow-lg border border-gray-100">
          <p className="text-xl text-gray-600 mb-6">{t('noStories')}</p>
          <button onClick={() => setCurrentPage('create')} className={BTN_PRIMARY}>
            <Sparkles className="inline-block mr-2" /> {t('createBookBtn')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {libraryStories.map((story) => (
            <div key={story.id} className="bg-white rounded-2xl shadow-lg p-6 flex flex-col items-center text-center">
              {story.image && (
                <img src={story.image} alt={story.title} className="w-full h-48 object-cover rounded-xl mb-4 shadow-md" />
              )}
              {story.coloringPage && !story.image && (
                <img src={story.coloringPage} alt={story.title} className="w-full h-48 object-cover rounded-xl mb-4 shadow-md bg-gray-50" />
              )}
              {!story.image && !story.coloringPage && (
                <div className="w-full h-48 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl mb-4 flex items-center justify-center text-gray-400 text-6xl">
                  <BookOpen className="w-20 h-20" />
                </div>
              )}
              <h3 className="text-2xl font-bold text-purple-700 mb-2">{story.title}</h3>
              <p className="text-sm text-gray-500 mb-4 flex items-center gap-1">
                {BOOK_TYPES.find(b => b.id === story.bookType)?.labelKey ? t(BOOK_TYPES.find(b => b.id === story.bookType)!.labelKey as keyof typeof DICTIONARY['en']) : story.bookType}
                <span className="mx-2 text-gray-300">|</span>
                {LANGUAGES.find(l => l.code === story.language)?.label || story.language}
                <span className="mx-2 text-gray-300">|</span>
                {STYLES.find(s => s.id === story.style)?.label || story.style}
              </p>
              <button onClick={() => handleReadStory(story)} className={`${BTN_PRIMARY} mt-auto`}>
                <BookOpen className="inline-block mr-2" /> {t('readBook')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderStoryViewer = () => {
    if (!generatedStory) return null;

    const isMultiPage = generatedStory.bookType === 'long_story_5_page';
    const currentChapter = isMultiPage && generatedStory.chapters ? generatedStory.chapters[generatedStory.currentPageIndex || 0] : null;

    const displayTitle = isMultiPage ? currentChapter?.title : generatedStory.title;
    const displayContent = isMultiPage ? currentChapter?.content : generatedStory.content;
    const displayImage = isMultiPage ? currentChapter?.image : generatedStory.image;
    const displayMoral = generatedStory.moral;
    const displayAudio = isMultiPage ? currentChapter?.audio : generatedStory.audio;

    const totalPages = isMultiPage && generatedStory.chapters ? generatedStory.chapters.length : 1;
    const currentPageNum = (generatedStory.currentPageIndex || 0) + 1;

    const navigatePage = (direction: 'prev' | 'next') => {
      stopAudio();
      setGeneratedStory(prev => {
        if (!prev) return null;
        let newIndex = prev.currentPageIndex !== undefined ? prev.currentPageIndex : 0;
        if (direction === 'prev') {
          newIndex = Math.max(0, newIndex - 1);
        } else {
          newIndex = Math.min(totalPages - 1, newIndex + 1);
        }
        return { ...prev, currentPageIndex: newIndex };
      });
    };

    return (
      <div className="min-h-screen flex flex-col">
        {/* Fixed Header with Controls */}
        <div className="fixed top-0 left-0 right-0 z-10 bg-white shadow-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button onClick={() => { setCurrentPage('home'); stopAudio(); }} className={`${NAV_BTN_BASE} text-gray-700 hover:bg-gray-100`}>
              <Home className="w-5 h-5" /> <span className="hidden sm:inline">{t('storyControlsHome')}</span>
            </button>
            {generatedStory.bookType === 'colorful_single' && generatedStory.coloringPage && (
              <button onClick={() => { setCurrentPage('coloring'); stopAudio(); }} className={`${NAV_BTN_BASE} text-gray-700 hover:bg-gray-100`}>
                <Palette className="w-5 h-5" /> <span className="hidden sm:inline">{t('storyControlsColoring')}</span>
              </button>
            )}
            {generatedStory.bookType === 'coloring_single' && generatedStory.coloringPage && (
              <button onClick={() => { setCurrentPage('coloring'); stopAudio(); }} className={`${NAV_BTN_BASE} text-gray-700 hover:bg-gray-100`}>
                <Palette className="w-5 h-5" /> <span className="hidden sm:inline">{t('storyControlsColoring')}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!generatedStory.id && ( // Only show Save button if not already saved
              <button onClick={() => handleSaveStory(generatedStory)} className={`${NAV_BTN_BASE} bg-purple-100 text-purple-700 hover:bg-purple-200`}>
                <Save className="w-5 h-5" /> <span className="hidden sm:inline">{t('storyControlsSave')}</span>
              </button>
            )}
            <button onClick={() => handleDownloadPDF(generatedStory)} className={`${NAV_BTN_BASE} bg-blue-100 text-blue-700 hover:bg-blue-200`}>
              <Download className="w-5 h-5" /> <span className="hidden sm:inline">{t('storyControlsDownloadPDF')}</span>
            </button>
          </div>
        </div>

        {/* Story Content Area */}
        <div className="flex-grow p-4 sm:p-8 pt-20 sm:pt-24 bg-gradient-to-br from-yellow-50 to-orange-50 overflow-auto">
          <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-2xl p-6 sm:p-10 border-4 border-yellow-200">
            <h2 className="text-4xl sm:text-5xl font-extrabold text-orange-800 text-center mb-6 leading-tight">
              {displayTitle}
            </h2>

            {displayImage && (generatedStory.bookType !== 'text_only') && (
              <div className="mb-6 sm:mb-8 rounded-2xl overflow-hidden shadow-xl border-2 border-yellow-100">
                <img src={displayImage} alt={displayTitle} className="w-full object-cover max-h-96" />
              </div>
            )}

            <p className="text-lg sm:text-xl text-gray-800 leading-relaxed whitespace-pre-wrap mb-6 sm:mb-8">
              {displayContent}
            </p>
            
            {(isMultiPage && currentPageNum === totalPages) || !isMultiPage ? (
              <>
                <h3 className="text-2xl sm:text-3xl font-bold text-green-700 mb-3 flex items-center">
                  <BookOpen className="mr-3" /> {t('lessonLearned')}
                </h3>
                <p className="text-md sm:text-lg text-gray-700 italic border-l-4 border-green-300 pl-4 py-2">
                  {displayMoral}
                </p>
              </>
            ) : null}


            {displayAudio && (
              <div className="mt-8 flex items-center justify-center p-4 bg-purple-50 rounded-xl shadow-inner border border-purple-200">
                <button
                  onClick={() => toggleAudio(displayAudio)}
                  className="bg-purple-600 text-white p-4 rounded-full shadow-lg hover:bg-purple-700 transition-colors active:scale-95 flex items-center justify-center"
                >
                  {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7" />}
                </button>
                <span className="ml-4 text-xl font-semibold text-purple-800">{t('aiNarration')}</span>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer with Navigation */}
        {isMultiPage && (
          <div className="fixed bottom-0 left-0 right-0 z-10 bg-white shadow-lg p-3 sm:p-4 flex items-center justify-between border-t border-gray-200">
            <button
              onClick={() => navigatePage('prev')}
              disabled={(generatedStory.currentPageIndex || 0) === 0}
              className={`${BTN_SECONDARY} flex items-center text-lg sm:text-xl`}
            >
              <ChevronLeft className="mr-2 h-6 w-6" /> {t('previous')}
            </button>
            <span className="text-lg sm:text-xl font-semibold text-gray-700">
              {t('pageOf', currentPageNum, totalPages)}
            </span>
            <button
              onClick={() => navigatePage('next')}
              disabled={(generatedStory.currentPageIndex || 0) === totalPages - 1}
              className={`${BTN_SECONDARY} flex items-center text-lg sm:text-xl`}
            >
              {t('next')} <ChevronRight className="ml-2 h-6 w-6" />
            </button>
          </div>
        )}

        {showDownloadInfo && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 max-w-lg w-full text-center">
              <h3 className="text-3xl font-bold text-blue-700 mb-4 flex items-center justify-center">
                <BadgeInfo className="mr-3 text-blue-500 w-8 h-8" /> {t('downloadSuccess1')}
              </h3>
              <p className="text-lg text-gray-700 mb-2 font-bold">{t('downloadSuccess2')}</p>
              <p className="text-md text-gray-600 mb-6">{t('downloadSuccess3')}</p>
              <a href="https://www.overleaf.com/" target="_blank" rel="noopener noreferrer" className={`${BTN_PRIMARY} mt-4`}>
                Go to Overleaf
              </a>
              <button onClick={() => setShowDownloadInfo(false)} className={`${BTN_SECONDARY} mt-4 ml-4`}>
                {t('ok')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderColoringPage = () => {
    if (!generatedStory || (!generatedStory.coloringPage && !generatedStory.image)) return null;

    const sourceImage = generatedStory.coloringPage || generatedStory.image;
    if (!sourceImage) return null; // Should not happen if previous check passed

    return (
      <div className="min-h-screen flex flex-col">
        {/* Fixed Header with Controls */}
        <div className="fixed top-0 left-0 right-0 z-10 bg-white shadow-lg p-3 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <button onClick={() => setCurrentPage('story')} className={`${NAV_BTN_BASE} text-gray-700 hover:bg-gray-100`}>
            <ChevronLeft className="w-5 h-5" /> <span className="hidden sm:inline">{t('backToStory')}</span>
          </button>
          <h2 className="text-xl sm:text-2xl font-bold text-purple-700">
            {t('coloringCorner', generatedStory.title)}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={saveColoringArtwork} className={`${NAV_BTN_BASE} bg-green-100 text-green-700 hover:bg-green-200`}>
              <Download className="w-5 h-5" /> <span className="hidden sm:inline">{t('saveArtwork')}</span>
            </button>
            <button onClick={resetColoring} className={`${NAV_BTN_BASE} bg-red-100 text-red-700 hover:bg-red-200`}>
              <RotateCcw className="w-5 h-5" /> <span className="hidden sm:inline">{t('reset')}</span>
            </button>
          </div>
        </div>

        {/* Coloring Canvas Area */}
        <div className="flex-grow p-4 sm:p-8 pt-20 sm:pt-24 flex flex-col items-center bg-gradient-to-br from-indigo-50 to-purple-50">
          <p className="text-gray-600 text-lg mb-4">{t('useTouch')}</p>
          <div className="bg-white rounded-2xl shadow-xl border-4 border-indigo-200 p-2 sm:p-4 overflow-hidden max-w-full">
            <canvas
              ref={canvasRef}
              className="touch-none block mx-auto"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
            />
          </div>
        </div>

        {/* Sticky Footer with Coloring Controls */}
        <div className="fixed bottom-0 left-0 right-0 z-10 bg-white shadow-lg p-3 sm:p-4 flex flex-wrap items-center justify-around gap-4 border-t border-gray-200">
          {/* Color Picker */}
          <div className="flex items-center gap-2">
            <label htmlFor="color-picker" className="sr-only">Choose Color</label>
            <input
              type="color"
              id="color-picker"
              value={brushColor}
              onChange={(e) => { setBrushColor(e.target.value); setIsErasing(false); }}
              className="w-10 h-10 rounded-full border-2 border-gray-300 cursor-pointer"
            />
          </div>

          {/* Eraser Button */}
          <button
            onClick={() => setIsErasing(prev => !prev)}
            className={`${NAV_BTN_BASE} ${isErasing ? 'bg-red-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
          >
            <Eraser className="w-5 h-5" /> {t('eraser')}
          </button>

          {/* Brush Size Slider */}
          <div className="flex items-center gap-2 w-full sm:w-auto max-w-xs">
            <span className="text-gray-700 font-bold text-sm min-w-[80px] text-center">{t('brushSize')}</span>
            <input
              type="range"
              min="1"
              max="50"
              value={brushSize}
              onChange={(e) => setBrushSize(parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer range-lg accent-purple-600"
            />
            <span className="text-gray-700 text-sm font-semibold min-w-[20px] text-right">{brushSize}</span>
          </div>
        </div>
      </div>
    );
  };


  return (
    <div className="App min-h-screen">
      {/* Dynamic Content Rendering */}
      {currentPage === 'home' && renderHomePage()}
      {currentPage === 'create' && renderCreateBookPage()}
      {currentPage === 'library' && renderLibraryPage()}
      {currentPage === 'story' && renderStoryViewer()}
      {currentPage === 'coloring' && renderColoringPage()}
    </div>
  );
};

export default App;