import { useState, useRef, useEffect } from 'react';

export default function ChatInput({ onSendTask, onSendChat, loading }) {
  const [input, setInput] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    // Detect if user is giving a task vs chatting
    const taskIndicators = [
      'i need to', 'i have to', 'i want to', 'i should',
      'help me', 'break down', 'finish', 'complete', 'start',
      'clean', 'write', 'make', 'build', 'do', 'fix', 'organize',
      'prepare', 'study', 'read', 'call', 'email', 'send',
    ];

    const isTask = taskIndicators.some((t) =>
      text.toLowerCase().includes(t)
    );

    if (isTask) {
      onSendTask(text);
    } else {
      onSendChat(text);
    }

    setInput('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        ref={inputRef}
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Type a task or say what's on your mind..."
        disabled={loading}
        className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={!input.trim() || loading}
        className="bg-violet-600 hover:bg-violet-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-6 py-3 rounded-xl font-medium transition-all"
      >
        {loading ? (
          <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          'Send'
        )}
      </button>
    </form>
  );
}
