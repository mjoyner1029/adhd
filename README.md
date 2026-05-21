# ⚡ FocusFlow

AI-powered productivity assistant for ADHD. Type a task → get micro-steps → complete them one at a time → build momentum.

## Quick Start

### 1. Set your API key

Edit `backend/.env` and add your Anthropic or OpenAI key:

```
ANTHROPIC_API_KEY=sk-ant-...
LLM_PROVIDER=anthropic
```

Or for OpenAI:
```
OPENAI_API_KEY=sk-...
LLM_PROVIDER=openai
```

### 2. Start everything

```bash
./start.sh
```

Or start each piece manually:

**Backend:**
```bash
cd backend
source venv/bin/activate
python app.py
```

**Frontend:**
```bash
cd frontend
npm run dev
```

### 3. Open the app

Go to **http://localhost:5173**

## How It Works

1. **Type a task** → "I need to clean my apartment"
2. **AI breaks it down** → 5-8 micro-steps, each 1-5 minutes
3. **Complete one step at a time** → Hit "Done"
4. **Get rewarded** → Points, streak, motivational nudges
5. **Repeat** → Momentum builds

## Tech Stack

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Python Flask
- **Database:** SQLite
- **AI:** Anthropic Claude / OpenAI GPT

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/task` | Create task + generate steps |
| POST | `/api/complete-step` | Mark current step done |
| POST | `/api/skip-step` | Skip current step |
| GET | `/api/current-step` | Get active step + progress |
| GET | `/api/stats` | User points, streak, today's count |
| GET | `/api/nudge` | Get a motivational nudge |
| POST | `/api/chat` | General chat with AI |
| GET | `/api/chat-history` | Recent chat messages |
