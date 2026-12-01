<template>
  <div class="app">
    <!-- App bar -->
    <header class="appbar">
      <a class="brand" href="#" @click.prevent>
        <!-- Logo: option E — stacked rows -->
        <span class="logo">
          <svg viewBox="0 0 32 32" width="28" height="28">
            <rect x="1" y="1" width="30" height="30" rx="9" fill="oklch(0.22 0.012 60)"/>
            <rect x="5" y="7" width="22" height="4" rx="1.5" fill="var(--accent)"/>
            <rect x="5" y="14" width="22" height="4" rx="1.5" fill="oklch(0.55 0.03 65)"/>
            <rect x="5" y="21" width="22" height="4" rx="1.5" fill="oklch(0.55 0.03 65)"/>
            <rect x="5" y="7" width="3" height="4" rx="1" fill="oklch(0.99 0.02 80 / .92)"/>
          </svg>
        </span>
        <span class="wordmark">Departure<span class="wordmark-dot">.</span></span>
        <span class="wordmark-sub">control</span>
      </a>

      <button v-if="tweaks.picker === 'palette'" class="pal-trigger" @click="cmdOpen = true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/>
        </svg>
        Switch operator…
        <kbd v-if="$cmdKey">{{ $cmdKey }}</kbd>
      </button>

      <div :class="['running', { idle: !running }]">
        <span class="dot"/>
        <span v-if="running" class="running-label">Board running · {{ running.label }}</span>
        <span v-else class="running-label">Board idle</span>
        <button
          v-if="running"
          class="btn btn-secondary"
          style="margin-left: 6px; padding: 4px 10px; font-size: 12px; flex-shrink: 0;"
          @click="stopClient"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="6" width="12" height="12" rx="1.5"/>
          </svg>
          Stop
        </button>
      </div>

      <div class="appbar-actions">
        <button class="btn-ghost" @click="tweaksOpen = !tweaksOpen">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/>
            <circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>
          </svg>
          Tweaks
        </button>
      </div>
    </header>

    <!-- Operator picker — sidebar or tab-bar -->
    <aside v-if="tweaks.picker !== 'tabs'" class="sidebar">
      <h6>Operators</h6>
      <button
        v-for="op in operators"
        :key="op.id"
        class="op-card"
        :aria-current="isCurrentRoute(op.route)"
        @click="$router.push(op.route)"
      >
        <span class="swatch" :style="{ background: op.swatch }">{{ op.glyph }}</span>
        <span class="flex-col" style="gap: 0; min-width: 0">
          <span class="name">{{ op.name }}</span>
          <span class="meta">{{ op.region }}</span>
        </span>
      </button>
      <div class="divider"/>
      <h6>System</h6>
      <button
        class="op-card"
        :aria-current="isCurrentRoute('/admin')"
        @click="$router.push('/admin')"
        style="color: var(--ink-3)"
      >
        <span class="swatch" style="background: var(--ink-2)">⚙</span>
        <span class="flex-col" style="gap: 0">
          <span class="name">Administration</span>
          <span class="meta">Server controls</span>
        </span>
      </button>
    </aside>

    <nav v-if="tweaks.picker === 'tabs'" class="opbar">
      <button
        v-for="op in operators"
        :key="op.id"
        class="op-card"
        :aria-current="isCurrentRoute(op.route)"
        @click="$router.push(op.route)"
      >
        <span class="swatch" :style="{ background: op.swatch }">{{ op.glyph }}</span>
        <span class="flex-col" style="gap: 0; min-width: 0">
          <span class="name">{{ op.name }}</span>
          <span class="meta">{{ op.region }}</span>
        </span>
      </button>
      <button
        class="op-card"
        :aria-current="isCurrentRoute('/admin')"
        @click="$router.push('/admin')"
        style="color: var(--ink-3)"
      >
        <span class="swatch" style="background: var(--ink-2)">⚙</span>
        <span class="name">Admin</span>
      </button>
    </nav>

    <!-- Main content area — router view renders two panels as a fragment -->
    <main class="main">
      <RouterView/>
    </main>

    <!-- Toast stack -->
    <div class="toast-stack">
      <div v-for="t in toasts" :key="t.id" :class="['toast', t.kind || '']">
        <span class="ic">{{ t.kind === 'good' ? '✓' : t.kind === 'bad' ? '!' : '•' }}</span>
        <span>{{ t.msg }}</span>
      </div>
    </div>

    <!-- Command palette -->
    <CommandPalette
      :open="cmdOpen"
      :operators="allPaletteItems"
      @close="cmdOpen = false"
      @pick="route => { $router.push(route); cmdOpen = false }"
    />

    <!-- Tweaks panel -->
    <TweaksPanel
      v-if="tweaksOpen"
      v-model="tweaks"
      @close="tweaksOpen = false"
    />
  </div>
</template>

<script>
import { computed } from 'vue'
import axios from 'axios'
import CommandPalette from './components/CommandPalette.vue'
import TweaksPanel from './components/TweaksPanel.vue'

