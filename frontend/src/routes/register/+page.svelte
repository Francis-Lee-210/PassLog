<script>
  import { goto } from "$app/navigation";
  import { PUBLIC_API_BASE_URL } from "$env/static/public";

  let username = "";
  let password = "";
  let name = "";
  let dob = "";
  let description = "";
  let msg = "";

  async function handleRegister() {
    const res = await fetch(`${PUBLIC_API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, name, dob, description })
    });
    if (res.ok) {
      goto("/login");
    } else {
      msg = await res.text();
    }
  }
</script>

<!-- 注册页面 -->
<svelte:head><title>Register</title></svelte:head>

<h1>Register</h1>

<form on:submit|preventDefault={handleRegister}>
  <input bind:value={username} placeholder="Username" required />
  <input bind:value={password} type="password" placeholder="Password" required />
  <input bind:value={name} placeholder="Real name" required />
  <input bind:value={dob} type="date" required />
  <textarea bind:value={description} placeholder="About you" />
  <button type="submit">Register</button>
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
