import { createRouter, createWebHistory } from 'vue-router'
import { useUser } from '../composables/useUser'
import LoginView from '../views/LoginView.vue'
import RoomListView from '../views/RoomListView.vue'
import ChatRoomView from '../views/ChatRoomView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'login', component: LoginView, meta: { guest: true } },
    { path: '/rooms', name: 'rooms', component: RoomListView, meta: { requiresUser: true } },
    { path: '/rooms/:id', name: 'chat', component: ChatRoomView, meta: { requiresUser: true } },
  ],
})

router.beforeEach((to, _from, next) => {
  const { user } = useUser()
  if (to.meta.requiresUser && !user.value) {
    next({ name: 'login' })
  } else if (to.meta.guest && user.value) {
    next({ name: 'rooms' })
  } else {
    next()
  }
})

export default router
