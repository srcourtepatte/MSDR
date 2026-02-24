<template>
  <div class="app">
    <header v-if="currentUser" class="header">
      <span class="user">Logged in as {{ currentUser.displayName }}</span>
      <router-link to="/rooms" class="link">Rooms</router-link>
      <button type="button" class="logout" @click="logout">Log out</button>
    </header>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUser } from './composables/useUser'

const router = useRouter()
const { user: currentUser, setUser, clearUser } = useUser()

function logout() {
  clearUser()
  router.push('/')
}
</script>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #1a1b26;
  color: #c0caf5;
}
.header {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  background: #16161e;
  border-bottom: 1px solid #363b54;
}
.user {
  margin-right: auto;
  font-size: 0.9rem;
  color: #a9b1d6;
}
.link {
  color: #7aa2f7;
  text-decoration: none;
  font-size: 0.9rem;
}
.link:hover {
  text-decoration: underline;
}
.logout {
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  color: #c0caf5;
  background: #363b54;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
.logout:hover {
  background: #414868;
}
.main {
  flex: 1;
  padding: 1rem;
}
</style>

<style>
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  font-family: 'Segoe UI', system-ui, sans-serif;
}
</style>
