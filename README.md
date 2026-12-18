# AI Resume Assistant

An AI-powered personal resume chatbot built with **FastAPI + Groq LLM** on the backend and **React.js (Vite)** on the frontend. Recruiters and visitors can interview your resume, view structured sections (experience, skills, projects, education, certifications), and get accurate, non-hallucinated answers directly from your PDF resume.

## Features

- **Strict Resume-Grounded Q&A:** Uses Groq LLM (`openai/gpt-oss-120b`) with Pydantic schema parsing so answers stay strictly grounded in your PDF resume.
- **Modern Cosmic Dark UI:** Built in React.js with Dark/Light mode, quick-prompt pills, Markdown/table rendering, copy/feedback/regenerate actions, and `localStorage` chat history.
- **Structured Resume Viewer:** Dedicated **My Resume** tab displaying contact info, experience/internships, technical skills, projects, education, and certifications.
- **Safe Production Mode:** Public PDF uploads are disabled by default (`ALLOW_RESUME_UPLOAD=false`) so visitors cannot overwrite your resume when deployed.

## Project Structure

```text
AI-resume-chatbot/
├── main.py              # FastAPI backend (PDF parsing, caching, /resume, /chat)
├── requirements.txt     # Python dependencies
├── resume_ayush.pdf     # Candidate resume PDF
├── .env                 # Environment variables (ignored by git)
└── frontend/            # React.js + Vite frontend
    ├── src/
    │   ├── App.jsx
    │   ├── index.css
    │   └── components/
    └── package.json
```

## Local Setup

### 1. Backend (FastAPI)

Create a `.env` file in the root directory:

```env
GROQ_API_KEY=your_groq_api_key_here
ALLOW_RESUME_UPLOAD=false
```

Start the backend server using `uv`:

```powershell
uv run --with-requirements requirements.txt uvicorn main:app --reload
```

The API will run at `http://localhost:8000`.

### 2. Frontend (React.js)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Deployment

### Backend (Render / Railway)
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:**
  - `GROQ_API_KEY`: Your Groq API key
  - `ALLOW_RESUME_UPLOAD`: `false`

### Frontend (Vercel / Netlify)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:**
  - `VITE_API_URL`: Your deployed backend URL (e.g., `https://your-backend.onrender.com`)

## Updating Your Resume

1. Replace `resume_ayush.pdf` in the root folder with your updated PDF (keeping the same filename).
2. Commit and push to GitHub:
   ```powershell
   git add resume_ayush.pdf
   git commit -m "Update resume"
   git push
   ```
3. Your backend host will automatically redeploy and serve the updated resume.
