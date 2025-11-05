<script>
    import { createEventDispatcher } from 'svelte';

    const dispatch = createEventDispatcher();

    export let isOpen = false;

    let username = '';
    let email = '';
    let password = '';
    let confirmPassword = '';

    function handleSignUp(){
        // Basic validation
        if (password !== confirmPassword) {
            alert('Passwords do not match!');
            return;
        }

        if (username.length < 3) {
            alert('Username must be at least 3 characters long!');
            return;
        }

        // TODO: Add signup logic here
        console.log('SignUp attempt: ', {username, email, password});
        alert('Sign up functionality is not implemented yet.');
        closeModal();
    }

    function closeModal(){
        isOpen = false;
        dispatch('close');
        // Clear form
        username = '';
        email = '';
        password = '';
        confirmPassword = '';
    }

    function handleBackdropClick(event){
        if(event.target === event.currentTarget){
            closeModal();
        }
    }
</script>

<svelte:window on:keydown={(e) => e.key === 'Escape' && isOpen && closeModal()} />

{#if isOpen}
<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div class="modal_backdrop" on:click={handleBackdropClick} role="dialog" aria-modal="true">
    <div class="flipcard">
        <div class="signupCard">
            <div class="title">
                <h2>Sign Up</h2>
            </div>
            <form on:submit|preventDefault={handleSignUp} class="signupForm">
                <input type="text" placeholder="Please Enter Your Username" bind:value={username} name="username" class="signupCard_input" required minlength="3">
                <input type="email" placeholder="Please Enter Your Email" bind:value={email} name="email" class="signupCard_input" required>
                <input type="password" placeholder="Please Enter Your Password" bind:value={password} name="password" class="signupCard_input" required minlength="6">
                <input type="password" placeholder="Confirm Your Password" bind:value={confirmPassword} name="confirmPassword" class="signupCard_input" required>
                <div class="buttonGroup">
                    <button type="button" class="cancelButton" on:click={closeModal}>Cancel</button>
                    <button type="submit" class="signupButton">Sign Up</button>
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
        animation: fadeIn 0.3s ease-in-out;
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
        width: 320px;
        height: 450px;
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

    .signupCard {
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
        height: 100%;
        box-sizing: border-box;
    }

    .title {
        display: flex;
        justify-content: center;
        align-items: center;
        margin-bottom: 10px;
    }

    .title h2 {
        margin: 0;
        font-size: 24px;
        color: #323232;
    }

    .signupForm {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 15px;
    }

    .signupCard_input {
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

    .signupCard_input::placeholder {
        color: #666;
        opacity: 0.8;
    }

    .signupCard_input:focus {
        border: 2px solid #2d8cf0;
    }

    .signupButton {
        width: 120px;
        height: 40px;
        border-radius: 5px;
        border: 2px solid #323232;
        background-color: #4CAF50;
        box-shadow: 4px 4px #323232;
        font-size: 17px;
        font-weight: 600;
        color: white;
        cursor: pointer;
        transition: all 0.1s ease;
    }

    .signupButton:hover {
        background-color: #45a049;
    }

    .signupButton:active {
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
</style>