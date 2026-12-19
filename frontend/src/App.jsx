import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Code2,
  Copy,
  FileText,
  GraduationCap,
  Lightbulb,
  Menu,
  Moon,
  Paperclip,
  RefreshCw,
  Rocket,
  Send,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import SparkleIcon from './components/SparkleIcon';
import ResumeView from './components/ResumeView';

const DEFAULT_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const HISTORY_STORAGE_KEY = 'ai_resume_chat_history_v1';

const QUICK_PROMPTS = [
  {
    label: 'Summarize my experience',
    icon: Lightbulb,
    color: '#fbbf24',
  },
  {
    label: 'List my technical skills',
    icon: Code2,
    color: '#38bdf8',
  },
  {
    label: 'Education & certifications',
    icon: GraduationCap,
    color: '#a78bfa',
  },
  {
    label: 'Tell me about my projects',
    icon: Rocket,
    color: '#f472b6',
  },
];

const MARKDOWN_COMPONENTS = {
  table: ({ children }) => (
    <div className="ai-table-wrap">
      <table>{children}</table>
    </div>
  ),
};

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [activeTab, setActiveTab] = useState('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const apiUrl = DEFAULT_API_URL;

  // Resume state
  const [resume, setResume] = useState(null);
  const [resumeFilename, setResumeFilename] = useState('resume_ayush.pdf');
  const [allowUpload, setAllowUpload] = useState(false);
  const [resumeLoading, setResumeLoading] = useState(true);
  const [resumeError, setResumeError] = useState('');

  // Chat state
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [feedback, setFeedback] = useState({});
  const [toast, setToast] = useState('');

  // Saved sessions
  const [chatHistory, setChatHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [currentSessionId, setCurrentSessionId] = useState(() => Date.now().toString());

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(chatHistory));
  }, [chatHistory]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const fetchResume = async (baseUrl = apiUrl) => {
    setResumeLoading(true);
    setResumeError('');
    try {
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/resume`);
      if (!res.ok) {
        throw new Error(`Backend returned ${res.status}`);
      }
      const data = await res.json();
      setResume(data.resume);
      if (data.filename) setResumeFilename(data.filename);
      setAllowUpload(Boolean(data.allow_upload));
    } catch (err) {
      setResumeError(
        err.message || 'Unable to connect to FastAPI backend. Start uvicorn on port 8000.'
      );
    } finally {
      setResumeLoading(false);
    }
  };

  useEffect(() => {
    fetchResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen]);

  const saveSessionMessages = (updatedMessages) => {
    if (!updatedMessages.length) return;
    const firstUserMsg = updatedMessages.find((m) => m.role === 'user')?.content || 'Resume Chat';
    const title = firstUserMsg.length > 48 ? `${firstUserMsg.slice(0, 48)}...` : firstUserMsg;

    setChatHistory((prev) => {
      const existingIdx = prev.findIndex((s) => s.id === currentSessionId);
      const entry = {
        id: currentSessionId,
        title,
        updatedAt: new Date().toLocaleString(),
        messages: updatedMessages,
      };
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = entry;
        return copy;
      }
      return [entry, ...prev];
    });
  };

  const handleNewChat = () => {
    setMessages([]);
    setCurrentSessionId(Date.now().toString());
    setActiveTab('chat');
  };

  const sendMessage = async (questionText, existingMessages = messages) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    const userMsg = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: trimmed,
    };

    const aiMsgId = `${Date.now()}-a`;
    const placeholderAiMsg = {
      id: aiMsgId,
      role: 'assistant',
      content: '',
      promptUsed: trimmed,
      streaming: true,
    };

    const nextMessages = [...existingMessages, userMsg, placeholderAiMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);
    setActiveTab('chat');

    try {
      const res = await fetch(`${apiUrl.replace(/\/$/, '')}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: existingMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Server error (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullAnswer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith('data:')) continue;
          const payload = trimmedLine.slice(5).trim();
          if (payload === '[DONE]') continue;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.token) {
              fullAnswer += parsed.token;
              setMessages((prev) =>
                prev.map((m) => (m.id === aiMsgId ? { ...m, content: fullAnswer } : m))
              );
            }
          } catch {
            // Ignore malformed SSE chunks
          }
        }
      }

      const completedContent =
        fullAnswer || "I don't have enough information to answer that.";
      const finalMessages = nextMessages.map((m) =>
        m.id === aiMsgId ? { ...m, content: completedContent, streaming: false } : m
      );
      setMessages(finalMessages);
      saveSessionMessages(finalMessages);
    } catch (err) {
      const errMessages = nextMessages.map((m) =>
        m.id === aiMsgId
          ? {
              ...m,
              content: `Could not reach the AI Resume backend at ${apiUrl}. Error: ${err.message}`,
              streaming: false,
            }
          : m
      );
      setMessages(errMessages);
    } finally {
      setIsSending(false);
    }
  };

  const handleRegenerate = (msgIndex) => {
    const targetMsg = messages[msgIndex];
    if (!targetMsg || isSending) return;
    const prompt = targetMsg.promptUsed || messages[msgIndex - 1]?.content;
    if (!prompt) return;

    const truncated = messages.slice(0, msgIndex - 1);
    sendMessage(prompt, truncated);
  };

  const handleCopy = async (id, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Failed to copy text');
    }
  };

  const handleUploadPdf = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    const formData = new FormData();
    formData.append('file', file);

    showToast(`Uploading & parsing ${file.name}...`);
    try {
      const res = await fetch(`${apiUrl.replace(/\/$/, '')}/upload-resume`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || `Upload failed (${res.status})`);
      }
      const data = await res.json();
      setResume(data.resume);
      setResumeFilename(data.filename || file.name);
      setResumeError('');
      showToast(`Loaded ${file.name} successfully!`);
    } catch (err) {
      showToast(err.message || 'Upload failed');
    }
  };

  const candidateFirstName = resume?.name ? resume.name.split(' ')[0] : 'Ayush';
  const avatarInitial = resume?.name ? resume.name.charAt(0).toUpperCase() : 'A';

  return (
    <div className="app-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        style={{ display: 'none' }}
        onChange={handleUploadPdf}
      />

      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="main-area cosmic-bg">
        {/* Top Bar */}
        <header className="top-bar">
          <div className="top-bar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle menu"
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              className="resume-status-badge"
              onClick={() => setActiveTab('resume')}
              title="View parsed resume"
            >
              <span
                className="status-dot"
                style={{
                  background: resume ? '#22c55e' : '#f59e0b',
                  boxShadow: resume
                    ? '0 0 8px rgba(34, 197, 94, 0.7)'
                    : '0 0 8px rgba(245, 158, 11, 0.7)',
                }}
              />
              <FileText size={13} />
              <span>{resumeLoading ? 'Waking up AI server...' : resumeFilename}</span>
            </button>
          </div>

          <div className="top-bar-right">
            <button
              type="button"
              className="icon-circle-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              type="button"
              className="avatar-circle"
              onClick={() => setActiveTab('resume')}
              title={resume?.name ? `${resume.name} — View Resume` : 'View Resume'}
            >
              {avatarInitial}
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="content-scroll">
          {activeTab === 'chat' && (
            <div className="chat-container">
              {/* Hero Welcome */}
              {messages.length === 0 && (
                <section className="hero-section">
                  <div className="hero-sparkle">
                    <SparkleIcon size={40} />
                  </div>
                  <h1 className="hero-title">Hello! 👋</h1>
                  <p className="hero-subtitle">
                    I&apos;m {candidateFirstName}&apos;s AI Resume Assistant. How can I help you today?
                  </p>

                  <div className="quick-prompts">
                    {QUICK_PROMPTS.map(({ label, icon: Icon, color }) => (
                      <button
                        key={label}
                        type="button"
                        className="prompt-pill"
                        onClick={() => sendMessage(label)}
                      >
                        <Icon size={16} color={color} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Messages List */}
              <div className="messages-list">
                {messages.map((msg, idx) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="message-row user">
                      <div className="user-bubble">{msg.content}</div>
                      <div className="user-msg-avatar">
                        <User size={16} />
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="message-row assistant">
                      <div className="ai-msg-avatar">
                        <SparkleIcon size={20} />
                      </div>
                      <div className="ai-card">
                        {msg.streaming && !msg.content ? (
                          <div className="typing-dots">
                            <span />
                            <span />
                            <span />
                          </div>
                        ) : (
                          <div className="ai-markdown">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={MARKDOWN_COMPONENTS}
                            >
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                        )}
                        {!msg.streaming && (
                          <div className="ai-actions">
                            <button
                              type="button"
                              className="action-btn"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              aria-label="Copy response"
                            >
                              {copiedId === msg.id ? (
                                <Check size={15} color="#22c55e" />
                              ) : (
                                <Copy size={15} />
                              )}
                              <span className="action-tooltip">
                                {copiedId === msg.id ? 'Copied!' : 'Copy'}
                              </span>
                            </button>

                            <button
                              type="button"
                              className={`action-btn ${feedback[msg.id] === 'up' ? 'active' : ''}`}
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [msg.id]: prev[msg.id] === 'up' ? null : 'up',
                                }))
                              }
                              aria-label="Thumbs up"
                            >
                              <ThumbsUp size={15} />
                              <span className="action-tooltip">Helpful</span>
                            </button>

                            <button
                              type="button"
                              className={`action-btn ${feedback[msg.id] === 'down' ? 'active' : ''}`}
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [msg.id]: prev[msg.id] === 'down' ? null : 'down',
                                }))
                              }
                              aria-label="Thumbs down"
                            >
                              <ThumbsDown size={15} />
                              <span className="action-tooltip">Not helpful</span>
                            </button>

                            <button
                              type="button"
                              className="action-btn"
                              onClick={() => handleRegenerate(idx)}
                              aria-label="Regenerate response"
                            >
                              <RefreshCw size={15} />
                              <span className="action-tooltip">Regenerate</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <ResumeView
              resume={resume}
              filename={resumeFilename}
              allowUpload={allowUpload}
              loading={resumeLoading}
              error={resumeError}
              onRetry={() => fetchResume()}
              onTriggerUpload={() => fileInputRef.current?.click()}
              onAskAboutResume={() => setActiveTab('chat')}
            />
          )}

          {activeTab === 'history' && (
            <div className="panel-container">
              <div className="panel-card">
                <div className="panel-header" style={{ marginBottom: 14 }}>
                  <h2 style={{ fontSize: 18, fontWeight: 700 }}>Chat History</h2>
                  {chatHistory.length > 0 && (
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => {
                        setChatHistory([]);
                        showToast('Chat history cleared');
                      }}
                    >
                      <Trash2 size={14} />
                      Clear All
                    </button>
                  )}
                </div>

                {chatHistory.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    No saved conversations yet. Start chatting to save your history!
                  </p>
                ) : (
                  chatHistory.map((session) => (
                    <div
                      key={session.id}
                      className="exp-item"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                      }}
                      onClick={() => {
                        setMessages(session.messages);
                        setCurrentSessionId(session.id);
                        setActiveTab('chat');
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{session.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                          {session.updatedAt} · {session.messages.length} messages
                        </div>
                      </div>
                      <button
                        type="button"
                        className="action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setChatHistory((prev) => prev.filter((s) => s.id !== session.id));
                        }}
                        aria-label="Delete conversation"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="panel-container">
              <div className="panel-card">
                <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Settings</h2>

                <div className="exp-item" style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Appearance</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                    Switch between Dark Cosmic mode and Light mode.
                  </p>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  >
                    {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                    Switch to {theme === 'dark' ? 'Light' : 'Dark'} Mode
                  </button>
                </div>

                <div className="exp-item" style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>Chat Data</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                    Your conversations are saved locally in your browser.
                  </p>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setChatHistory([]);
                      setMessages([]);
                      showToast('Chat history cleared');
                    }}
                  >
                    <Trash2 size={15} />
                    Clear Saved Chat History
                  </button>
                </div>

                {allowUpload && (
                  <div className="exp-item">
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Resume PDF</div>
                    <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
                      Upload a different PDF resume (enabled in local dev).
                    </p>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Paperclip size={15} />
                      Upload Another Resume PDF
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'help' && (
            <div className="panel-container">
              <div className="panel-card">
                <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10 }}>
                  How to use {candidateFirstName}&apos;s AI Resume Assistant
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, marginBottom: 16 }}>
                  This assistant answers recruiter and HR questions strictly from {candidateFirstName}&apos;s
                  verified PDF resume without hallucinating.
                </p>
                <div className="exp-item">
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>1. Ask Interview Questions</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Try asking: &quot;What backend frameworks has {candidateFirstName} worked with?&quot;
                    or &quot;Walk me through his recent projects.&quot;
                  </p>
                </div>
                <div className="exp-item">
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>2. View Full Resume</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Click <strong>My Resume</strong> in the sidebar to see all extracted skills,
                    experience, projects, education, and certifications.
                  </p>
                </div>
                <div className="exp-item">
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>3. Save &amp; Revisit Chats</div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    Your Q&amp;A sessions are saved in <strong>Chat History</strong> so you can
                    revisit or copy answers anytime.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Chat Input Bar */}
        {activeTab === 'chat' && (
          <div className="input-wrapper">
            <form
              className="input-pill"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
            >
              {allowUpload && (
                <button
                  type="button"
                  className="attach-btn"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload resume PDF"
                  aria-label="Upload resume PDF"
                >
                  <Paperclip size={18} />
                </button>
              )}

              <input
                type="text"
                className="chat-input"
                placeholder="Type your question here..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isSending}
              />

              <button
                type="submit"
                className="send-btn"
                disabled={!input.trim() || isSending}
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        )}

        {toast && <div className="toast">{toast}</div>}
      </main>
    </div>
  );
}
