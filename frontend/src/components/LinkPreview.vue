<template>
  <div class="link-preview">
    <a :href="url" target="_blank" rel="noopener noreferrer" class="link-preview__link">
      {{ displayUrl }}
    </a>

    <div v-if="kind.type === 'image'" class="link-preview__embed link-preview__embed--image">
      <img :src="kind.imageUrl" :alt="displayUrl" class="link-preview__image" loading="lazy" />
    </div>

    <div v-else class="link-preview__embed">
      <iframe
        v-if="kind.type === 'youtube' || kind.type === 'tiktok'"
        :src="kind.embedUrl"
        :title="displayUrl"
        class="link-preview__iframe link-preview__iframe--video"
        loading="lazy"
        allowfullscreen
      />
      <iframe
        v-else
        :src="url"
        :title="displayUrl"
        class="link-preview__iframe"
        sandbox="allow-scripts allow-same-origin allow-forms"
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  url: { type: String, required: true },
})

const displayUrl = computed(() => {
  const u = props.url
  if (!u) return ''
  try {
    const parsed = new URL(u)
    const host = parsed.hostname.replace(/^www\./, '')
    const path = parsed.pathname === '/' ? '' : parsed.pathname
    return host + path || u
  } catch (_) {
    return u.length > 50 ? u.slice(0, 47) + '…' : u
  }
})

function detectKind(u) {
  if (!u) return { type: 'generic' }
  let parsed
  try {
    parsed = new URL(u)
  } catch {
    return { type: 'generic' }
  }

  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname || ''

  // YouTube
  if (host.includes('youtube.com') || host.includes('youtu.be')) {
    let id = null
    if (host.includes('youtu.be')) {
      id = path.replace(/^\//, '').split(/[?&#]/)[0]
    } else {
      id = parsed.searchParams.get('v')
    }
    if (id) {
      return {
        type: 'youtube',
        embedUrl: `https://www.youtube.com/embed/${id}`,
      }
    }
  }

  // TikTok
  if (host.includes('tiktok.com')) {
    const m = path.match(/video\/(\d+)/)
    if (m && m[1]) {
      return {
        type: 'tiktok',
        embedUrl: `https://www.tiktok.com/embed/v2/${m[1]}`,
      }
    }
  }

  // Direct image URLs (common image hosts or extensions)
  const imageExt = /\.(png|jpe?g|gif|webp|avif|svg)$/i
  if (imageExt.test(path) || /imgur\.com$/.test(host) || /giphy\.com$/.test(host)) {
    return {
      type: 'image',
      imageUrl: u,
    }
  }

  return { type: 'generic' }
}

const kind = computed(() => detectKind(props.url))
</script>

<style scoped>
.link-preview {
  margin-top: 0.35rem;
}
.link-preview__link {
  display: block;
  color: #7aa2f7;
  font-size: 0.85rem;
  word-break: break-all;
  margin-bottom: 0.25rem;
}
.link-preview__link:hover {
  text-decoration: underline;
}
.link-preview__embed {
  width: 100%;
  max-width: 560px;
  border: 1px solid #363b54;
  border-radius: 8px;
  overflow: hidden;
  background: #16161e;
}
.link-preview__embed--image {
  padding: 0;
}
.link-preview__image {
  display: block;
  max-width: 100%;
  height: auto;
}
.link-preview__iframe {
  display: block;
  width: 100%;
  height: 360px;
  border: none;
}
.link-preview__iframe--video {
  aspect-ratio: 16 / 9;
  height: auto;
}
</style>
