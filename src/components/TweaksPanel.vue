<template>
  <Teleport to="body">
    <div class="twk-panel">
      <div class="twk-header">
        <span>Tweaks</span>
        <button class="twk-close" @click="$emit('close')" aria-label="Close tweaks">✕</button>
      </div>
      <div class="twk-body">
        <div class="twk-section">Appearance</div>

        <div class="twk-row">
          <label class="twk-label">Theme</label>
          <div class="twk-seg">
            <button
              v-for="opt in ['light', 'dark', 'auto']"
              :key="opt"
              :aria-pressed="modelValue.theme === opt"
              @click="update('theme', opt)"
            >{{ opt }}</button>
          </div>
        </div>

        <div class="twk-row">
          <label class="twk-label">Accent</label>
          <div class="twk-chips">
            <button
              v-for="color in ACCENT_OPTIONS"
              :key="color"
              class="twk-chip"
              :aria-pressed="modelValue.accent === color"
              :style="{ background: color }"
              @click="update('accent', color)"
              :title="color"
            >
              <svg v-if="modelValue.accent === color" viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 7.2 5.8 10 11 4.2" fill="none" stroke-width="2.2"
                      stroke-linecap="round" stroke-linejoin="round"
                      :stroke="isLight(color) ? 'rgba(0,0,0,.78)' : '#fff'"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="twk-row">
          <label class="twk-label">Density</label>
          <div class="twk-seg">
            <button
              v-for="opt in ['comfortable', 'compact']"
              :key="opt"
              :aria-pressed="modelValue.density === opt"
              @click="update('density', opt)"
            >{{ opt }}</button>
          </div>
        </div>

        <div class="twk-row">
          <label class="twk-label">Font</label>
          <select class="twk-select" :value="modelValue.font" @change="update('font', $event.target.value)">
            <option value="geist">Geist</option>
            <option value="humanist">IBM Plex Sans</option>
            <option value="serif">Fraunces</option>
            <option value="mono">Monospace</option>
          </select>
        </div>

        <div class="twk-section">Behaviour</div>

        <div class="twk-row twk-row-inline">
          <label class="twk-label">Show raw IDs</label>
          <button
            role="switch"
            :aria-checked="modelValue.showIds"
            class="twk-toggle"
            @click="update('showIds', !modelValue.showIds)"
          ><i /></button>
        </div>

        <div class="twk-row">
          <label class="twk-label">Operator picker</label>
          <select class="twk-select" :value="modelValue.picker" @change="update('picker', $event.target.value)">
            <option value="sidebar">Sidebar</option>
            <option value="tabs">Tabs</option>
            <option value="palette">Command palette</option>
          </select>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
const ACCENT_OPTIONS = ['#d68a3c', '#c8385e', '#3f8b88', '#5a6fb1', '#7a6e54']

const props = defineProps({
  modelValue: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue', 'close'])

function update(key, val) {
  emit('update:modelValue', { ...props.modelValue, [key]: val })
}

function isLight(hex) {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, c => c + c) : h, 16)
  if (isNaN(n)) return true
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return r * 299 + g * 587 + b * 114 > 148000
}
</script>

<style scoped>
.twk-panel {
  position: fixed; right: 16px; bottom: 16px; z-index: 50;
  width: 272px;
  background: oklch(from var(--surface) l c h / .88);
  backdrop-filter: blur(24px) saturate(160%);
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: var(--shadow-pop);
  font-size: 12px;
  color: var(--ink);
  overflow: hidden;
}
.twk-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  font-size: 12px; font-weight: 600;
}
.twk-close {
  appearance: none; border: 0; background: transparent;
  color: var(--ink-3); width: 22px; height: 22px;
  border-radius: 6px; font-size: 13px; cursor: pointer;
  display: grid; place-items: center;
}
.twk-close:hover { background: var(--surface-2); color: var(--ink); }

.twk-body {
  padding: 10px 14px 14px;
  display: flex; flex-direction: column; gap: 10px;
  max-height: calc(100vh - 120px);
  overflow-y: auto;
}

.twk-section {
  font-size: 10px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase;
  color: var(--ink-3); padding-top: 4px;
}
.twk-section:first-child { padding-top: 0; }

.twk-row { display: flex; flex-direction: column; gap: 6px; }
.twk-row-inline { flex-direction: row; align-items: center; justify-content: space-between; }
.twk-label { color: var(--ink-2); font-weight: 500; }

.twk-seg {
  display: flex; background: var(--bg-2); border-radius: 8px; padding: 2px; gap: 0;
}
.twk-seg button {
  appearance: none; border: 0; flex: 1;
  background: transparent; color: var(--ink-2);
  font: inherit; font-size: 11.5px; font-weight: 500;
  padding: 4px 6px; border-radius: 6px; cursor: pointer;
  transition: background .12s, color .12s;
}
.twk-seg button[aria-pressed="true"] {
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 1px 2px oklch(0 0 0 / .1);
}

.twk-chips { display: flex; gap: 6px; }
.twk-chip {
  appearance: none; border: 0;
  width: 28px; height: 28px; border-radius: 6px;
  cursor: pointer; position: relative;
  box-shadow: 0 0 0 0.5px oklch(0 0 0 / .12), 0 1px 2px oklch(0 0 0 / .06);
  transition: transform .12s, box-shadow .12s;
  display: grid; place-items: center;
}
.twk-chip:hover { transform: translateY(-1px); box-shadow: 0 0 0 0.5px oklch(0 0 0 / .18), 0 4px 10px oklch(0 0 0 / .12); }
.twk-chip[aria-pressed="true"] { box-shadow: 0 0 0 1.5px oklch(0 0 0 / .85), 0 2px 6px oklch(0 0 0 / .15); }
.twk-chip svg { width: 13px; height: 13px; }

.twk-select {
  appearance: none; width: 100%; height: 26px; padding: 0 24px 0 8px;
  border: 1px solid var(--line); border-radius: 7px;
  background: var(--surface) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='rgba(0,0,0,.45)' d='M0 0h10L5 6z'/></svg>") no-repeat right 8px center;
  color: var(--ink); font: inherit; font-size: 11.5px; cursor: pointer;
  outline: none;
}
.twk-select:focus { border-color: oklch(from var(--accent) l c h / .55); }

.twk-toggle {
  appearance: none; border: 1px solid var(--line);
  position: relative; width: 32px; height: 18px; border-radius: 999px;
  background: var(--surface-2); cursor: pointer;
  transition: background .15s, border-color .15s; flex-shrink: 0;
  padding: 0;
}
.twk-toggle[aria-checked="true"] { background: var(--accent); border-color: var(--accent); }
.twk-toggle i {
  position: absolute; top: 1px; left: 1px;
  width: 14px; height: 14px; border-radius: 50%;
  background: var(--surface); border: 1px solid var(--line);
  transition: transform .15s, background .15s;
  display: block;
}
.twk-toggle[aria-checked="true"] i {
  transform: translateX(14px);
  background: white; border-color: oklch(from var(--accent) calc(l - .15) c h);
}
</style>
