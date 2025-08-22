// Global Variables
let currentPageId = null;
let headings = [];
let paragraphs = [];
let images = [];

document.addEventListener('DOMContentLoaded', () => {
    loadHistoryContent();
});

async function loadHistoryContent() {
    try {
        const response = await fetch('/api/history-content');
        const data = await response.json();

        if (response.ok) {
            currentPageId = data.pageId;
            headings = data.headings;
            paragraphs = data.paragraphs;
            images = data.images;

            renderContent();
            hideLoading();
        } else {
            showError('Failed to load content: ' + (data.message || '')); hideLoading();
        }
    } catch (error) {
        showError('Error loading content: ' + error.message); hideLoading();
    }
}

function renderContent() {
    renderHeadings();
    renderParagraphs();
    renderImages();
}

function renderHeadings() {
    const section = document.getElementById('headingSection');
    section.innerHTML = '';
    headings.forEach((heading, index) => {
        const div = document.createElement('div');
        div.className = 'history-section';
        div.innerHTML = `
            <div class="section-label">
                <strong>Heading ${index + 1} (${heading.heading_level.toUpperCase()})</strong>
                <p>${heading.heading_text}</p>
            </div>
            <input type="text" id="heading_${heading.phid}" class="content-textarea" value="${heading.heading_text}" style="height: 50px;">
            <select id="headingLevel_${heading.phid}" class="select-dropdown">
                ${[1,2,3,4,5,6].map(h => `<option value="h${h}" ${heading.heading_level === 'h'+h ? 'selected' : ''}>H${h}</option>`).join('')}
            </select>
            <button class="update-btn" onclick="updateHeading(${heading.phid})">Update Heading</button>
            <button class="delete-btn" onclick="deleteHeading(${heading.phid})">Delete</button>
        `;
        section.appendChild(div);
    });
}

function renderParagraphs() {
    const section = document.getElementById('paragraphSection');
    section.innerHTML = '';
    paragraphs.forEach((para, index) => {
        const div = document.createElement('div');
        div.className = 'history-section';
        div.innerHTML = `
            <div class="section-label">
                <strong>Paragraph ${index + 1}</strong>
                <p>${para.paragraph_text.substring(0, 100)}...</p>
            </div>
            <textarea id="paragraph_${para.ppid}" class="content-textarea">${para.paragraph_text}</textarea>
            <button class="update-btn" onclick="updateParagraph(${para.ppid})">Update Paragraph</button>
            <button class="delete-btn" onclick="deleteParagraph(${para.ppid})">Delete</button>
        `;
        section.appendChild(div);
    });
}

function renderImages() {
    const grid = document.getElementById('imagesGrid');
    grid.innerHTML = '';
    images.forEach(image => {
        const div = document.createElement('div');
        div.className = 'image-item';
        div.innerHTML = `
            <img src="${image.file_path}" alt="${image.alt_text || 'Image'}">
            <p><strong>File:</strong> ${image.original_name}</p>
            <p><strong>Alt:</strong> ${image.alt_text || 'None'}</p>
            <button class="delete-btn" onclick="deleteImage(${image.pmid})">Delete Image</button>
        `;
        grid.appendChild(div);
    });
}

async function updateHeading(id) {
    const text = document.getElementById(`heading_${id}`).value;
    const level = document.getElementById(`headingLevel_${id}`).value;
    if (!text.trim()) return showError('Heading text cannot be empty');

    try {
        const res = await fetch(`/api/update-heading/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ heading_text: text, heading_level: level })
        });
        const data = await res.json();
        res.ok ? (showSuccess('Heading updated.'), loadHistoryContent()) : showError(data.message);
    } catch (err) {
        showError('Error updating heading: ' + err.message);
    }
}

async function updateParagraph(id) {
    const text = document.getElementById(`paragraph_${id}`).value;
    if (!text.trim()) return showError('Paragraph text cannot be empty');

    try {
        const res = await fetch(`/api/update-paragraph/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ paragraph_text: text })
        });
        const data = await res.json();
        res.ok ? (showSuccess('Paragraph updated.'), loadHistoryContent()) : showError(data.message);
    } catch (err) {
        showError('Error updating paragraph: ' + err.message);
    }
}

