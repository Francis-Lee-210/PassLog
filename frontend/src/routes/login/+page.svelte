<script>
  import { goto } from "$app/navigation";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  let username = "";
  let password = "";
  let msg = "";

  async function handleLogin() {
    const res = await fetch(`${PUBLIC_API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });
    if (res.ok) {
      const { token } = await res.json();
      localStorage.setItem("jwt", token);
      goto("/");
    } else {
      msg = "Invalid credentials";
    }
  }
</script>

<!-- 登录页面 -->
<svelte:head><title>Login</title></svelte:head>

<h1>Login</h1>

<form on:submit|preventDefault={handleLogin}>
  <input bind:value={username} placeholder="Username" required />
  <input bind:value={password} type="password" placeholder="Password" required />
  <button type="submit">Login</button>
</form>

{#if msg}<p style="color:red">{msg}</p>{/if}

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-width: 300px;
  }
</style>
