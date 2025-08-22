
const socket = io(); 

        document.addEventListener('DOMContentLoaded', loadHistoryContentForDisplay);

        
socket.on('historyUpdate', (data) => {

    console.log('Received history update notification:', data);       
    loadHistoryContentForDisplay();
        
});

function renderHistoryImages() {
const section = document.getElementById('imageSection');
section.innerHTML = '';

images.forEach(image => {
        const img = document.createElement('img');
        img.src = image.file_path;
        img.alt = image.alt_text || 'Image';
        img.title = image.title || '';
        img.className = 'history-image'; 
        section.appendChild(img);
    });
}

   async function loadHistoryContentForDisplay() {
    const loadingDiv = document.getElementById('loadingHistoryDisplay');
    const contentDiv = document.getElementById('historyContentDisplay');
    const errorDiv = document.getElementById('errorHistoryDisplay');
    const imageSection = document.getElementById('imageSection'); 

    loadingDiv.style.display = 'block';
    contentDiv.style.display = 'none';
    errorDiv.style.display = 'none';

    try {
        const response = await fetch('/api/history-content');
        const data = await response.json();

        // Render heading
        if (data.headings?.length > 0) {
            const heading = data.headings[0];
            const headingPlaceholder = document.getElementById('headingPlaceholder');
            headingPlaceholder.innerHTML = '';

            if (heading.heading_level && heading.heading_text) {
                const dynamicHeading = document.createElement(heading.heading_level);
                dynamicHeading.innerText = heading.heading_text;
                dynamicHeading.classList.add('page-heading');
                headingPlaceholder.appendChild(dynamicHeading);
            }
        }

        // Sort and then render paragraphs
        const sortedParagraphs = data.paragraphs.sort((a, b) => a.display_order - b.display_order);
        contentDiv.innerHTML = ''; 
        sortedParagraphs.forEach((para) => {
            const paraDiv = document.createElement('div');
            paraDiv.className = 'dynamic-paragraph';
            paraDiv.innerHTML = `<p>${para.paragraph_text}</p>`;
            contentDiv.appendChild(paraDiv);
        });

        // Render images dynamically
        imageSection.innerHTML = ''; 
        data.images.forEach((image) => {
            const img = document.createElement('img');
            img.src = image.file_path;
            img.alt = image.alt_text || 'Image';
            img.title = image.title || '';
            img.className = 'history-image'; 
            imageSection.appendChild(img);
        });

        loadingDiv.style.display = 'none';
        contentDiv.style.display = 'block';

    } catch (error) {
        console.error('Error loading history content for display:', error);
        loadingDiv.style.display = 'none';
        errorDiv.textContent = `Could not load history: ${error.message}`;
        errorDiv.style.display = 'block';
    }
}

//attaching-new-links-in-nav-bar

  async function loadNavLinks() {
    try {
      const res = await fetch('/api/pages');
      const pages = await res.json();
      const nav = document.getElementById('nav-list');
      pages.forEach(page => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `/${page.slug}.html`; 
        a.textContent = page.title;
        li.appendChild(a);
        nav.appendChild(li);
      });
    } catch (err) {
      console.error('Error loading nav links:', err);
    }
  }

  loadNavLinks();


