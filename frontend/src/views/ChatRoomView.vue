<template>
  <div class="chat">
    <div class="room-header">
      <router-link to="/rooms" class="back">← Rooms</router-link>
      <h1 v-if="room">{{ room.name }}</h1>
      <h1 v-else>…</h1>
    </div>
    <div v-if="error" class="error">{{ error }}</div>
    <div ref="messagesEl" class="messages">
      <div
        v-for="m in messages"
        :key="m._id"
        class="message"
        :class="{ own: m.senderId === currentUser?._id }"
      >
        <span class="sender">{{ m.senderName || m.senderId }}</span>
        <span class="content">
          <template v-for="(seg, i) in parseContentSegments(m.content)" :key="segmentKey(m, i, seg)">
            <template v-if="seg.type === 'text'">{{ seg.value }}</template>
            <LinkPreview v-else :url="seg.value" />
          </template>
        </span>
        <span class="time">{{ formatTime(m.createdAt) }}</span>
      </div>
      <p v-if="!messages.length && !loading" class="empty">No messages yet. Say hello!</p>
    </div>
    <form class="form" @submit.prevent="send">
      <input
        v-model="input"
        type="text"
        placeholder="Type a message…"
        class="input"
        :disabled="!currentUser || loading"
      />
      <button type="submit" class="btn" :disabled="!input.trim() || loading">Send</button>
    </form>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '../api'
import { useUser } from '../composables/useUser'
import { io } from 'socket.io-client'
import LinkPreview from '../components/LinkPreview.vue'

const route = useRoute()
const { user: currentUser } = useUser()
const roomId = computed(() => route.params.id)

const room = ref(null)
const messages = ref([])
const loading = ref(false)
const error = ref('')
const input = ref('')
const messagesEl = ref(null)
let socket = null

onMounted(() => {
  loadRoom()
  loadMessages()
  setupSocket()
})

onUnmounted(() => {
  if (socket) {
    if (roomId.value) {
      socket.emit('leaveRoom', { roomId: roomId.value })
    }
    socket.disconnect()
    socket = null
  }
})

watch(roomId, () => {
  loadRoom()
  loadMessages()
  if (socket && roomId.value) {
    socket.emit('joinRoom', { roomId: roomId.value })
  }
})

watch(messages, () => nextTick(scrollToBottom), { deep: true })

async function loadRoom() {
  if (!roomId.value) return
  error.value = ''
  try {
    room.value = await api.getRoom(roomId.value)
  } catch (e) {
    error.value = e.body?.error || e.message || 'Failed to load room'
  }
}

async function loadMessages() {
  if (!roomId.value) return
  try {
    const list = await api.getMessages(roomId.value)
    messages.value = list
  } catch (_) {
    // ignore errors; socket updates will still work
  }
}

function setupSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }

  socket = io('http://localhost:4000')

  socket.on('connect_error', (err) => {
    console.error('Socket connect error', err)
  })

  socket.on('message:new', (message) => {
    if (!message || message.roomId !== roomId.value) return
    messages.value = [...messages.value, message]
  })

  if (roomId.value) {
    socket.emit('joinRoom', { roomId: roomId.value })
  }
}

async function send() {
  const text = input.value.trim()
  if (!text || !currentUser.value || !roomId.value || !socket) return

  error.value = ''
  try {
    socket.emit('sendMessage', {
      roomId: roomId.value,
      senderId: currentUser.value._id,
      senderName: currentUser.value.displayName,
      content: text,
    })
    input.value = ''
  } catch (e) {
    error.value = e.body?.error || e.message || 'Failed to send'
  }
}

function parseContentSegments(content) {
  if (!content || typeof content !== 'string') return [{ type: 'text', value: '' }]
  const urlRegex = /https?:\/\/[^\s]+/g
  const segments = []
  let lastIndex = 0
  let match
  while ((match = urlRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) })
    }
    let url = match[0].replace(/[.,;:!?)]+$/, '')
    segments.push({ type: 'url', value: url })
    lastIndex = urlRegex.lastIndex
  }
  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) })
  }
  return segments.length ? segments : [{ type: 'text', value: content }]
}

function segmentKey(m, i, seg) {
  return seg.type === 'url' ? `${m._id}-${i}-${seg.value}` : `${m._id}-${i}`
}

function formatTime(createdAt) {
  if (!createdAt) return ''
  const d = new Date(createdAt)
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

function scrollToBottom() {
  if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
}
</script>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  max-width: 640px;
  margin: 0 auto;
  height: calc(100vh - 120px);
  min-height: 320px;
}
.room-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
}
.back {
  color: #7aa2f7;
  text-decoration: none;
  font-size: 0.9rem;
}
.back:hover {
  text-decoration: underline;
}
h1 {
  font-size: 1.25rem;
  color: #c0caf5;
  margin: 0;
}
.error {
  color: #f7768e;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
}
.messages {
  flex: 1;
  overflow-y: auto;
  padding: 0.75rem;
  background: #16161e;
  border: 1px solid #363b54;
  border-radius: 8px;
  margin-bottom: 0.75rem;
}
.message {
  margin-bottom: 0.75rem;
  padding: 0.4rem 0;
  border-bottom: 1px solid #24283b;
}
.message:last-child {
  border-bottom: none;
}
.message.own {
  color: #9ece6a;
}
.sender {
  font-size: 0.8rem;
  color: #a9b1d6;
  margin-right: 0.5rem;
}
.content {
  word-break: break-word;
}
.time {
  font-size: 0.75rem;
  color: #565f89;
  margin-left: 0.5rem;
}
.empty {
  color: #565f89;
  font-size: 0.9rem;
  margin: 0;
}
.form {
  display: flex;
  gap: 0.5rem;
}
.input {
  flex: 1;
  padding: 0.6rem 0.75rem;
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
  padding: 0.6rem 1rem;
  font-size: 0.95rem;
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
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
