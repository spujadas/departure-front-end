<template>
  <Teleport to="body">
    <div v-if="open" class="cmd-scrim" @click="$emit('close')">
      <div class="panel cmd-panel" @click.stop>
        <div class="searchbox cmd-search">
          <span class="icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/>
            </svg>
          </span>
          <input
            ref="inputEl"
            v-model="query"
            placeholder="Switch operator…"
            spellcheck="false"
            autocomplete="off"
          >
          <button v-if="query" class="clear" @click="query = ''" aria-label="Clear">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 6l12 12M18 6 6 18"/>
            </svg>
          </button>
        </div>
        <ul class="result-list cmd-results">
          <li v-for="op in filteredOps" :key="op.id">
            <button class="result" @click="pick(op)">
              <span class="leader" :style="{ background: op.swatch }">{{ op.glyph }}</span>
              <span class="pri">
                <span class="name">{{ op.name }}</span>
                <span class="meta">{{ op.description }}</span>
              </span>
              <span class="arrow">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </button>
          </li>
          <li v-if="filteredOps.length === 0">
            <div class="empty" style="border:0; border-radius:0">No match</div>
          </li>
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'

const props = defineProps({
  open: Boolean,
  operators: { type: Array, default: () => [] },
})
const emit = defineEmits(['close', 'pick'])

const query = ref('')
const inputEl = ref(null)

const filteredOps = computed(() => {
  const q = query.value.toLowerCase()
  if (!q) return props.operators
  return props.operators.filter(op =>
    op.name.toLowerCase().includes(q) || op.description.toLowerCase().includes(q)
  )
})

watch(() => props.open, async (val) => {
  if (val) {
    query.value = ''
    await nextTick()
    inputEl.value?.focus()
  }
})

function pick(op) {
  emit('pick', op.route)
  emit('close')
}
</script>

<style scoped>
.cmd-scrim {
  position: fixed; inset: 0;
  background: oklch(0.18 0.012 60 / .35);
  backdrop-filter: blur(4px);
  z-index: 80;
  display: grid;
  place-items: start center;
  padding-top: 12vh;
}
.cmd-panel {
  width: 480px;
  max-width: calc(100vw - 32px);
  padding: 0;
  box-shadow: var(--shadow-pop);
}
.cmd-search {
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}
.cmd-results {
  border: 0;
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  max-height: 60vh;
  overflow-y: auto;
}
</style>
