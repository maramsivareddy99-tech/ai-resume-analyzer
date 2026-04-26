document.addEventListener('DOMContentLoaded', () => {
    const analyzeForm = document.getElementById('analyze-form');
    const resumeUpload = document.getElementById('resume-upload');
    const dropZone = document.getElementById('drop-zone');
    const fileName = document.getElementById('file-name');
    const loadingOverlay = document.getElementById('loading-overlay');
    const resultsContainer = document.getElementById('results-container');
    const welcomeScreen = document.getElementById('welcome-screen');
    const errorPopup = document.getElementById('error-popup');
    const errorMessage = document.getElementById('error-message');

    let scoreChart = null;
    let profileChart = null;

    const btnPdf = document.getElementById('btn-pdf');
    const btnText = document.getElementById('btn-text');
    const pdfContainer = document.getElementById('pdf-input-container');
    const textContainer = document.getElementById('text-input-container');
    const resumeTextInput = document.getElementById('resume-text');

    let inputMode = 'pdf'; // 'pdf' or 'text'

    // --- Input Method Toggle ---
    btnPdf.addEventListener('click', () => {
        inputMode = 'pdf';
        btnPdf.classList.add('active');
        btnText.classList.remove('active');
        pdfContainer.classList.remove('hidden');
        textContainer.classList.add('hidden');
    });

    btnText.addEventListener('click', () => {
        inputMode = 'text';
        btnText.classList.add('active');
        btnPdf.classList.remove('active');
        textContainer.classList.remove('hidden');
        pdfContainer.classList.add('hidden');
    });

    // --- File Upload Handling ---
    resumeUpload.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            updateFileName(e.target.files[0].name);
        }
    });

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.borderColor = '#6366f1';
        dropZone.style.background = 'rgba(99, 102, 241, 0.1)';
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.style.borderColor = 'rgba(255, 255, 255, 0.08)';
        dropZone.style.background = 'transparent';
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type === 'application/pdf') {
            resumeUpload.files = files;
            updateFileName(files[0].name);
        } else {
            showError('Please upload a valid PDF file.');
        }
        dropZone.style.borderColor = 'rgba(255, 255, 255, 0.08)';
        dropZone.style.background = 'transparent';
    });

    function updateFileName(name) {
        fileName.textContent = name;
        fileName.style.color = '#f1f5f9';
    }

    const PRODUCTION_API_URL = ""; // Paste your Render URL here later!

    // --- Form Submission ---
    analyzeForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const jd = document.getElementById('job-description').value;
        const formData = new FormData();
        formData.append('job_description', jd);

        if (inputMode === 'pdf') {
            const resumeFile = resumeUpload.files[0];
            if (!resumeFile) {
                showError('Please upload a resume PDF.');
                return;
            }
            formData.append('resume', resumeFile);
        } else {
            const resumeText = resumeTextInput.value;
            if (!resumeText || resumeText.length < 50) {
                showError('Please paste your resume text (at least 50 characters).');
                return;
            }
            formData.append('resume_text', resumeText);
        }

        // Show loading
        loadingOverlay.classList.remove('hidden');
        welcomeScreen.classList.add('hidden');
        resultsContainer.classList.add('hidden');

        try {
            const apiHost = window.location.hostname;
            const apiBase = PRODUCTION_API_URL || `http://${apiHost}:5000`;
            const response = await fetch(`${apiBase}/analyze`, {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to analyze resume');
            }

            displayResults(data);
        } catch (error) {
            console.error('Error:', error);
            showError(error.message);
            welcomeScreen.classList.remove('hidden');
        } finally {
            loadingOverlay.classList.add('hidden');
        }
    });

    // --- Live Mode Debounce ---
    const liveMode = document.getElementById('live-mode');
    const jdInput = document.getElementById('job-description');
    let debounceTimer;

    const triggerLiveAnalysis = () => {
        if (liveMode.checked) {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                analyzeForm.dispatchEvent(new Event('submit'));
            }, 1500); // 1.5s delay for live mode
        }
    };

    jdInput.addEventListener('input', triggerLiveAnalysis);
    resumeTextInput.addEventListener('input', triggerLiveAnalysis);

    // --- Enter Key Shortcut ---
    const handleShortcut = (e) => {
        // Use Ctrl+Enter for multiline textareas as a standard Pro shortcut
        if (e.key === 'Enter' && e.ctrlKey) {
            e.preventDefault();
            analyzeForm.dispatchEvent(new Event('submit'));
        }
    };

    jdInput.addEventListener('keydown', handleShortcut);
    resumeTextInput.addEventListener('keydown', handleShortcut);

    // --- Result Display ---
    function displayResults(data) {
        resultsContainer.classList.remove('hidden');
        const shareBtn = document.getElementById('share-btn');
        shareBtn.classList.remove('hidden');

        // Share functionality
        shareBtn.onclick = () => {
            if (navigator.share) {
                navigator.share({
                    title: 'My Resume Analysis Report',
                    text: `I just checked my resume on ResumeAI! I have a ${Math.round(data.score)}% match for the ${data.matched_skills[0] || 'target'} role.`,
                    url: window.location.href
                }).catch(err => console.log('Error sharing', err));
            } else {
                showError('Sharing is not supported on this browser.');
            }
        };

        // Update Score
        document.getElementById('ats-score').textContent = `${Math.round(data.score)}%`;
        updateScoreChart(data.score);

        // Update Profile Radar Chart
        updateProfileChart(data.profile_metrics || {
            "Skills": data.score,
            "Experience": Math.max(20, data.score - 10),
            "Projects": Math.max(30, data.score - 5),
            "Education": 85,
            "Formatting": 90
        });

        // Update Role Analysis
        const roleAnalysis = document.getElementById('role-analysis');
        if (data.role_analysis) {
            roleAnalysis.textContent = data.role_analysis;
        } else {
            roleAnalysis.textContent = `Based on our analysis, you have a ${Math.round(data.score)}% match for this position. Focus on adding the missing keywords to improve your ranking.`;
        }

        // Populate Interview Questions
        const questionsList = document.getElementById('questions-list');
        questionsList.innerHTML = '';
        const questions = data.interview_questions || [
            "Can you explain your experience with the missing skills mentioned?",
            "How have you applied your matched skills in previous projects?",
            "What is your approach to learning new technologies quickly?"
        ];
        questions.forEach(q => {
            const li = document.createElement('li');
            li.textContent = q;
            questionsList.appendChild(li);
        });

        // Populate Matched Skills
        const matchedContainer = document.getElementById('matched-skills');
        matchedContainer.innerHTML = '';
        data.matched_skills.forEach(skill => {
            const span = document.createElement('span');
            span.className = 'tag tag-matched';
            span.textContent = skill;
            matchedContainer.appendChild(span);
        });

        // Populate Missing Skills
        const missingContainer = document.getElementById('missing-skills');
        missingContainer.innerHTML = '';
        data.missing_skills.forEach(skill => {
            const span = document.createElement('span');
            span.className = 'tag tag-missing';
            span.textContent = skill;
            missingContainer.appendChild(span);
        });

        // Populate Suggestions
        const suggestionsList = document.getElementById('suggestions-list');
        suggestionsList.innerHTML = '';
        data.suggestions.forEach(suggestion => {
            const li = document.createElement('li');
            li.textContent = suggestion;
            suggestionsList.appendChild(li);
        });

        // Re-initialize icons for new elements
        lucide.createIcons();
    }

    // --- Charts ---
    function updateScoreChart(score) {
        const ctx = document.getElementById('scoreChart').getContext('2d');
        
        if (scoreChart) {
            scoreChart.destroy();
        }

        scoreChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [score, 100 - score],
                    backgroundColor: ['#6366f1', 'rgba(255, 255, 255, 0.05)'],
                    borderWidth: 0,
                    circumference: 360,
                    rotation: 0
                }]
            },
            options: {
                cutout: '80%',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                }
            }
        });
    }

    function updateProfileChart(metrics) {
        const ctx = document.getElementById('profileChart').getContext('2d');
        
        if (profileChart) {
            profileChart.destroy();
        }

        profileChart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: Object.keys(metrics),
                datasets: [{
                    label: 'Match Score',
                    data: Object.values(metrics),
                    backgroundColor: 'rgba(99, 102, 241, 0.2)',
                    borderColor: '#6366f1',
                    pointBackgroundColor: '#6366f1',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' },
                        pointLabels: { color: '#94a3b8', font: { size: 10 } },
                        ticks: { display: false },
                        suggestedMin: 0,
                        suggestedMax: 100
                    }
                },
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }

    // --- Error Handling ---
    window.showError = (msg) => {
        errorMessage.textContent = msg;
        errorPopup.classList.remove('hidden');
        setTimeout(closeError, 5000);
    };

    window.closeError = () => {
        errorPopup.classList.add('hidden');
    };
});