const TWEAK_DEFAULTS = {
  theme: 'auto',
  accent: '#d68a3c',
  density: 'comfortable',
  font: 'geist',
  showIds: false,
  picker: 'sidebar',
}

const FONT_MAP = {
  geist:    '"Geist", "DM Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono:     '"JetBrains Mono", "Geist Mono", ui-monospace, "SFMono-Regular", Menlo, monospace',
  humanist: '"IBM Plex Sans", ui-sans-serif, system-ui',
  serif:    '"Fraunces", ui-serif, Georgia',
}

export default {
  components: { CommandPalette, TweaksPanel },

  provide() {
    return {
      pushToast: this.pushToast,
      setRunning: this.setRunning,
      running: computed(() => this.running),
    }
  },

  data() {
    return {
      // ids are those of the web API's GET /providers
      allOperators: [
        { id: 'tfl-tube', name: 'TfL Tube',                region: 'London',       route: '/tfl-tube',      swatch: '#C8385E', glyph: 'T', description: 'Line · Station · Direction' },
        { id: 'national-rail', name: 'National Rail',            region: 'Great Britain', route: '/national-rail', swatch: '#3D6B8A', glyph: 'N', description: 'CRS code or station name' },
        { id: 'ns',   name: 'NS',                       region: 'Netherlands',  route: '/ns',            swatch: '#D9A33A', glyph: 'S', description: 'Nederlandse Spoorwegen' },
        { id: 'idfm', name: 'Île-de-France Mobilités',  region: 'Paris region', route: '/idfm',          swatch: '#5A6FB1', glyph: 'P', description: 'Métro · RER · Transilien' },
        { id: 'sncf', name: 'SNCF',                     region: 'France',       route: '/sncf',          swatch: '#7A6E54', glyph: 'F', description: 'Long-distance & TER' },
        { id: 'flights', name: 'Flights',                  region: 'Near a place', route: '/flights',       swatch: '#4F7F86', glyph: '✈', description: 'Aircraft near a location' },
      ],
      disabledProviders: [],
      running: null,
      toasts: [],
      tweaks: { ...TWEAK_DEFAULTS },
      tweaksOpen: false,
      cmdOpen: false,
    }
  },

  computed: {
    operators() {
      return this.allOperators.filter(op => !this.disabledProviders.includes(op.id))
    },
    allPaletteItems() {
      return [
        ...this.operators,
        { id: 'admin', name: 'Administration', region: 'System', route: '/admin', swatch: '#888', glyph: '⚙', description: 'Server controls' },
      ]
    },
  },

  watch: {
    disabledProviders(disabled) {
      const currentOp = this.allOperators.find(op => op.route === this.$route.path)
      if (currentOp && disabled.includes(currentOp.id)) {
        const first = this.operators[0]
        if (first) this.$router.replace(first.route)
      }
    },
    tweaks: {
      handler(tw) {
        this.applyTweaks(tw)
        localStorage.setItem('departure-tweaks', JSON.stringify(tw))
      },
      deep: true,
    },
  },

  created() {
    const saved = localStorage.getItem('departure-tweaks')
    if (saved) {
      try { this.tweaks = { ...TWEAK_DEFAULTS, ...JSON.parse(saved) } } catch {}
    }
    this.applyTweaks(this.tweaks)
  },

  mounted() {
    window.addEventListener('keydown', this.onKey)
    window.matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', () => this.applyTweaks(this.tweaks))
    axios.get('/providers').then(r => {
      this.disabledProviders = r.data.disabled || []
    }).catch(() => {})
    axios.get('/client-status').then(r => {
      if (r.data.client_status === 'running') {
        this.setRunning({ label: r.data.label })
      }
    }).catch(() => {})
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.onKey)
  },

  methods: {
    applyTweaks(tw) {
      const root = document.documentElement
      const theme = tw.theme === 'auto'
        ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : tw.theme
      root.setAttribute('data-theme', theme)
      root.setAttribute('data-density', tw.density)
      root.setAttribute('data-show-ids', String(!!tw.showIds))
      root.setAttribute('data-picker', tw.picker)
      root.style.setProperty('--accent', tw.accent)
      root.style.setProperty('--font-ui', FONT_MAP[tw.font] || FONT_MAP.geist)
    },

    pushToast(msg, kind) {
      const id = Math.random().toString(36).slice(2)
      this.toasts.push({ id, msg, kind })
      setTimeout(() => {
        this.toasts = this.toasts.filter(t => t.id !== id)
      }, 2800)
    },

    setRunning(cfg) {
      this.running = cfg
    },

    stopClient() {
      axios.post('/stop-client').then(() => {
        this.running = null
        this.pushToast('Board stopped', 'bad')
      })
    },

    isCurrentRoute(route) {
      return this.$route.path === route || undefined
    },

    onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        this.cmdOpen = true
      }
      if (e.key === 'Escape') {
        this.cmdOpen = false
        this.tweaksOpen = false
      }
    },
  },
}
</script>
