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

<style>
  :global(main) {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 80px);
    padding: 20px;
  }

  h1 {
    text-align: center;
    margin-bottom: 30px;
    color: #323232;
    font-size: 2rem;
  }

  form {
    width: 100%;
    max-width: 400px;
    padding: 30px;
    background: white;
    border-radius: 8px;
    border: 2px solid #323232;
    box-shadow: 4px 4px #323232;
  }

  form > div {
    margin-bottom: 20px;
  }

  label {
    display: block;
    margin-bottom: 8px;
    font-weight: 600;
    color: #323232;
    font-size: 16px;
  }

  input {
    width: 100%;
    padding: 12px;
    border-radius: 5px;
    border: 2px solid #323232;
    background-color: white;
    font-size: 16px;
    color: #323232;
    box-sizing: border-box;
  }

  input:focus {
    border-color: var(--login-button-purple);
    outline: none;
  }

  input:disabled {
    background-color: #f5f5f5;
    color: #999;
    cursor: not-allowed;
  }

  button {
    width: 100%;
    height: 45px;
    border-radius: 5px;
    border: 2px solid #323232;
    background-color: var(--login-button-purple);
    box-shadow: 4px 4px #323232;
    font-size: 17px;
    font-weight: 600;
    color: white;
    cursor: pointer;
    transition: all 0.1s ease;
  }

  button:hover:not(:disabled) {
    background-color: #5040e0;
  }

  button:active:not(:disabled) {
    box-shadow: 0px 0px #323232;
    transform: translate(3px, 3px);
  }

  button:disabled {
    background-color: #cccccc;
    color: #666;
    cursor: not-allowed;
    box-shadow: 2px 2px #999;
  }

  p {
    text-align: center;
    margin-top: 20px;
    font-size: 16px;
    color: #323232;
  }

  p a {
    color: var(--login-button-purple);
    text-decoration: none;
    font-weight: 600;
    margin-left: 5px;
  }

  p a:hover {
    text-decoration: underline;
  }

  @media (max-width: 768px) {
    h1 {
      font-size: 1.5rem;
      margin-bottom: 20px;
    }

    form {
      max-width: 100%;
      padding: 20px;
    }

    label {
      font-size: 14px;
      margin-bottom: 6px;
    }

    input {
      padding: 10px;
      font-size: 14px;
    }

    button {
      height: 42px;
      font-size: 16px;
    }

    p {
      font-size: 14px;
    }
  }

  @media (max-width: 480px) {
    :global(main) {
      padding: 10px;
    }

    h1 {
      font-size: 1.3rem;
      margin-bottom: 15px;
    }

    form {
      padding: 15px;
      box-shadow: 3px 3px #323232;
    }

    form > div {
      margin-bottom: 15px;
    }

    label {
      font-size: 13px;
      margin-bottom: 5px;
    }

    input {
      padding: 8px;
      font-size: 13px;
    }

    button {
      height: 40px;
      font-size: 15px;
      box-shadow: 3px 3px #323232;
    }

    button:active:not(:disabled) {
      transform: translate(2px, 2px);
    }

    p {
      font-size: 13px;
      margin-top: 15px;
    }
  }
</style>
