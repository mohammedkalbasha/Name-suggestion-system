document.addEventListener('DOMContentLoaded', () => {
    const nameInput = document.getElementById('nameInput');
    const customTitle = document.getElementById('customTitle');
    const generateBtn = document.getElementById('generateBtn');
    const clearBtn = document.getElementById('clearBtn');
    const resultActions = document.getElementById('resultActions');
    const copyAllTotalBtn = document.getElementById('copyAllTotalBtn');
    const exportExcelBtn = document.getElementById('exportExcelBtn');
    const resultsContainer = document.getElementById('resultsContainer');
    const toast = document.getElementById('toast');
    const themeToggle = document.getElementById('themeToggle');
    const themeIcon = document.getElementById('themeIcon');
    const historySection = document.getElementById('historySection');
    const historyTags = document.getElementById('historyTags');

    let allSuggestionsStore = [];

    // --- Theme Management ---
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') document.body.classList.add('light-theme');
    updateThemeIcon();

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('light-theme');
        const theme = document.body.classList.contains('light-theme') ? 'light' : 'dark';
        localStorage.setItem('theme', theme);
        updateThemeIcon();
    });

    function updateThemeIcon() {
        const isLight = document.body.classList.contains('light-theme');
        themeIcon.innerHTML = isLight ?
            `<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>` :
            `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
    }

    // --- History Management ---
    let history = JSON.parse(localStorage.getItem('nameHistory') || '[]');
    renderHistory();

    function saveToHistory(names) {
        names.forEach(name => {
            if (!history.includes(name)) {
                history.unshift(name);
            }
        });
        history = history.slice(0, 10);
        localStorage.setItem('nameHistory', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historySection.style.display = 'none';
            return;
        }
        historySection.style.display = 'block';
        historyTags.innerHTML = '';
        history.forEach(name => {
            const tag = document.createElement('span');
            tag.className = 'history-tag';
            tag.textContent = name;
            tag.onclick = () => {
                nameInput.value = name;
                generateBtn.click();
            };
            historyTags.appendChild(tag);
        });
    }

    // --- Generation Logic ---
    const basicTitles = [
        'أستاذ', 'دكتور', 'مهندس', 'مستشار', 'سيد', 'شيخ', 'كابتن'
    ];

    generateBtn.addEventListener('click', () => {
        const text = nameInput.value.trim();
        if (!text) {
            showToast('يرجى إدخال اسم واحد على الأقل!', 'warning');
            return;
        }

        const names = text.split('\n').filter(n => n.trim() !== '');
        saveToHistory(names);

        generateBtn.classList.add('loading');
        generateBtn.disabled = true;

        setTimeout(() => {
            resultsContainer.innerHTML = '';
            allSuggestionsStore = [];

            names.forEach((fullName, index) => {
                const categorizedSuggestions = generateCategorizedSuggestions(fullName);
                renderResult(fullName, categorizedSuggestions, index);

                // Collect for global copy/export
                Object.values(categorizedSuggestions).flat().forEach(s => allSuggestionsStore.push(s));
            });

            resultActions.style.display = allSuggestionsStore.length > 0 ? 'flex' : 'none';
            generateBtn.classList.remove('loading');
            generateBtn.disabled = false;
        }, 400);
    });

    clearBtn.addEventListener('click', () => {
        nameInput.value = '';
        customTitle.value = '';
        resultsContainer.innerHTML = '';
        allSuggestionsStore = [];
        resultActions.style.display = 'none';
        showToast('تم المسح بنجاح', 'success');
    });

    function generateCategorizedSuggestions(name) {
        const categories = {
            'رسمي (Official)': new Set(),
            'إبداعي (Creative)': new Set(),
            'اجتماعي (Social)': new Set()
        };

        const cleanName = name.trim();
        const parts = cleanName.split(/\s+/);
        const firstName = parts[0];
        const lastName = parts[parts.length - 1];
        const userTitle = customTitle.value.trim();

        // 1. Official
        categories['رسمي (Official)'].add(cleanName);
        if (userTitle) categories['رسمي (Official)'].add(`${userTitle} ${cleanName}`);
        basicTitles.forEach(t => categories['رسمي (Official)'].add(`${t} ${cleanName}`));
        if (parts.length > 1) categories['رسمي (Official)'].add(`${firstName} ${lastName}`);

        // 2. Creative
        const creativeSuffixes = ['المبدع', 'النجم', 'المتألق', 'الفنان', 'العالمي'];
        creativeSuffixes.forEach(s => {
            categories['إبداعي (Creative)'].add(`${cleanName} - ${s}`);
            categories['إبداعي (Creative)'].add(`${s} ${firstName}`);
        });

        // 3. Social (Transliteration & Simple)
        categories['اجتماعي (Social)'].add(firstName);
        categories['اجتماعي (Social)'].add(transliterate(firstName));
        if (parts.length > 1) categories['اجتماعي (Social)'].add(`${firstName}_${lastName}`);

        // Convert sets to arrays
        return Object.fromEntries(
            Object.entries(categories).map(([k, v]) => [k, Array.from(v).slice(0, 10)])
        );
    }

    function renderResult(original, categorized, index) {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.style.animationDelay = `${index * 0.1}s`;

        let html = `
            <div class="card-header">
                <span class="original-name">${original}</span>
            </div>
        `;

        for (const [catName, suggestions] of Object.entries(categorized)) {
            if (suggestions.length === 0) continue;
            html += `
                <div class="category-block">
                    <div class="category-title">${catName}</div>
                    <div class="suggestions-grid">
                        ${suggestions.map(s => `
                            <div class="suggestion-item" onclick="copyToClipboard('${s}')">
                                <span class="suggestion-text">${s}</span>
                                <svg class="copy-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                </svg>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        card.innerHTML = html;
        resultsContainer.appendChild(card);
    }

    // --- Utilities ---
    function transliterate(text) {
        const charMap = {
            'ا': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
            'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't',
            'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
            'ه': 'h', 'و': 'w', 'ي': 'y', 'ة': 'a', 'ى': 'a'
        };
        return text.split('').map(char => charMap[char] || char).join('').toLowerCase();
    }

    window.copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            showToast('تم النسخ إلى الحافظة!', 'success');
        });
    };

    copyAllTotalBtn.addEventListener('click', () => {
        if (allSuggestionsStore.length > 0) {
            const allText = Array.from(new Set(allSuggestionsStore)).join('\n');
            navigator.clipboard.writeText(allText).then(() => {
                showToast('تم نسخ جميع الاقتراحات!', 'success');
            });
        }
    });

    exportExcelBtn.addEventListener('click', () => {
        if (allSuggestionsStore.length === 0) return;
        let csvContent = "\ufeffالاسم الأصلي,الاقتراح\n";
        document.querySelectorAll('.result-card').forEach(card => {
            const original = card.querySelector('.original-name').textContent;
            card.querySelectorAll('.suggestion-text').forEach(s => {
                const suggestion = s.textContent;
                csvContent += `"${original.replace(/"/g, '""')}" , "${suggestion.replace(/"/g, '""')}"\n`;
            });
        });
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `suggestions_${Date.now()}.csv`;
        link.click();
        showToast('تم تصدير الملف بنجاح!', 'success');
    });

    function showToast(message, type = 'success') {
        toast.className = 'toast show ' + type;
        const icon = type === 'success' ?
            `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>` :
            `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
        toast.innerHTML = icon + `<span>${message}</span>`;
        setTimeout(() => toast.classList.remove('show'), 3000);
    }
});
