import io
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from groq import Groq
from pydantic import BaseModel
from pypdf import PdfReader

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

model = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
app = FastAPI(title="AI Resume Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEFAULT_RESUME_PATH = Path("resume_ayush.pdf")
ALLOW_RESUME_UPLOAD = os.getenv("ALLOW_RESUME_UPLOAD", "false").lower() == "true"
_cached_resume: "Resume | None" = None
_cached_resume_filename: str = DEFAULT_RESUME_PATH.name



#parse resume
class Experience(BaseModel):
    company: str | None = None
    role: str | None = None
    duration: str | None = None
    description: str | None = None
    skills_used: list[str] = []

class Resume(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None

    total_experience_years: float | None = None

    skills: list[str] = []
    experiences: list[Experience] = []
    education: list[str] = []
    projects: list[str] = []
    certifications: list[str] = []
resume_schema = Resume.model_json_schema()

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []

def build_candidate_messages(question: str, resume: Resume, history: list[ChatMessage] | None = None):
    system_prompt = f"""
You are an AI assistant representing a job candidate.

Below is everything you know about the candidate.

{resume.model_dump_json(indent=2)}

Rules:

1. Answer only using this information.

2. Never hallucinate.

3. If information is unavailable,
say

"I don't have enough information to answer that."

4. Be professional and conversational.

5. Answer as if HR is interviewing this candidate.

6. Format responses cleanly for human reading: use short paragraphs, clear headings, and concise bullet points instead of wide Markdown tables unless a comparison table is explicitly requested.
"""

    messages = [{"role": "system", "content": system_prompt}]
    if history:
        for msg in history[-10:]:
            if msg.role in ("user", "assistant"):
                messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": question})
    return messages


def ask_candidate(question: str, resume: Resume, history: list[ChatMessage] | None = None):
    messages = build_candidate_messages(question, resume, history)
    response = client.chat.completions.create(
        model=model,
        messages=messages,
    )
    return response.choices[0].message.content


def stream_candidate(question: str, resume: Resume, history: list[ChatMessage] | None = None):
    messages = build_candidate_messages(question, resume, history)
    stream = client.chat.completions.create(
        model=model,
        messages=messages,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta.content if chunk.choices else None
        if delta:
            yield f"data: {json.dumps({'token': delta})}\n\n"
    yield "data: [DONE]\n\n"
def parse_resume(resume_text):
    system_prompt = f"""
    You are an expert resume parser.

    Extract information from the resume based on its meaning,
    not only based on exact section headings.

    Different resumes may use different headings.

    For example:
    - Experience
    - Professional Experience
    - Work History
    - Employment
    - Internships

    These may all contain relevant experience.

    Skills may also appear in the skills section, work experience,
    internships or projects.

    Return ONLY valid JSON matching this schema:

    {resume_schema}

    Important rules:

    1. Do not invent information.
    2. If a value is not available, return null.
    3. If a list has no information, return an empty list.
    4. Include internships inside experiences.
    5. Extract skills mentioned across the entire resume.
    """
    user_prompt = f"""
    Parse the following resume:

    {resume_text}
    """
    message_system={
        "role" : "system",
        "content" : system_prompt
    }
    message_user={
        "role" : "user",
        "content" : user_prompt
    }
    messages=[message_system, message_user]
    response_format={
        "type": "json_object"
    }
    response=client.chat.completions.create(model=model, messages=messages, response_format=response_format)
    raw_output = response.choices[0].message.content
    data = json.loads(raw_output)
    resume = Resume(**data)
    return resume

#pdf extraction
def read_pdf(file_source: Path | bytes):
    if isinstance(file_source, bytes):
        reader = PdfReader(io.BytesIO(file_source))
    else:
        reader = PdfReader(file_source)

    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text


def get_cached_resume() -> Resume:
    global _cached_resume, _cached_resume_filename
    if _cached_resume is None:
        if not DEFAULT_RESUME_PATH.exists():
            raise HTTPException(status_code=404, detail=f"Resume file {DEFAULT_RESUME_PATH} not found.")
        resume_text = read_pdf(DEFAULT_RESUME_PATH)
        _cached_resume = parse_resume(resume_text)
        _cached_resume_filename = DEFAULT_RESUME_PATH.name
    return _cached_resume


@app.on_event("startup")
def warm_up_resume():
    try:
        get_cached_resume()
    except Exception:
        pass


@app.get("/")
def home():
    return {
        "message": "AI Resume Assistant API is running",
        "resume_file": _cached_resume_filename,
    }


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/resume")
def get_resume():
    try:
        resume = get_cached_resume()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to parse resume: {exc}") from exc
    return {
        "filename": _cached_resume_filename,
        "allow_upload": ALLOW_RESUME_UPLOAD,
        "resume": resume.model_dump(),
    }


if ALLOW_RESUME_UPLOAD:
    @app.post("/upload-resume")
    async def upload_resume(file: UploadFile = File(...)):
        global _cached_resume, _cached_resume_filename
        content = await file.read()
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files are supported.")
        resume_text = read_pdf(content)
        if not resume_text.strip():
            raise HTTPException(status_code=400, detail="Could not extract text from the uploaded PDF.")
        _cached_resume = parse_resume(resume_text)
        _cached_resume_filename = file.filename
        return {
            "filename": _cached_resume_filename,
            "resume": _cached_resume.model_dump(),
        }


@app.post("/chat")
def chat(request: ChatRequest):
    resume = get_cached_resume()
    answer = ask_candidate(request.question, resume, request.history)
    return {
        "answer": answer
    }


@app.post("/chat/stream")
def chat_stream(request: ChatRequest):
    resume = get_cached_resume()
    return StreamingResponse(
        stream_candidate(request.question, resume, request.history),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
