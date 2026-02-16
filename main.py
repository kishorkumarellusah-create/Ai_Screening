
import os
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List
import google.generativeai as genai
import json
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Enable CORS so the frontend can talk to the Python backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Gemini
# The API key is retrieved from the environment variable
api_key = os.environ.get("API_KEY")
if not api_key:
    print("WARNING: API_KEY environment variable not set.")
genai.configure(api_key=api_key)

class EvaluationRequest(BaseModel):
    jd: str  # Fixed: changed from 'string' to 'str'
    resume: str # Fixed: changed from 'string' to 'str'

class EmailRequest(BaseModel):
    email: str
    name: str
    job_title: str

@app.post("/evaluate")
async def evaluate_candidate(request: EvaluationRequest):
    try:
        # Using gemini-3-pro-preview for complex recruitment reasoning
        model = genai.GenerativeModel('gemini-3-pro-preview')
        prompt = f"""
        Analyze the following Job Description and Candidate Resume. 
        Provide a detailed suitability analysis in valid JSON format.
        
        JOB DESCRIPTION:
        {request.jd}

        CANDIDATE RESUME:
        {request.resume}
        
        Required JSON Structure:
        {{
          "fitScore": number (0-100),
          "reasoning": "string",
          "pros": ["string"],
          "cons": ["string"],
          "skillsMatched": ["string"],
          "interviewQuestions": ["string"]
        }}
        """
        response = model.generate_content(prompt)
        
        # Robust JSON extraction from the model's response
        content = response.text.strip()
        if "```json" in content:
            content = content.split("```json")[1].split("```")[0].strip()
        elif "```" in content:
            content = content.split("```")[1].split("```")[0].strip()
            
        return json.loads(content)
    except Exception as e:
        print(f"Error during evaluation: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/send-invitation")
async def send_invitation(request: EmailRequest):
    # Simulation of email triggering
    print(f"Triggering email to {request.email} for {request.name}")
    return {"status": "success", "message": f"Invitation sent to {request.email}"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
