document.addEventListener('DOMContentLoaded', () => {
    const pageName = window.location.pathname.split('/').pop().replace('.html', '');
    fetch(`/api/page-content/${pageName}`)
        .then(res => res.json())
        .then(data => renderContent(data))
        .catch(err => console.error('Error loading page data:', err));
});

function renderContent(data) {
    const container = document.getElementById('dynamic-content');
    if (!container) return;

    // Add heading
    data.headings?.forEach(h => {
        const h1 = document.createElement('h1');
        h1.textContent = h.heading_text;
        container.appendChild(h1);
    });

    // Add paragraph
    data.paragraphs?.forEach(p => {
        const pEl = document.createElement('p');
        pEl.textContent = p.paragraph_text;
        container.appendChild(pEl);
    });

    // Add image
    data.images?.forEach(img => {
        const imgEl = document.createElement('img');
        imgEl.src = img.file_path;
        imgEl.alt = img.alt_text || '';
        container.appendChild(imgEl);
    });
}
