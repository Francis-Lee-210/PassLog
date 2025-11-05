<script>
    import { createEventDispatcher } from 'svelte';
    import { makeClient } from '$lib/js/http.js';
    import urls from '$lib/js/api-urls.js';
    import { goto } from '$app/navigation';

    const dispatch = createEventDispatcher();
    const http = makeClient();

    export let isOpen = false;

    let username = '';
    let password = '';

    let error = '';
    let isLoading = false;
    let usernameError = '';
    let passwordError = '';

    function handleInputChange(field){
        if(field === 'username'){
            usernameError = '';
            if(!passwordError){
                error = '';
            }
        } else if(field === 'password'){
            passwordError = '';
            if(!usernameError){
                error = '';
            }
        }
    }

    function focusOnErrorField(){
        if(usernameError){
            document.getElementById('modal-username')?.focus();
        } else if(passwordError){
            document.getElementById('modal-password')?.focus();
        }
    }

    async function handleLogin(){
        error = '';
        usernameError = '';
        passwordError = '';

        if(!username){
            usernameError = 'Username is required.';
        }
        if(!password){
            passwordError = 'Password is required.';
        }
        if(usernameError || passwordError){
            if(!error){
                error = 'Please fix the errors above.';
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

            if(response.token){
                http.setToken(response.token);
                closeModal();
                goto('/ArticleAbstracts');
            }
        }catch(err){
            console.error('Login Error:', err);
            if(err.status === 401){
                error = 'Invalid username or password. Please try again.';
                passwordError = 'Invalid password. Please try again.';
                password = '';
            }else if(err.status === 422){
                error = 'Validation error. Please check your input.';
            }else if(err.status === 500){
                error = 'Server error. Please try again later.';
            }else if(err.message){
                error = 'Login failed: ${err.message}';
            }else{
                error = 'An unknown error occurred. Please try again.';
            }

            focusOnErrorField();
        }finally{
            isLoading = false;
        }
    }

    function closeModal(){
        isOpen = false;
        username = '';
        password = '';
        error = '';
        usernameError = '';
        passwordError = '';
        isLoading = false;
        dispatch('close');
    }

    function handleBackdropClick(event){
        if(event.target === event.currentTarget){
            closeModal();
        }
    }
</script>

<svelte:window on:keydown={(e) => e.key === 'Escape' && isOpen && closeModal()} />
<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
{#if isOpen}
<!-- svelte-ignore a11y-click-events-have-key-events -->
<div class="modal_backdrop" on:click={handleBackdropClick} role="dialog" aria-modal="true">
    <div class="flipcard">
        <div class="loginCard">
            <div class="title">
                <h2>Login</h2>
            </div>
            <form on:submit|preventDefault={handleLogin} class="loginForm">
                <div class="inputGroup">
                    <input 
                        type="text"
                        id="modal-username"
                        placeholder="Please enter your username"
                        bind:value={username}
                        name="username"
                        class="loginCard_input"
                        class:error={usernameError}
                        on:input={() => handleInputChange('username')}
                        disabled={isLoading}
                        required
                    >
                    {#if usernameError}
                        <div class="error_message">{usernameError}</div>
                    {/if}
                </div>

                <div class="inputGroup">
                    <input 
                        type="password"
                        id="modal-password"
                        placeholder="Please enter your password"
                        bind:value={password}
                        name="password"
                        class="loginCard_input"
                        class:error={passwordError}
                        on:input={() => handleInputChange('password')}
                        disabled={isLoading}
                        required
                    >
                    {#if passwordError}
                        <div class="error_message">{passwordError}</div>
                    {/if}
                </div>

                {#if error}
                    <div class="general_error">{error}</div>
                {/if}

                <div class="buttonGroup">
                    <button type="button" class="cancelButton" on:click={closeModal} disabled={isLoading}>Cancel</button>
                    <button type="submit" class="loginButton" disabled={isLoading}>{isLoading ? 'Logging in...' : 'Login'}</button>
                </div>
            </form>
        </div>
    </div>
</div>
{/if}

<style>
    .modal_backdrop {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(4px);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1000;
        animation:fadeIn 0.3s ease-in-out;
    }

    @keyframes fadeIn {
        from {
            opacity: 0;
        }
        to {
            opacity: 1;
        }
    }

    .flipcard {
        width: 300px;
        min-height: 350px;
        max-height: 90vh;
        position: relative;
        background-color: transparent;
        perspective: 1000px;
        text-align: center;
        animation: slideIn 0.5s ease-in-out;
    }

    @keyframes slideIn {
        from {
            transform: translateY(-20px) scale(0.95);
            opacity: 0;
        }
        to {
            transform: translateY(0) scale(1);
            opacity: 1;
        }
    }

    .loginCard {
        padding: 20px;
        position: absolute;
        display: flex;
        flex-direction: column;
        justify-content: center;
        background: lightgrey;
        gap: 15px;
        border-radius: 5px;
        border: 2px solid #323232;
        box-shadow: 4px 4px #323232;
        width: 100%;
        min-height: 310px;
        box-sizing: border-box;
    }

    .title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
    }

    .title h2 {
        margin: 0;
        font-size: 24px;
        color: #323232;
        flex-grow: 1;
    }

    .loginForm {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 15px;
    }

    .inputGroup {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
    }

    .loginCard_input {
        width: 250px;
        height: 40px;
        border-radius: 5px;
        border: 2px solid #323232;
        background-color: white;
        font-size: 15px;
        color: #323232;
        padding: 5px 10px;
        outline: none;
    }

    .loginCard_input::placeholder {
        color: #666;
        opacity: 0.8;
    }

    .loginCard_input:focus {
        border: 2px solid #2d8cf0;
    }

    .loginButton {
        width: 120px;
        height: 40px;
        border-radius: 5px;
        border: 2px solid #323232;
        background-color: #4CAF50;
        box-shadow: 4px 4px #323232;
        font-size: 17px;
        font-weight: 600;
        color: #323232;
        cursor: pointer;
    }

    .loginButton:active {
        box-shadow: 0px 0px #323232;
        transform: translate(3px, 3px);
    }

    .buttonGroup {
        display: flex;
        gap: 10px;
        justify-content: center;
        margin-top: 10px;
    }
    
    .cancelButton {
        width: 120px;
        height: 40px;
        border-radius: 5px;
        border: 2px solid #323232;
        background-color: #f0f0f0;
        box-shadow: 4px 4px #323232;
        font-size: 17px;
        font-weight: 600;
        color: #323232;
        cursor: pointer;
        transition: all 0.1s ease;
    }
    
    .cancelButton:hover {
        background-color: #e0e0e0;
    }
    
    .cancelButton:active {
        box-shadow: 0px 0px #323232;
        transform: translate(3px, 3px);
    }

    .loginCard_input.error {
        border: 2px solid #f44336;
        background-color: #ffebee;
    }

    .error_message {
        color: #f44336;
        font-size: 12px;
        text-align: center;
        margin-top: 2px;
        width: 250px;
    }

    .general_error {
        color: #f44336;
        font-size: 13px;
        text-align: center;
        padding: 8px;
        background-color: #ffebee;
        border-radius: 4px;
        border: 1px solid #f44336;
        width: 250px;
        box-sizing: border-box;
    }

    .loginCard_input:disabled {
        background-color: #f5f5f5;
        color: #999;
        cursor: not-allowed;
    }

    .loginButton:disabled,
    .cancelButton:disabled {
        background-color: #cccccc;
        color: #666;
        cursor: not-allowed;
        box-shadow: 2px 2px #999;
    }

    .loginButton:disabled:active,
    .cancelButton:disabled:active {
        transform: none;
        box-shadow: 2px 2px #999;
    }
</style>