from flask import Flask, request, jsonify
from flask_cors import CORS
import PyPDF2
import io
import json
import os
import re
import urllib.request
import socket
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure Gemini
API_KEY = os.getenv("GEMINI_API_KEY")

def extract_text_from_pdf(file):
    """Extract text from a PDF file object."""
    text = ""
    try:
        reader = PyPDF2.PdfReader(file)
        for page in reader.pages:
            content = page.extract_text()
            if content:
                text += content + " "
        return text.strip()
    except Exception as e:
        print(f"Error extracting PDF: {e}")
        return ""

def clean_text(text):
    """Clean and preprocess text."""
    text = text.lower()
    text = text.replace('emgineer', 'engineer')
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def get_local_keywords(text):
    """Extract unique words as keywords locally."""
    words = set(re.findall(r'\b\w{2,}\b', text.lower()))
    stop_words = {'and', 'the', 'for', 'with', 'from', 'that', 'this', 'your', 'have', 'was', 'will', 'are', 'the', 'his', 'her', 'their', 'this', 'that', 'our', 'all', 'into', 'when', 'who', 'how'}
    return words - stop_words

# Simple Semantic Mapping
SYNONYMS = {
    "ai": ["machine learning", "ml", "data science", "python", "neural", "intelligence", "automation", "analysis", "tensorflow", "pytorch"],
    "engineer": ["developer", "software", "programmer", "coding", "technical", "engineering", "graduate"],
    "data": ["sql", "database", "analysis", "visualization", "pandas", "numpy", "mining"],
}

def calculate_semantic_score(resume_keywords, jd_keywords):
    if not jd_keywords: return 0
    score = 0
    total_jd = len(jd_keywords)
    for jd_word in jd_keywords:
        if jd_word in resume_keywords:
            score += 1
        else:
            syns = SYNONYMS.get(jd_word, [])
            for syn in syns:
                if syn in resume_keywords:
                    score += 0.6 
                    break
    return min(round((score / total_jd) * 100, 2), 100)

def call_gemini_pro(prompt):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={API_KEY}"
    payload = {"contents": [{"parts": [{"text": prompt}]}]}
    headers = {'Content-Type': 'application/json'}
    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers=headers, method='POST')
        with urllib.request.urlopen(req, timeout=10) as response:
            res_data = json.loads(response.read().decode('utf-8'))
            return res_data['candidates'][0]['content']['parts'][0]['text']
    except Exception as e:
        print(f"Gemini API Error: {e}")
        return None

@app.route('/analyze', methods=['POST'])
def analyze():
    try:
        job_description = request.form.get('job_description', '')
        resume_text = request.form.get('resume_text', '')

        if not job_description:
            return jsonify({"error": "Job description is empty"}), 400

        if not resume_text:
            if 'resume' not in request.files:
                return jsonify({"error": "Please upload a resume or paste text."}), 400
            resume_file = request.files['resume']
            resume_text = extract_text_from_pdf(resume_file)
        
        if not resume_text or len(resume_text.strip()) < 10:
            return jsonify({"error": "Resume content is too short or unreadable."}), 400

        cleaned_resume = clean_text(resume_text)
        cleaned_jd = clean_text(job_description)
        resume_keywords = get_local_keywords(cleaned_resume)
        jd_keywords = get_local_keywords(cleaned_jd)

        score = calculate_semantic_score(resume_keywords, jd_keywords)
        matched = list(jd_keywords.intersection(resume_keywords))
        missing = list(jd_keywords - resume_keywords)

        role_analysis = f"Your resume has a {score}% match for the position."
        profile_metrics = {"Skills": score, "Experience": 50, "Projects": 50, "Education": 80, "Formatting": 90}
        suggestions = ["Optimize your skills section.", "Add more quantifiable results."]
        interview_questions = [
            f"How do you handle tasks related to {', '.join(missing[:2]) if missing else 'the role'}?",
            "Tell me about a project where you used your skills in " + (matched[0] if matched else "this field") + "."
        ]

        ai_prompt = f"""
        Analyze Resume for Job: {job_description}
        Resume Content: {resume_text[:2000]}
        
        Return ONLY valid JSON:
        {{
            "role_analysis": "brief summary",
            "profile_metrics": {{"Skills": 0-100, "Experience": 0-100, "Projects": 0-100, "Education": 0-100, "Formatting": 0-100}},
            "suggestions": ["tip 1", "tip 2"],
            "interview_questions": ["question 1", "question 2", "question 3"]
        }}
        """
        ai_resp = call_gemini_pro(ai_prompt)
        if ai_resp:
            try:
                clean_json = ai_resp.strip()
                if "```json" in clean_json: clean_json = clean_json.split("```json")[1].split("```")[0].strip()
                elif "```" in clean_json: clean_json = clean_json.split("```")[1].split("```")[0].strip()
                ai_data = json.loads(clean_json)
                role_analysis = ai_data.get("role_analysis", role_analysis)
                profile_metrics = ai_data.get("profile_metrics", profile_metrics)
                suggestions = ai_data.get("suggestions", suggestions)
                interview_questions = ai_data.get("interview_questions", interview_questions)
            except: pass

        return jsonify({
            "score": score,
            "matched_skills": matched[:15],
            "missing_skills": missing[:15],
            "suggestions": suggestions,
            "role_analysis": role_analysis,
            "profile_metrics": profile_metrics,
            "interview_questions": interview_questions
        })

    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({"error": "Internal server error."}), 500

if __name__ == '__main__':
    # Get local IP for mobile access
    hostname = socket.gethostname()
    local_ip = socket.gethostbyname(hostname)
    
    print("\n" + "="*45)
    print("AI RESUME ANALYZER IS LIVE!")
    print(f"PC Access: http://localhost:8000")
    print(f"Mobile/Other Devices: http://{local_ip}:8000")
    print("="*45 + "\n")
    
    # Listen on all interfaces
    app.run(host='0.0.0.0', port=5000, debug=True)
