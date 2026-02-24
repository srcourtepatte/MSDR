<template>
  <div class="login">
    <h1>MSDR Chat</h1>
    <p class="sub">Choose to log in or create a new user</p>

    <div class="mode-toggle">
      <button
        type="button"
        class="toggle"
        :class="{ active: mode === 'login' }"
        @click="mode = 'login'"
      >
        Login existing
      </button>
      <button
        type="button"
        class="toggle"
        :class="{ active: mode === 'create' }"
        @click="mode = 'create'"
      >
        Create new
      </button>
    </div>

    <form class="form" @submit.prevent="submit">
      <!-- Create: displayName, email, password -->
      <input
        v-if="mode === 'create'"
        v-model="displayName"
        type="text"
        placeholder="Display name"
        class="input"
        required
        autofocus
      />
      <input
        v-model="email"
        type="email"
        placeholder="Email"
        class="input"
        required
        :autofocus="mode === 'login'"
      />
      <input
        v-model="password"
        type="password"
        placeholder="Password"
        class="input"
        required
      />
      <button type="submit" class="btn" :disabled="loading">
        {{ mode === 'login' ? 'Log in' : 'Create account' }}
      </button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '../api'
import { useUser } from '../composables/useUser'

const router = useRouter()
const { setUser } = useUser()

const displayName = ref('')
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const mode = ref('login') // 'login' | 'create'

async function submit() {
  error.value = ''
  loading.value = true
  try {
    const emailVal = email.value.trim()
    const passwordVal = password.value

    if (mode.value === 'login') {
      if (!emailVal || !passwordVal) {
        throw new Error('Email and password are required')
      }
      const user = await api.login({ email: emailVal, password: passwordVal })
      setUser(user)
      router.push('/rooms')
      return
    }

    const name = displayName.value.trim()
    if (!name) throw new Error('Display name is required')
    if (!emailVal) throw new Error('Email is required')
    if (!passwordVal) throw new Error('Password is required')

    const user = await api.createUser({
      displayName: name,
      email: emailVal,
      password: passwordVal,
    })
    setUser(user)
    router.push('/rooms')
  } catch (e) {
    error.value =
      e.body?.error ||
      e.message ||
      (mode.value === 'login' ? 'Login failed' : 'User creation failed')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login {
  max-width: 320px;
  margin: 3rem auto;
  text-align: center;
}
h1 {
  font-size: 1.75rem;
  color: #7aa2f7;
  margin: 0 0 0.25rem;
}
.sub {
  color: #a9b1d6;
  font-size: 0.95rem;
  margin: 0 0 1.5rem;
}
.mode-toggle {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  margin-bottom: 1rem;
}
.toggle {
  flex: 1;
  padding: 0.4rem 0.5rem;
  font-size: 0.85rem;
  border-radius: 999px;
  border: 1px solid #363b54;
  background: #16161e;
  color: #a9b1d6;
  cursor: pointer;
}
.toggle.active {
  background: #7aa2f7;
  color: #1a1b26;
  border-color: #7aa2f7;
}
.form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.input {
  padding: 0.6rem 0.75rem;
  font-size: 1rem;
  border: 1px solid #363b54;
  border-radius: 8px;
  background: #16161e;
  color: #c0caf5;
}
.input::placeholder {
  color: #565f89;
}
.input:focus {
  outline: none;
  border-color: #7aa2f7;
}
.btn {
  padding: 0.6rem 1rem;
  font-size: 1rem;
  color: #1a1b26;
  background: #7aa2f7;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
}
.btn:hover:not(:disabled) {
  background: #89b4fa;
}
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.error {
  margin-top: 1rem;
  color: #f7768e;
  font-size: 0.9rem;
}
</style>
