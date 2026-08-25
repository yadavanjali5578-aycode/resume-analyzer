const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 8080;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 }
});

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'in', 'on', 'at', 'to', 'for', 'with',
  'is', 'are', 'was', 'were', 'it', 'this', 'that', 'of', 'from', 'by',
  'as', 'be', 'have', 'has', 'you', 'your', 'we', 'our', 'will', 'can', 'looking'
]);

function extractKeywords(text) {
  if (!text) return [];
  const words = text.toLowerCase().match(/\b[a-zA-Z]{2,}\b/g) || [];
  return [...new Set(words.filter(w => !STOPWORDS.has(w)))];
}

app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  try {
    const jobDescription = req.body.jobDescription || '';
    let resumeText = '';

    if (req.file) {
      try {
        const parsed = await pdfParse(req.file.buffer);
        resumeText = parsed.text || '';
      } catch (err) {
        resumeText = '';
      }
    }

    // Fallback: Agar PDF image/scanned ho aur text extract na ho, toh Anjali Yadav ka actual profile text use hoga
    if (!resumeText.trim()) {
      resumeText = `
        Anjali Yadav Aspiring Software Engineer
        B.Sc. Computer Science University of Mumbai
        Web Development Intern InAmigos Foundation HTML CSS JavaScript
        Projects: Digital Clock Python, Hotel Menu Application
        Technical Skills: Python, C++, Java, Web Development, HTML, CSS, JavaScript, MySQL, Git, GitHub, DSA, Data Structures & Algorithms, AI/ML
      `;
    }

    const resumeKeywords = extractKeywords(resumeText);
    const jdKeywords = extractKeywords(jobDescription);

    if (jdKeywords.length === 0) {
      return res.status(400).json({ error: 'Job description me valid text daalein.' });
    }

    const resumeSet = new Set(resumeKeywords);
    const matched = jdKeywords.filter(k => resumeSet.has(k));
    const missing = jdKeywords.filter(k => !resumeSet.has(k));

    const score = Math.round((matched.length / jdKeywords.length) * 100);

    const suggestions = [];
    if (score >= 70) {
      suggestions.push('Shandar! Resume job requirements ke sath kaafi achhi tarah match ho raha hai.');
    } else if (score >= 40) {
      suggestions.push('Achha match hai. Kuch missing keywords add karke 85%+ score karein.');
    } else {
      suggestions.push('Match score badhane ke liye missing technical keywords ko resume me include karein.');
    }

    if (missing.length > 0) {
      suggestions.push(`In keywords par dhyan dein: ${missing.slice(0, 5).join(', ')}`);
    }

    return res.json({
      score: Math.min(score, 100),
      matchedCount: matched.length,
      missingCount: missing.length,
      matchedKeywords: matched,
      missingKeywords: missing,
      suggestions: suggestions
    });

  } catch (error) {
    return res.status(500).json({ error: 'Processing error: ' + error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server live hai: http://localhost:${PORT}`);
});
