
    document.addEventListener('DOMContentLoaded', () => {
    
    const signupForm = document.getElementById('signupForm');
    const errorMessageDiv = document.getElementById('errorMessage');
    const successMessageDiv = document.getElementById('successMessage');
    const signupBtn = document.getElementById('signupBtn');
    const signupText = document.getElementById('signupText');

    if (signupForm) {
        signupForm.addEventListener('submit', async (event) => {
            event.preventDefault(); 

            errorMessageDiv.style.display = 'none'; 
            errorMessageDiv.textContent = '';

            successMessageDiv.style.display = 'none';
            successMessageDiv.textContent = '';

            signupBtn.disabled = true;
            signupText.textContent = 'Creating Account...';

            const username = signupForm.username.value.trim();
            const email = signupForm.email.value.trim();
            const password = signupForm.password.value.trim();
            const confirmPassword = signupForm.confirmPassword.value.trim();


            if (password !== confirmPassword) {
                errorMessageDiv.textContent = 'Passwords do not match.';
                errorMessageDiv.style.display = 'block';
                signupBtn.disabled = false;
                signupText.textContent = 'Create Account';
                return;
            }
            if (password.length < 6) {
                errorMessageDiv.textContent = 'Password must be at least 6 characters long.';
                errorMessageDiv.style.display = 'block';
                signupBtn.disabled = false;
                signupText.textContent = 'Create Account';
                return;
            }
            if (username.length < 3) {
                errorMessageDiv.textContent = 'Username must be at least 3 characters long.';
                errorMessageDiv.style.display = 'block';
                signupBtn.disabled = false;
                signupText.textContent = 'Create Account';
                return;
            }

            try {
                const response = await fetch('/api/signup', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, email, password }),
                });

                const data = await response.json();

                if (response.ok) {
                    successMessageDiv.textContent = data.message;
                    successMessageDiv.style.display = 'block';
                    signupForm.reset(); 
                    
                    setTimeout(() => {
                        window.location.href = '/'; // Redirect to login page
                    }, 2000);
                } else {
                    
                    errorMessageDiv.textContent = data.message || 'An unknown error occurred during signup.';
                    errorMessageDiv.style.display = 'block';
                }
            } catch (error) {
                console.error('Error during signup:', error);
                errorMessageDiv.textContent = 'Network error. Please try again.';
                errorMessageDiv.style.display = 'block';
            } finally {

                signupBtn.disabled = false;
                signupText.textContent = 'Create Account';
            }
        });
    }
});