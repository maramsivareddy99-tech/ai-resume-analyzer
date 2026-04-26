# AI Resume Analyzer 🚀

A full-stack web application that analyzes resumes against job descriptions using Natural Language Processing (NLP). Built with a modern glassmorphic UI and a Flask backend.

## 🌟 Features
- **Modern Dark UI**: Premium glassmorphism design.
- **ATS Scoring**: Instant matching score between resume and JD.
- **Keyword Analysis**: Visualizes matched and missing skills.
- **NLP Powered**: Uses TF-IDF and Cosine Similarity for accurate comparison.
- **Interactive Charts**: Powered by Chart.js.
- **Responsive**: Works on mobile and desktop.

## 🛠️ Project Structure
```
AI-Resume-Analyzer/
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── backend/
│   ├── app.py
│   └── requirements.txt
└── README.md
```

## 🚀 How to Run Locally

### 1. Setup the Backend
Navigate to the `backend` folder and install dependencies:
```bash
cd backend
pip install -r requirements.txt
python app.py
```
The backend will start at `http://localhost:5000`.

### 2. Setup the Frontend
Since this project uses vanilla JS/HTML, you can simply open `frontend/index.html` in your browser. However, for the best experience (and to avoid CORS/File protocol issues), it is recommended to serve it using a local server.

If you have Python installed:
```bash
cd frontend
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## 🧪 Technologies Used
- **Frontend**: HTML5, CSS3 (Glassmorphism), JavaScript (ES6+), Chart.js, Lucide Icons.
- **Backend**: Python Flask, PyPDF2 (PDF parsing), Scikit-learn (NLP).

## 📝 Note
This analyzer uses basic keyword extraction and TF-IDF vectorization. For production use, consider integrating with advanced LLMs or specific skill databases for even higher accuracy.
