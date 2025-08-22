document.addEventListener('DOMContentLoaded', () => {
    const feedbackForm = document.getElementById('feedbackForm');
    const captchaDisplay = document.getElementById('captchaDisplay');
    const changeCaptchaBtn = document.getElementById('changeCaptchaBtn');
    const captchaInput = document.getElementById('captchaInput');
    const formSubmissionMessage = document.getElementById('form-submission-message');

    // New Modal elements
    const feedbackModal = document.getElementById('feedbackModal');
    const modalMessage = document.getElementById('modalMessage');
    const closeButton = document.querySelector('.close-button');
    const modalContent = document.querySelector('.modal-content');

    let currentCaptchaText = '';

    // Function to generate CAPTCHA
    function generateCaptcha() {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let captcha = '';
        for (let i = 0; i < 6; i++) { // 6-character CAPTCHA
            captcha += characters.charAt(Math.floor(Math.random() * characters.length));
        }
        currentCaptchaText = captcha;
        captchaDisplay.textContent = captcha;
    }

    // Function to show validation errors
    function showError(elementId, message) {
        const inputElement = document.getElementById(elementId);
        const errorElement = document.getElementById(`${elementId}-error`);
        if (inputElement) {
            inputElement.classList.add('invalid');
        }
        if (errorElement) {
            errorElement.textContent = message;
        }
    }

    // Function to clear validation errors
    function clearError(elementId) {
        const inputElement = document.getElementById(elementId);
        const errorElement = document.getElementById(`${elementId}-error`);
        if (inputElement) {
            inputElement.classList.remove('invalid');
        }
        if (errorElement) {
            errorElement.textContent = '';
        }
    }

     // New: Function to display the modal with a message and type
    function showModal(message, type) {
        modalMessage.textContent = message;
        modalContent.classList.remove('success-message', 'error-message'); // Clear previous types
        modalContent.classList.add(`${type}-message`); // Add current type class
        feedbackModal.style.display = 'flex'; // Show the modal
    }

    // New: Function to hide the modal
    function hideModal() {
        feedbackModal.style.display = 'none'; // Hide the modal
        modalMessage.textContent = ''; // Clear message
        modalContent.classList.remove('success-message', 'error-message'); // Clean up classes
    }

    // Client-side validation function
    function validateForm() {
        let isValid = true;

        // Clear previous errors
        clearError('name');
        clearError('address'); // Even if not required, good practice for potential future validation
        clearError('country');
        clearError('email');
        clearError('phone1');
        clearError('phone2');
        clearError('fax');
        clearError('feedbackDetails');
        clearError('captchaInput');
        formSubmissionMessage.textContent = ''; // Clear submission message

        // Validate Name (required)
        if (feedbackForm.name.value.trim() === '') {
            showError('name', 'Name is required.');
            isValid = false;
        }

        // Validate Email (optional, but if entered, must be valid format)
        if (feedbackForm.email.value.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(feedbackForm.email.value.trim())) {
            showError('email', 'Invalid Email ID format.');
            isValid = false;
        }

        // Validate Phone 1 (optional, basic check for numbers only if entered)
        if (feedbackForm.phone1.value.trim() !== '' && !/^\+?[0-9\s-]{7,15}$/.test(feedbackForm.phone1.value.trim())) {
            showError('phone1', 'Invalid Phone No 1 format.');
            isValid = false;
        }

        // Validate Feedback Details (required)
        if (feedbackForm.feedbackDetails.value.trim() === '') {
            showError('feedbackDetails', 'Feedback details are required.');
            isValid = false;
        }

        // Validate CAPTCHA
        if (captchaInput.value.trim() === '') {
            showError('captchaInput', 'CAPTCHA verification is required.');
            isValid = false;
        } else if (captchaInput.value.trim() !== currentCaptchaText) {
            showError('captchaInput', 'Incorrect CAPTCHA. Please try again.');
            isValid = false;
            generateCaptcha(); // Generate new CAPTCHA on incorrect attempt
            captchaInput.value = ''; // Clear input
        }

        return isValid;
    }

    // Event Listeners
    changeCaptchaBtn.addEventListener('click', generateCaptcha);

    // New: Close modal on close button click
    closeButton.addEventListener('click', hideModal);

    // New: Close modal if user clicks outside the modal content
    window.addEventListener('click', (event) => {
        if (event.target === feedbackModal) {
            hideModal();
        }
    });

    feedbackForm.addEventListener('submit', async (event) => {
        event.preventDefault(); // Prevent default form submission

        if (!validateForm()) {
            formSubmissionMessage.style.color = '#dc3545';
            formSubmissionMessage.textContent = 'Please correct the errors in the form.';
            return;
        }

        // Show a loading message
        const submitBtn = feedbackForm.querySelector('.submit-btn');
        submitBtn.disabled = true; // Disable button during submission

        const formData = new FormData(feedbackForm);
        const data = {};
        for (let [key, value] of formData.entries()) {
            data[key] = value;
        }

        try {
            // Replace with your actual backend endpoint for feedback submission
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showModal(result.message || 'Feedback submitted successfully!', 'success');  
                feedbackForm.reset(); // Clear the form
                generateCaptcha(); // Generate a new CAPTCHA
            } else {
                showModal(result.message || 'Failed to submit feedback. Please try again.', 'error');
                if (result.message && result.message.includes('CAPTCHA')) {
                }
            }
        } catch (error) {
            console.error('Error submitting feedback:', error);
            showModal('An unexpected error occurred. Please try again later.', 'error');
        } finally {
            submitBtn.disabled = false; // Re-enable button
        }
    });

    feedbackForm.addEventListener('reset', () => {
        // Clear all errors and messages on reset
        setTimeout(() => { // Small delay to allow reset to complete
            clearError('name');
            clearError('address');
            clearError('country');
            clearError('email');
            clearError('phone1');
            clearError('phone2');
            clearError('fax');
            clearError('feedbackDetails');
            clearError('captchaInput');
            /*generateCaptcha();*/ // Generate new CAPTCHA
        }, 50);
    });

    // Initial CAPTCHA generation
    generateCaptcha();
});