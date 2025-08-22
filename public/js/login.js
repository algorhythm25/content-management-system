    
    document.addEventListener('DOMContentLoaded', () => {

    const loginForm = document.getElementById('loginForm');
    const errorMessageDiv = document.getElementById('errorMessage');
    const loginBtn = document.getElementById('loginBtn');
    const loginText = document.getElementById('loginText');

    if (!loginForm || !errorMessageDiv || !loginBtn || !loginText) {

        console.error("Error: One or more required HTML elements for login.js were not found.");
        return; 
    }

    loginForm.addEventListener('submit', async (event) => {
        
        event.preventDefault(); 

        errorMessageDiv.style.display = 'none'; 
        errorMessageDiv.textContent = '';

        loginBtn.disabled = true;
        loginText.textContent = 'Logging In...';

       const username = loginForm.username.value.trim();
       const password = loginForm.password.value.trim();

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok) { 
                alert(data.message + ` Welcome, ${data.user.username}!`);

                // Go to a admin-dashboard after sucessful login

                window.location.href = '/admin-dashboard.html';
    
            } else {

                errorMessageDiv.textContent = data.message || 'An unknown error occurred during login.';
                errorMessageDiv.style.display = 'block';
            }
        } catch (error) {

            console.error('Error during login:', error);
            errorMessageDiv.textContent = 'Network error. Please try again.';
            errorMessageDiv.style.display = 'block';

        } finally {

            loginBtn.disabled = false;
            loginText.textContent = 'Login';
        }
    });
});