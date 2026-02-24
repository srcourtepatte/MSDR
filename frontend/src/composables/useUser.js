import { ref, readonly } from 'vue'

const user = ref(null)

export function useUser() {
  return {
    user: readonly(user),
    setUser(u) {
      user.value = u
    },
    clearUser() {
      user.value = null
    },
  }
}
