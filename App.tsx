
import React, { useState, useRef, useEffect } from 'react';
import { Upload, Activity, Cpu, AlertTriangle, FileVideo, Terminal as TerminalIcon, FileText, ChevronUp, ChevronDown, BookOpen, MessageSquare, ArrowLeft, Send } from 'lucide-react';
import { analyzeVideo, chatWithVideoContext } from './services/geminiService';
import { AnalysisResult, AppState, VideoMetadata, LogEntry, LogType, ChatMessage } from './types';
import { NeonButton, GlitchText, Panel } from './components/ui/FuturisticComponents';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [videoData, setVideoData] = useState<VideoMetadata | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progressText, setProgressText] = useState('SYSTEM READY');
  const [progressValue, setProgressValue] = useState(0); // 0 to 100

  // Terminal State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isTerminalOpen, setIsTerminalOpen] = useState(true);
  const terminalEndRef = useRef<HTMLDivElement>(null);
  
  // Chat State
  const [viewMode, setViewMode] = useState<'DASHBOARD' | 'CHAT'>('DASHBOARD');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll terminal
  useEffect(() => {
    if (isTerminalOpen && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isTerminalOpen]);

  // Auto-scroll chat
  useEffect(() => {
    if (viewMode === 'CHAT' && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatHistory, viewMode]);

  const addLog = (message: string, type: LogType = 'info') => {
    const entry: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      message,
      type
    };
    setLogs(prev => [...prev, entry]);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideoData({
        name: file.name,
        size: file.size,
        type: file.type,
        file: file
      });
      setError(null);
      addLog(`File loaded: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`, 'success');
      
      // Automatically start analysis
      startFileAnalysis(file);
    }
  };

  const startFileAnalysis = async (fileToAnalyze?: File) => {
    const targetFile = fileToAnalyze || videoData?.file;
    if (!targetFile) return;

    setAppState(AppState.PROCESSING);
    setProgressText('INITIALIZING UPLOAD...');
    setProgressValue(5);
    addLog(`Starting analysis sequence for ${targetFile.name}...`, 'info');

    try {
      // Fake progress incrementer to show activity during the "blind" upload phase
      const progressInterval = setInterval(() => {
        setProgressValue(prev => {
           if (prev >= 90) return prev;
           return prev + Math.random() * 5;
        });
      }, 500);

      const result = await analyzeVideo(targetFile, (msg, type) => {
        addLog(msg, type);
        // Simple heuristic to update the big progress text based on log messages
        if (msg.includes("Encoding")) {
             setProgressText("ENCODING VIDEO DATA...");
             setProgressValue(20);
        }
        if (msg.includes("Transmitting")) {
             setProgressText("TRANSMITTING PAYLOAD...");
             setProgressValue(40);
        }
        if (msg.includes("Response")) {
             setProgressText("DECODING NEURAL RESPONSE...");
             setProgressValue(95);
        }
      });
      
      clearInterval(progressInterval);
      setProgressValue(100);
      setAnalysis(result);
      setAppState(AppState.COMPLETE);
      addLog(`Analysis complete. Report generated.`, 'success');
    } catch (err: any) {
      setError(err.message || "Unknown error occurred during analysis.");
      setAppState(AppState.ERROR);
      addLog(`Analysis failed: ${err.message}`, 'error');
    }
  };

  const downloadReport = () => {
    if (!analysis) return;
    addLog(`Generating Markdown report...`, 'info');

    let mdContent = `# ${analysis.title}\n\n`;
    mdContent += `> ${analysis.summary}\n\n`;
    mdContent += `## CORE EDUCATIONAL SUMMARY\n\n`;
    mdContent += `${analysis.detailedSummary}\n\n`;
    mdContent += `**Key Topics:** ${analysis.keyTopics.join(', ')}\n\n`;
    mdContent += `---\n\n`;
    
    if (analysis.steps && analysis.steps.length > 0) {
      mdContent += `## Step-by-Step Summary\n\n`;
      analysis.steps.forEach((step) => {
        mdContent += `### Step ${step.stepNumber}: ${step.title}\n`;
        mdContent += `${step.subcopy}\n\n`;
        if (step.keyShortcuts && step.keyShortcuts.length > 0) {
          mdContent += `**Shortcuts:** ${step.keyShortcuts.join(', ')}\n`;
        }
        if (step.keyMenuClicks && step.keyMenuClicks.length > 0) {
          mdContent += `**Menu Clicks:** ${step.keyMenuClicks.join(', ')}\n`;
        }
        mdContent += `\n`;
      });
      mdContent += `---\n\n`;
    }

    const blob = new Blob([mdContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `OMNIVIS_CORE_${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addLog(`Report downloaded successfully.`, 'success');
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !analysis) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: chatInput,
      timestamp: new Date()
    };

    setChatHistory(prev => [...prev, userMsg]);
    setChatInput('');
    setIsChatLoading(true);

    try {
      const responseText = await chatWithVideoContext(chatHistory, userMsg.text, analysis);
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      setChatHistory(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
      addLog("Chat Error: Could not get response", 'error');
    } finally {
      setIsChatLoading(false);
    }
  };

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setVideoData(null);
    setAnalysis(null);
    setError(null);
    setProgressValue(0);
    setChatHistory([]);
    setViewMode('DASHBOARD');
    addLog(`System reset. Ready for new task.`, 'info');
  };

  const renderHighlightedText = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <span key={i} className="text-neon-g font-bold bg-neon-g/10 px-1.5 py-0.5 rounded border border-neon-g/20">
            {part.slice(2, -2)}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="min-h-screen font-sans text-gray-200 selection:bg-neon-r selection:text-white pb-[300px]">
      {/* Background Grid */}
      <div className="fixed inset-0 z-[-1] bg-[linear-gradient(rgba(10,10,10,1)_1px,transparent_1px),linear-gradient(90deg,rgba(10,10,10,1)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20 pointer-events-none"></div>
      
      {/* Header */}
      <header className="p-6 border-b border-white/10 bg-black/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-neon-g to-neon-b rounded flex items-center justify-center">
               <Activity className="text-black w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold tracking-tighter">
              OMNI<span className="text-neon-g">VIS</span> <span className="text-xs font-mono text-gray-500 ml-2">v2.5.0</span>
            </h1>
          </div>
          <div className="flex gap-4 text-xs font-mono text-gray-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> SYSTEM OPTIMAL</span>
            <span className="hidden md:flex items-center gap-1"><Cpu className="w-3 h-3" /> MULTIMODAL CORE</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
          
          {/* IDLE STATE: INPUT */}
          {appState === AppState.IDLE && (
            <div 
              className="max-w-3xl mx-auto"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl md:text-6xl font-bold mb-4 tracking-tight">
                  <GlitchText text="PRECISION ANALYTICS" />
                </h2>
                <p className="text-xl text-gray-400 font-light">
                  Direct Frame-by-Frame Video Intelligence.
                  <br/><span className="text-neon-g text-sm font-mono">UPLOAD SOURCE &rarr; ANALYZE</span>
                </p>
              </div>

              <div className="grid gap-8">
                {/* Upload Panel with New Shine Border */}
                <Panel title="SOURCE ACQUISITION" className="bg-black/80">
                  <div className="flex flex-col gap-6">
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={`
                        border border-dashed border-gray-700/50 rounded-none p-12 text-center cursor-pointer
                        hover:border-white/20 hover:bg-white/5 transition-all group relative z-10
                        ${videoData ? 'border-white/40 bg-white/5' : ''}
                      `}
                    >
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="video/*" 
                        onChange={handleFileUpload} 
                      />
                      
                      {videoData ? (
                        <div>
                           <FileVideo className="w-16 h-16 mx-auto text-white mb-4" />
                           <p className="text-xl font-bold text-white tracking-wider">{videoData.name}</p>
                           <p className="text-sm text-gray-400 mt-2 font-mono">{(videoData.size / (1024*1024)).toFixed(2)} MB</p>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-16 h-16 mx-auto text-gray-600 group-hover:text-white transition-colors mb-4" />
                          <p className="text-lg font-semibold text-gray-300">Initialize Uplink</p>
                          <p className="text-sm text-gray-600 mt-2">MP4 / WEBM / MOV</p>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {videoData && (
                    <div className="mt-6 flex justify-center relative z-10">
                      <NeonButton onClick={() => startFileAnalysis()} color="cyan" className="w-full md:w-auto">
                        INITIATE SEQUENCE
                      </NeonButton>
                    </div>
                  )}
                </Panel>
              </div>

              {error && (
                <div 
                  className="mt-6 p-4 border border-red-500/50 bg-red-900/10 text-red-200 flex items-center gap-3"
                >
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  {error}
                </div>
              )}
            </div>
          )}

          {/* PROCESSING STATE WITH PROGRESS BAR */}
          {appState === AppState.PROCESSING && (
            <div
              className="flex flex-col items-center justify-center min-h-[50vh] max-w-xl mx-auto w-full"
            >
               <div className="relative w-32 h-32 mb-8">
                  <div className="absolute inset-0 border-4 border-gray-800 rounded-full"></div>
                  <div className="absolute inset-0 border-t-4 border-neon-g rounded-full"></div>
                  <div className="absolute inset-4 border-t-4 border-neon-b rounded-full reverse"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Cpu className="w-8 h-8 text-white" />
                  </div>
               </div>
               
               <h3 className="text-2xl font-mono text-neon-g mb-2 text-center">{progressText}</h3>
               
               {/* Progress Bar */}
               <div className="w-full h-2 bg-gray-900 border border-gray-700 mt-4 overflow-hidden relative">
                  <div 
                    style={{ width: `${progressValue}%` }}
                    className="h-full bg-neon-g absolute top-0 left-0"
                  />
                  {/* Stripes in progress bar */}
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(0,0,0,0.5)_25%,rgba(0,0,0,0.5)_50%,transparent_50%,transparent_75%,rgba(0,0,0,0.5)_75%,rgba(0,0,0,0.5))] bg-[size:10px_10px] opacity-50"></div>
               </div>
               <div className="flex justify-between w-full text-xs font-mono text-gray-500 mt-2">
                 <span>UPLOAD_PACKET_STREAM</span>
                 <span>{Math.round(progressValue)}%</span>
               </div>

               <p className="text-gray-500 font-mono text-sm mt-8">DO NOT CLOSE WINDOW</p>
            </div>
          )}

          {/* COMPLETE STATE: DASHBOARD & CHAT */}
          {appState === AppState.COMPLETE && analysis && (
            <div
              className="grid grid-cols-1 lg:grid-cols-3 gap-8"
            >
              {/* Sidebar: Meta Info & Controls */}
              <div className="lg:col-span-1 space-y-6">
                <Panel title="MISSION_CONTROL">
                  <h2 className="text-2xl font-bold text-white mb-2 leading-tight">{analysis.title}</h2>
                  <p className="text-gray-400 text-sm leading-relaxed mb-6 italic border-l-2 border-neon-b pl-3">{analysis.summary}</p>
                  
                  <div className="space-y-4 mb-6">
                    <h4 className="text-xs font-mono text-gray-500 uppercase">Topic Matrix</h4>
                    <div className="flex flex-wrap gap-2">
                      {analysis.keyTopics.map((topic, i) => (
                        <span key={i} className="px-2 py-1 bg-white/5 border border-white/10 text-xs text-neon-g font-mono">
                          #{topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <NeonButton onClick={downloadReport} color="cyan" className="w-full text-xs">
                       <span className="flex items-center justify-center gap-2">
                          <FileText className="w-4 h-4" /> DOWNLOAD CORE INTEL
                       </span>
                    </NeonButton>
                    <NeonButton onClick={resetApp} color="purple" className="w-full text-xs">
                       NEW ANALYSIS
                    </NeonButton>
                  </div>
                </Panel>
              </div>

              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                 
                 {/* VIEW SWITCHER */}
                 <div className="h-full">
                   {viewMode === 'DASHBOARD' ? (
                     <div
                        className="space-y-6"
                     >
                       {/* 1. DETAILED SUMMARY (Core Content) */}
                       <Panel title="CORE_INTEL // DETAILED_SUMMARY">
                          <div className="absolute top-6 right-6">
                             <button 
                               onClick={() => setViewMode('CHAT')}
                               className="flex items-center gap-2 px-3 py-1 bg-neon-b/20 border border-neon-b text-neon-b text-xs font-mono hover:bg-neon-b/40 transition-colors"
                             >
                                <MessageSquare className="w-3 h-3" /> ASK AI
                             </button>
                          </div>
                          <div className="flex items-start gap-4 mt-2">
                             <BookOpen className="w-6 h-6 text-neon-g mt-1 flex-shrink-0" />
                             <div className="prose prose-invert prose-sm max-w-none text-gray-300">
                                <p className="whitespace-pre-line leading-relaxed">
                                  {analysis.detailedSummary}
                                </p>
                             </div>
                          </div>
                       </Panel>

                       {/* 2. STEP-BY-STEP SUMMARY */}
                       {analysis.steps && analysis.steps.length > 0 && (
                         <Panel title="EXECUTION_PROTOCOL // STEP_BY_STEP">
                           <div className="space-y-6">
                             {analysis.steps.map((step, index) => (
                               <div key={index} className="relative pl-8 border-l border-white/10 pb-6 last:pb-0">
                                 <div className="absolute left-[-5px] top-1 w-2.5 h-2.5 bg-neon-g rounded-full shadow-[0_0_8px_#05d9e8]" />
                                 <div className="flex flex-col gap-2">
                                   <div className="flex items-center gap-3 flex-wrap">
                                     <span className="text-neon-g font-mono text-sm">STEP {step.stepNumber}</span>
                                     <h4 className="text-lg font-bold text-white">{step.title}</h4>
                                   </div>
                                   <p className="text-gray-300 text-sm leading-relaxed">{renderHighlightedText(step.subcopy)}</p>
                                   
                                   {(step.keyShortcuts.length > 0 || step.keyMenuClicks.length > 0) && (
                                     <div className="flex flex-wrap gap-3 mt-2">
                                       {step.keyShortcuts.map((shortcut, sIdx) => (
                                         <span key={`s-${sIdx}`} className="flex items-center gap-1 px-2 py-1 bg-white/5 border border-white/20 text-xs font-mono text-gray-300 rounded">
                                           <span className="text-neon-b">⌨</span> {shortcut}
                                         </span>
                                       ))}
                                       {step.keyMenuClicks.map((click, cIdx) => (
                                         <span key={`c-${cIdx}`} className="flex items-center gap-1 px-2 py-1 bg-white/5 border border-white/20 text-xs font-mono text-gray-300 rounded">
                                           <span className="text-neon-g">🖱</span> {click}
                                         </span>
                                       ))}
                                     </div>
                                   )}
                                 </div>
                               </div>
                             ))}
                           </div>
                         </Panel>
                       )}
                     </div>
                   ) : (
                     <div
                       className="h-full"
                     >
                       <Panel title="NEURAL_LINK // CHAT_MODE" className="h-[600px] flex flex-col">
                          <div className="absolute top-6 right-6">
                             <button 
                               onClick={() => setViewMode('DASHBOARD')}
                               className="flex items-center gap-2 px-3 py-1 bg-gray-800 border border-gray-600 text-gray-300 text-xs font-mono hover:bg-gray-700 transition-colors"
                             >
                                <ArrowLeft className="w-3 h-3" /> RETURN TO INTEL
                             </button>
                          </div>

                          <div 
                             ref={chatScrollRef}
                             className="flex-grow overflow-y-auto space-y-4 p-4 pr-2 custom-scrollbar my-4 bg-black/20"
                          >
                             {chatHistory.length === 0 && (
                                <div className="text-center text-gray-500 mt-20 italic">
                                   <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-20" />
                                   Ask questions about the video analysis. <br/>
                                   "What was the main takeaway?"<br/>
                                   "Explain the chart at 02:30"
                                </div>
                             )}
                             {chatHistory.map((msg) => (
                               <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                  <div className={`
                                    max-w-[80%] p-4 rounded-sm border text-sm
                                    ${msg.role === 'user' 
                                      ? 'bg-neon-b/10 border-neon-b/50 text-white rounded-br-none' 
                                      : 'bg-gray-900 border-gray-700 text-gray-300 rounded-bl-none'}
                                  `}>
                                     {msg.text}
                                  </div>
                               </div>
                             ))}
                             {isChatLoading && (
                               <div className="flex justify-start">
                                  <div className="bg-gray-900 border border-gray-700 p-4 rounded-sm flex gap-2">
                                     <span className="w-2 h-2 bg-neon-g rounded-full animate-bounce"></span>
                                     <span className="w-2 h-2 bg-neon-g rounded-full animate-bounce delay-100"></span>
                                     <span className="w-2 h-2 bg-neon-g rounded-full animate-bounce delay-200"></span>
                                  </div>
                               </div>
                             )}
                          </div>

                          <form onSubmit={handleChatSubmit} className="mt-auto flex gap-2">
                             <input 
                               type="text" 
                               value={chatInput}
                               onChange={(e) => setChatInput(e.target.value)}
                               placeholder="Query the neural database..."
                               className="flex-grow bg-black/50 border border-white/20 p-3 text-sm focus:border-neon-g focus:outline-none text-white font-mono placeholder:text-gray-600"
                             />
                             <button 
                               type="submit"
                               disabled={isChatLoading || !chatInput.trim()}
                               className="bg-neon-g/10 border border-neon-g text-neon-g p-3 hover:bg-neon-g/20 disabled:opacity-50 disabled:cursor-not-allowed"
                             >
                                <Send className="w-5 h-5" />
                             </button>
                          </form>
                       </Panel>
                     </div>
                   )}
                 </div>

              </div>
            </div>
          )}

          {/* ERROR STATE */}
           {appState === AppState.ERROR && (
             <div
               className="text-center max-w-lg mx-auto mt-20"
             >
                <AlertTriangle className="w-20 h-20 text-red-500 mx-auto mb-6" />
                <h2 className="text-3xl font-bold text-white mb-2">SYSTEM FAILURE</h2>
                <p className="text-red-400 mb-8">{error}</p>
                <NeonButton onClick={resetApp} color="red">REBOOT SYSTEM</NeonButton>
             </div>
           )}
      </main>

      {/* SYSTEM TERMINAL */}
      <div 
        className={`fixed bottom-0 left-0 right-0 z-[100] bg-[#0a0a0a] border-t border-neon-g/30 shadow-[0_-5px_20px_rgba(0,0,0,0.8)] transition-transform duration-300 ${isTerminalOpen ? 'translate-y-0' : 'translate-y-[250px]'}`}
        style={{ height: '300px' }}
      >
        {/* Terminal Header */}
        <div 
          onClick={() => setIsTerminalOpen(!isTerminalOpen)}
          className="flex items-center justify-between px-4 py-2 bg-black/80 border-b border-white/5 cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-2">
            <TerminalIcon className="w-4 h-4 text-neon-g" />
            <span className="font-mono text-xs text-gray-400 uppercase tracking-wider">System Terminal / Logs</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
             <span className="w-2 h-2 rounded-full bg-green-500"></span>
             <span>LIVE</span>
             {isTerminalOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </div>

        {/* Terminal Body */}
        <div className="h-[260px] overflow-y-auto font-mono text-xs p-4 space-y-1 custom-scrollbar bg-[#050505]">
          {logs.length === 0 && (
             <div className="text-gray-700 italic">Waiting for input stream...</div>
          )}
          {logs.map((log) => (
            <div key={log.id} className="flex gap-3 font-mono">
              <span className="text-gray-600">[{log.timestamp}]</span>
              <span className={`
                ${log.type === 'info' ? 'text-blue-400' : ''}
                ${log.type === 'success' ? 'text-green-400' : ''}
                ${log.type === 'warning' ? 'text-yellow-400' : ''}
                ${log.type === 'error' ? 'text-red-500 font-bold' : ''}
              `}>
                {log.type.toUpperCase().padEnd(7)}
              </span>
              <span className="text-gray-300">{log.message}</span>
            </div>
          ))}
          <div ref={terminalEndRef} />
        </div>
      </div>

      {/* Decorative footer scanline */}
      <div className="fixed bottom-0 left-0 w-full h-1 bg-gradient-to-r from-neon-r via-neon-g to-neon-b z-50"></div>
    </div>
  );
};

export default App;
