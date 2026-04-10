
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, ChatMessage } from '../types';

// Constants
// Using 'gemini-2.0-flash' for reliable multimodal video analysis with high throughput
const FILE_MODEL_NAME = 'gemini-2.0-flash';

// Schema definition for the structured output
const analysisSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "A concise title for the video content analyzed." },
    summary: { type: Type.STRING, description: "A brief 2-sentence hook/overview." },
    detailedSummary: { 
      type: Type.STRING, 
      description: "A comprehensive, multiparagraph educational note. STRICTLY OBJECTIVE. No 'the speaker says'. Contains all hard data, formulas, and concepts." 
    },
    keyTopics: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of 3-5 key topics covered."
    },
    steps: {
      type: Type.ARRAY,
      description: "A step-by-step summary of the process shown in the video.",
      items: {
        type: Type.OBJECT,
        properties: {
          stepNumber: { type: Type.INTEGER, description: "The sequential number of the step." },
          title: { type: Type.STRING, description: "Title of the step." },
          subcopy: { type: Type.STRING, description: "Detailed explanation or subcopy of the step." },
          keyShortcuts: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Keyboard shortcuts used in this step." },
          keyMenuClicks: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Menu items or buttons clicked in this step." }
        },
        required: ["stepNumber", "title", "subcopy", "keyShortcuts", "keyMenuClicks"]
      }
    }
  },
  required: ["title", "summary", "detailedSummary", "keyTopics", "steps"]
};

// Helper to get video duration from file
const getVideoDuration = (file: File): Promise<string> => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      const totalSeconds = Math.floor(video.duration);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      resolve(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };
    video.onerror = () => {
      resolve("Unknown");
    };
    video.src = URL.createObjectURL(file);
  });
};

export const analyzeVideo = async (file: File, log: (msg: string, type?: 'info'|'warning'|'error'|'success') => void): Promise<AnalysisResult> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
      log(`[AI] Error: API Key missing.`, 'error');
      throw new Error("API Key is missing.");
  }

  log(`[AI] Initializing Gemini client (${FILE_MODEL_NAME})...`, 'info');

  // 1. Get Duration for Prompt Constraint
  log(`[SYSTEM] Analyzing video metadata...`, 'info');
  const durationStr = await getVideoDuration(file);
  log(`[SYSTEM] DETECTED DURATION: ${durationStr}`, 'success');

  const ai = new GoogleGenAI({ apiKey });
  
  log(`[AI] Encoding video buffer (${(file.size / 1024 / 1024).toFixed(2)} MB)...`, 'info');
  const base64Data = await fileToGenerativePart(file);
  log(`[AI] Buffer encoding complete. Payload ready.`, 'success');

  // Enhanced prompt with DURATION INJECTION
  const prompt = `
    Analyze this video for the purpose of creating a high-quality "Educational Study Guide".
    
    SYSTEM CONSTRAINTS:
    - TARGET VIDEO DURATION: **${durationStr}**
    - You MUST output a transcript that starts at 00:00 and ends exactly at ${durationStr}.
    
    CRITICAL INSTRUCTION:
    - Do NOT stop analyzing detected at the 8-minute mark. 
    - You must Pace your token usage. Group the video into roughly 15-20 key "Chapters".
    - If you stop before ${durationStr}, the analysis is FAILED.
    - Explicitly look for the End Screen or Closing Remarks at ${durationStr}.

    TASK 1: GENERATE DETAILED CORE CONTENT SUMMARY
    - Write a comprehensive, multi-paragraph "Textbook Summary" of the content.
    - STRICT RULE: Do NOT mention "the speaker", "the narrator", "the video", or "the character". 
    - Write purely in OBJECTIVE FACTUAL statements. (e.g. Instead of "The speaker explains that E=mc^2", write "Energy equals mass times the speed of light squared (E=mc^2). This principle implies...")
    - Capture HARD DATA: If a chart shows "Revenue +20%", write "Revenue increased by 20%".

    TASK 2: GENERATE STEP-BY-STEP SUMMARY
    - Create a sequential list of ACTIONABLE steps shown in the video.
    - EXCLUDE any steps that describe "how you used to do it", "the old way", or introductory context. Focus ONLY on the core crux and the actual new method the video wants to teach.
    - Include the step number, title, and detailed subcopy.
    - IMPORTANT: In the 'subcopy' text, you MUST wrap major actions, button names, or menu words (like "Edit", "Select all With", "Properties") in double asterisks (e.g., **Edit**) so they can be highlighted.
    - Extract and list any keyboard shortcuts (keyShortcuts) and UI menu clicks (keyMenuClicks) used in each step.

    OUTPUT FORMAT: JSON matching the provided schema.
  `;

  log(`[AI] Transmitting payload to Google Neural Cloud...`, 'info');

  try {
    const response = await ai.models.generateContent({
      model: FILE_MODEL_NAME,
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType: file.type } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        maxOutputTokens: 65536, // Maximum buffer for long generation
      }
    });

    log(`[AI] Response received. Decoding JSON structure...`, 'success');

    const text = response.text;
    if (!text) throw new Error("No response from Gemini.");
    
    const result = JSON.parse(text) as AnalysisResult;

    // Validation Check: Did we reach the end?
    if (result.steps && result.steps.length > 0) {
      const lastStep = result.steps[result.steps.length - 1];
      log(`[DEBUG] AI generated ${result.steps.length} steps. Last step: ${lastStep.title}`, 'info');
    }

    return result;
  } catch (error: any) {
    log(`[AI] Analysis failed: ${error.message}`, 'error');
    console.error("Gemini File Analysis Error:", error);
    throw error;
  }
};

async function fileToGenerativePart(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Content = base64String.split(',')[1];
      resolve(base64Content);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// CHAT FEATURE
export const chatWithVideoContext = async (
  history: ChatMessage[], 
  newMessage: string, 
  context: AnalysisResult
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });

  // Construct a system context from the analysis result
  const systemContext = `
    You are an AI Tutor. You have analyzed a video and here is the detailed structured data from it.
    Use this data to answer the user's questions.
    
    VIDEO TITLE: ${context.title}
    SUMMARY: ${context.detailedSummary}
    
    KEY STEPS:
    ${context.steps.map(s => `[Step ${s.stepNumber}] ${s.title}: ${s.subcopy}`).join('\n')}
    
    INSTRUCTIONS:
    - Answer based ONLY on the video content provided above.
    - Be helpful, concise, and educational.
  `;

  // Convert internal history format to Gemini format
  const chatHistory = history.map(h => ({
    role: h.role === 'model' ? 'model' : 'user',
    parts: [{ text: h.text }]
  }));

  const chat = ai.chats.create({
    model: FILE_MODEL_NAME,
    config: {
      systemInstruction: systemContext,
    },
    history: chatHistory
  });

  const result = await chat.sendMessage({ message: newMessage });
  return result.text || "I couldn't generate a response.";
};