async function addNewHeading() {
    const text = document.getElementById('newHeadingText').value;
    const level = document.getElementById('newHeadingLevel').value;
    if (!text.trim()) return showError('Heading text cannot be empty');

    try {
        const res = await fetch('/api/add-heading', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page_id: currentPageId, heading_text: text, heading_level: level, section_name: 'main' })
        });
        const data = await res.json();
        if (res.ok) {
            showSuccess('New heading added.');
            document.getElementById('newHeadingText').value = '';
            document.getElementById('newHeadingLevel').value = 'h1';
            loadHistoryContent();
        } else showError(data.message);
    } catch (err) {
        showError('Error adding heading: ' + err.message);
    }
}

async function addNewParagraph() {
    const paragraphText = document.getElementById('newParaContent').value;

    if (!paragraphText.trim()) {
        alert('Please enter paragraph text');
        return;
    }

    // Use the correct `currentPageId` from `loadHistoryContent()`
    const page_id = currentPageId;  // Must be globally available!

    try {
        const response = await fetch('/api/add-paragraph', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                page_id,
                paragraph_text: paragraphText,
                section_name: 'main'  // or something meaningful
            })
        });

        const result = await response.json();

        if (response.ok) {
            alert('Paragraph added successfully!');
            document.getElementById('newParaContent').value = '';
            await loadHistoryContent(); // reload all updated paragraphs
        } else {
            alert(result.message || 'Failed to add paragraph');
        }
    } catch (error) {
        console.error('Error adding paragraph:', error);
        alert('An error occurred while adding paragraph');
    }
}


async function uploadImage() {
    const fileInput = document.getElementById('imageFile');
    if (!fileInput.files[0]) return showError('Please select an image file');
    const altText = document.getElementById('imageAltText').value;
    const title = document.getElementById('imageTitle').value;

    const formData = new FormData();
    formData.append('image', fileInput.files[0]);
    formData.append('page_id', currentPageId);
    formData.append('alt_text', altText);
    formData.append('title', title);
    formData.append('section_name', 'main');

    try {
        const res = await fetch('/api/upload-image', {
            method: 'POST',
            body: formData
        });
        const data = await res.json();
        if (res.ok) {
            showSuccess('Image uploaded.');
            fileInput.value = '';
            document.getElementById('imageAltText').value = '';
            document.getElementById('imageTitle').value = '';
            loadHistoryContent();
        } else showError(data.message);
    } catch (err) {
        showError('Error uploading image: ' + err.message);
    }
}

async function deleteItem(endpoint, id, type) {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;
    try {
        const res = await fetch(`/api/${endpoint}/${id}`, { method: 'DELETE' });
        const data = await res.json();
        res.ok ? (showSuccess(`${type} deleted.`), loadHistoryContent()) : showError(data.message);
    } catch (err) {
        showError(`Error deleting ${type}: ` + err.message);
    }
}

const deleteImage = (id) => deleteItem('delete-image', id, 'image');
const deleteParagraph = (id) => deleteItem('delete-paragraph', id, 'paragraph');
const deleteHeading = (id) => deleteItem('delete-heading', id, 'heading');

function showSuccess(msg) {
    const el = document.getElementById('successMessage');
    el.textContent = msg; el.style.display = 'block';
    document.getElementById('errorMessage').style.display = 'none';
    setTimeout(() => el.style.display = 'none', 5000);
}

function showError(msg) {
    const el = document.getElementById('errorMessage');
    el.textContent = msg; el.style.display = 'block';
    document.getElementById('successMessage').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loadingDiv').style.display = 'none';
    document.getElementById('historyContent').style.display = 'block';
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = '/';
    }
}

//add new page

async function createNewPage() {
    const pageName = document.getElementById('newPageName').value.trim();
    const heading = document.getElementById('newPageHeading').value.trim();
    const paragraph = document.getElementById('newPageParagraph').value.trim();
    const imagePath = document.getElementById('newPageImage').value.trim();

    if (!pageName) return showError("Page name is required");

    try {
        const res = await fetch('/api/create-page', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                page_name: pageName,
                heading,
                paragraph,
                image_path: imagePath
            })
        });

        const data = await res.json();
        if (res.ok) {
            showSuccess(data.message || 'Page created!');
            // Optionally reload or clear the form
        } else {
            showError(data.message || 'Failed to create page');
        }
    } catch (err) {
        console.error(err);
        showError('Error creating page: ' + err.message);
    }
}

function toggleAddPageForm() {
  const form = document.getElementById('addPageForm');
  const icon = document.querySelector('.plus-icon');
  form.classList.toggle('hidden');
  icon.textContent = form.classList.contains('hidden') ? '+' : '−';
}


