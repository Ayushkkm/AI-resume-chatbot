import {
  FileText,
  HelpCircle,
  History,
  Home,
  Rocket,
  Settings,
} from 'lucide-react';
import SparkleIcon from './SparkleIcon';

const NAV_ITEMS = [
  { id: 'chat', label: 'New Chat', icon: Home },
  { id: 'resume', label: 'My Resume', icon: FileText },
  { id: 'history', label: 'Chat History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help', icon: HelpCircle },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  onNewChat,
  isOpen,
  onClose,
}) {
  const handleNavClick = (id) => {
    if (id === 'chat') {
      onNewChat();
    }
    onSelectTab(id);
    onClose?.();
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div>
        <div className="sidebar-brand">
          <SparkleIcon size={30} />
          <div>
            <div className="brand-title">AI Assistant</div>
            <div className="brand-subtitle">Ask. Explore. Hire.</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Sidebar navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => handleNavClick(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="promo-card">
        <div className="promo-icon-wrap">
          <Rocket size={18} />
        </div>
        <div className="promo-title">Powered by LLM</div>
        <div className="promo-sub">Your intelligent resume assistant</div>

        <svg
          className="promo-wave"
          viewBox="0 0 220 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="waveGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5b21b6" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <path
            d="M0 24 C45 6, 95 36, 145 18 C175 7, 200 24, 220 14 L220 40 L0 40 Z"
            fill="url(#waveGrad)"
          />
          <path
            d="M0 30 C60 14, 110 38, 165 22 C190 15, 208 28, 220 22 L220 40 L0 40 Z"
            fill="#a78bfa"
            fillOpacity="0.25"
          />
        </svg>
      </div>
    </aside>
  );
}
