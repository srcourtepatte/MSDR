<template>
  <div class="rooms">
    <h1>Chat rooms</h1>
    <form class="form" @submit.prevent="createRoom">
      <input
        v-model="newRoomName"
        type="text"
        placeholder="New room name"
        class="input"
        required
      />
      <button type="submit" class="btn" :disabled="loading">Create</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
    <ul v-if="rooms.length" class="list">
      <li v-for="room in rooms" :key="room._id" class="item">
        <router-link :to="`/rooms/${room._id}`" class="link">
          <span class="name">{{ room.name }}</span>
          <span v-if="room.description" class="desc">{{ room.description }}</span>
        </router-link>
      </li>
    </ul>
    <p v-else-if="!loadingRooms" class="empty">No rooms yet. Create one above.</p>
    <p v-else class="empty">Loading…</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'

const rooms = ref([])
const loadingRooms = ref(true)
const newRoomName = ref('')
const loading = ref(false)
const error = ref('')

onMounted(async () => {
  try {
    rooms.value = await api.getRooms()
  } catch (e) {
    error.value = e.body?.error || e.message || 'Failed to load rooms'
  } finally {
    loadingRooms.value = false
  }
})

async function createRoom() {
  error.value = ''
  loading.value = true
  try {
    const room = await api.createRoom({ name: newRoomName.value.trim() })
    rooms.value = [room, ...rooms.value]
    newRoomName.value = ''
  } catch (e) {
    error.value = e.body?.error || e.message || 'Failed to create room'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.rooms {
  max-width: 420px;
  margin: 0 auto;
}
h1 {
  font-size: 1.5rem;
  color: #c0caf5;
  margin: 0 0 1rem;
}
.form {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.input {
  flex: 1;
  padding: 0.5rem 0.75rem;
  font-size: 0.95rem;
  border: 1px solid #363b54;
  border-radius: 8px;
  background: #16161e;
  color: #c0caf5;
}
.input::placeholder {
  color: #565f89;
}
.btn {
  padding: 0.5rem 1rem;
  font-size: 0.95rem;
  color: #1a1b26;
  background: #9ece6a;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
}
.btn:hover:not(:disabled) {
  background: #b9f27c;
}
.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.error {
  color: #f7768e;
  font-size: 0.9rem;
  margin: 0 0 0.5rem;
}
.list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.item {
  margin-bottom: 0.25rem;
}
.link {
  display: block;
  padding: 0.75rem 1rem;
  background: #16161e;
  border: 1px solid #363b54;
  border-radius: 8px;
  color: #c0caf5;
  text-decoration: none;
}
.link:hover {
  border-color: #7aa2f7;
  background: #1f2335;
}
.name {
  font-weight: 600;
  display: block;
}
.desc {
  font-size: 0.85rem;
  color: #a9b1d6;
  display: block;
  margin-top: 0.2rem;
}
.empty {
  color: #565f89;
  font-size: 0.9rem;
  margin-top: 1rem;
}
</style>
