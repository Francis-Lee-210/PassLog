<script>
  import { makeClient } from '$lib/js/http.js';
  import urls from '$lib/js/api-urls.js';
  import { goto } from '$app/navigation';
  
  const http = makeClient();
  
  let username = '';
  let password = '';
  let error = '';
  let isLoading = false;
  let usernameError = '';
  let passwordError = '';
  
  // Handle input changes, clear error message for corresponding field
  function handleInputChange(field) {
    if (field === 'username') {
      usernameError = '';
      // If both fields have no errors, clear general error
      if (!passwordError) {
        error = '';
      }
    } else if (field === 'password') {
      passwordError = '';
      // If both fields have no errors, clear general error
      if (!usernameError) {
        error = '';
      }
    }
  }
  
  // Auto focus on field with error
  function focusOnErrorField() {
    if (usernameError) {
      document.getElementById('username')?.focus();
    } else if (passwordError) {
      document.getElementById('password')?.focus();
    }
  }
  
  async function handleLogin() {
    // Reset error status
    error = '';
    usernameError = '';
    passwordError = '';

    // Basic validation
    if (!username) {
      usernameError = 'Please enter username';
    }

    if (!password) {
      passwordError = 'Please enter password';
    }

    if (!username || !password) {
      if (!error) {
        error = 'Please fill in all required fields';
      }
      focusOnErrorField();
      return;
    }
    
    try {
      isLoading = true;
      
      const response = await http.post(urls.auth.login, {
        username,
        password
      });
      
      if (response.token) {
        http.setToken(response.token);
        goto('/ArticleAbstracts');
      }
    } catch (err) {
      console.error('Login error:', err);

      // Provide more specific error messages based on error type
      // Note: HTTP client directly sets status property on error object
      if (err.status === 401) {
        // Username or password incorrect, use more friendly message
        error = 'Incorrect username or password, please try again';
        passwordError = 'Password is incorrect, please re-enter';
        // Clear password field
        password = '';
      } else if (err.status === 422) {
        error = 'Please fill in both username and password completely';
      } else if (err.status === 500) {
        error = 'Server error, please try again later';
      } else if (err.message) {
        // Use server-returned error message
        error = `Login failed: ${err.message}`;
      } else {
        // Network error or other errors
        error = 'Login failed, please try again later';
      }

      focusOnErrorField();
    } finally {
      isLoading = false;
    }
  }
</script>

<svelte:head>
  <title>Login</title>
</svelte:head>

<h1>Login</h1>

<form on:submit|preventDefault={handleLogin}>
  <div>
    <label for="username">Username</label>
    <input
      type="text"
      id="username"
      bind:value={username}
      on:input={() => handleInputChange('username')}
      placeholder="Please enter username"
      disabled={isLoading}
    />
    {#if usernameError}
      <div style="color: red; font-size: 0.9em;">{usernameError}</div>
    {/if}
  </div>

  <div>
    <label for="password">Password</label>
    <input
      type="password"
      id="password"
      bind:value={password}
      on:input={() => handleInputChange('password')}
      placeholder="Please enter password"
      disabled={isLoading}
    />
    {#if passwordError}
      <div style="color: red; font-size: 0.9em;">{passwordError}</div>
    {/if}
  </div>

  {#if error}
    <div style="color: red; margin-top: 10px; padding: 8px; background-color: #ffebee; border-radius: 4px;">
      {error}
    </div>
  {/if}

  <button type="submit" disabled={isLoading} style="margin-top: 15px;">
    {isLoading ? 'Logging in...' : 'Login'}
  </button>
</form>

<p>Don't have an account? <a href="/register">Register now</a></p>
