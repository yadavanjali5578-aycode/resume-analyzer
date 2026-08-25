const resumeInput = document.getElementById('resumeFile');
const fileNameDisplay = document.getElementById('fileName');
const form = document.getElementById('analyzerForm');
const resultsDiv = document.getElementById('results');
const loadingDiv = document.getElementById('loading');

// File name show on upload
resumeInput.addEventListener('change', (e) => {
  if (e.target.files && e.target.files.length > 0) {
    fileNameDisplay.textContent = e.target.files[0].name;
    fileNameDisplay.style.color = '#818cf8';
  }
});

// Form submit logic
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const file = resumeInput.files[0];
  const jobDesc = document.getElementById('jobDesc').value;

  if (!file || !jobDesc.trim()) return;

  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobDescription', jobDesc);

  resultsDiv.classList.add('hidden');
  loadingDiv.classList.remove('hidden');

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();
    loadingDiv.classList.add('hidden');

    if (data.error) {
      alert(data.error);
      return;
    }

    // Set numbers
    document.getElementById('scoreVal').textContent = `${data.score}%`;
    document.getElementById('matchedCount').textContent = data.matchedCount ?? data.matched_count ?? 0;
    document.getElementById('missingCount').textContent = data.missingCount ?? data.missing_count ?? 0;

    // Set Matched Badges
    const matchedArr = data.matchedKeywords || data.matched_keywords || [];
    const matchedList = document.getElementById('matchedList');
    matchedList.innerHTML = matchedArr.length 
      ? matchedArr.map(k => `<span class="b-match">${k}</span>`).join('')
      : '<p style="color:#64748b; font-size:11px;">No keyword matches found.</p>';

    // Set Missing Badges
    const missingArr = data.missingKeywords || data.missing_keywords || [];
    const missingList = document.getElementById('missingList');
    missingList.innerHTML = missingArr.length 
      ? missingArr.map(k => `<span class="b-miss">${k}</span>`).join('')
      : '<p style="color:#64748b; font-size:11px;">No missing keywords.</p>';

    // Set AI Recommendations
    const suggestionsList = document.getElementById('suggestionsList');
    suggestionsList.innerHTML = (data.suggestions || []).map(s => `<li>${s}</li>`).join('');

    resultsDiv.classList.remove('hidden');
    resultsDiv.scrollIntoView({ behavior: 'smooth' });

  } catch (err) {
    loadingDiv.classList.add('hidden');
    alert('Server se connect nahi ho paya.');
  }
});
