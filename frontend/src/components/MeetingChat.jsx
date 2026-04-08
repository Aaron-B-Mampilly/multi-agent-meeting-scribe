import { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2 } from 'lucide-react';
import { chatWithMeeting } from '../api/client';
import { toast } from './Toast';

export default function MeetingChat({ fileId }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hello! I have analyzed the meeting transcript. Ask me anything about what was discussed, decided, or planned.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || !fileId || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    
    // Add to UI immediately
    const updatedMessages = [...messages, { role: 'user', content: userMsg }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Pass the history up to the current message (excluding the initial greeting to keep context small)
      const history = updatedMessages.filter(m => m.role !== 'assistant' || m.content !== 'Hello! I have analyzed the meeting transcript. Ask me anything about what was discussed, decided, or planned.');
      
      const { data } = await chatWithMeeting(fileId, userMsg, history);
      
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.answer,
        sources: data.sources 
      }]);
    } catch (err) {
      toast('Failed to get answer. Make sure the backend is running.', 'error');
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error answering that question.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!fileId) {
    return (
      <div className="glass-card" style={{ padding: '40px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Upload a transcript to start chatting.</p>
      </div>
    );
  }

  return (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', height: '600px', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.02)' }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
          💬 Chat with Meeting
        </h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
          Ask questions to search the transcript for insights and decisions.
        </p>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ 
            display: 'flex', 
            gap: 12, 
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '85%'
          }}>
            {msg.role === 'assistant' && (
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(167,139,250,0.2)', flexShrink: 0 }}>
                <Bot size={14} color="var(--accent)" />
              </div>
            )}
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{
                padding: '12px 16px',
                borderRadius: 12,
                background: msg.role === 'user' ? 'linear-gradient(135deg, #7c3aed, var(--accent))' : 'rgba(255,255,255,0.03)',
                border: msg.role === 'user' ? 'none' : '1px solid var(--glass-border)',
                color: msg.role === 'user' ? '#fff' : 'var(--text-primary)',
                fontSize: 14,
                lineHeight: 1.5,
                borderTopRightRadius: msg.role === 'user' ? 4 : 12,
                borderTopLeftRadius: msg.role === 'assistant' ? 4 : 12,
              }}>
                {msg.content}
              </div>

              {msg.sources && msg.sources.length > 0 && (
                <div style={{ marginTop: 4 }}>
                  <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 4 }}>SOURCES:</p>
                  <ul style={{ margin: 0, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {msg.sources.map((src, i) => (
                      <li key={i} style={{ fontSize: 11, color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        "{src}"
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--glass-border)', flexShrink: 0 }}>
                <User size={14} color="var(--text-muted)" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div style={{ display: 'flex', gap: 12, alignSelf: 'flex-start', maxWidth: '85%' }}>
             <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(167,139,250,0.2)' }}>
                <Bot size={14} color="var(--accent)" />
              </div>
              <div style={{
                padding: '12px 16px', borderRadius: 12, borderTopLeftRadius: 4, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)',
                display: 'flex', alignItems: 'center', gap: 8
              }}>
                <Loader2 size={14} className="animate-spin" color="var(--accent)" />
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Searching transcript...</span>
              </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div style={{ padding: '16px', borderTop: '1px solid var(--glass-border)', background: 'rgba(0,0,0,0.1)' }}>
        <form onSubmit={handleSend} style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="input"
            placeholder="Ask a question about the meeting..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            style={{ flex: 1, background: 'rgba(255,255,255,0.03)' }}
          />
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={!input.trim() || isLoading}
            style={{ padding: '0 16px' }}
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
