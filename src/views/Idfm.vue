<template>
  <!-- Search panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Find</span>
        <h2>Île-de-France Mobilités</h2>
      </div>
    </header>
    <div class="panel-body">
      <div class="searchbox">
        <span class="icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/>
          </svg>
        </span>
        <input
          v-model="stopQuery"
          placeholder="Rechercher un arrêt…"
          spellcheck="false"
          autocomplete="off"
          @input="callDebounceSearch"
        >
        <button v-if="stopQuery" class="clear" @click="stopQuery = ''; results = []" aria-label="Clear">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 6l12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>

      <div style="margin-top: 14px">
        <ul v-if="results.length" class="result-list">
          <li v-for="result in results" :key="result.monitoring_ref">
            <button class="result" :aria-current="monitoringRef === result.monitoring_ref || undefined" @click="setStop(result)">
              <span class="leader" style="background: #5A6FB1">{{ (result.name || '?').slice(0, 2).toUpperCase() }}</span>
              <span class="pri">
                <span class="name">{{ result.name }}</span>
                <span v-if="result.lines" class="meta">{{ result.lines }}</span>
              </span>
              <span class="id">{{ result.monitoring_ref }}</span>
              <span class="arrow">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <div v-else-if="stopQuery.length >= 3 && searchedQuery !== stopQuery" class="empty">Recherche…</div>
        <div v-else-if="stopQuery.length >= 3" class="empty">Aucun résultat. Essayez un autre nom d'arrêt.</div>
        <div v-else class="empty">Tapez pour rechercher un arrêt.</div>
      </div>
    </div>
  </section>

  <!-- Configure panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Configure</span>
        <h2>The board</h2>
      </div>
      <div class="right">
        <span class="kbd-hint"><kbd>⏎</kbd> {{ running ? 'to restart' : 'to start' }}</span>
      </div>
    </header>
    <div class="panel-body">
      <div class="field">
        <label>Stop</label>
        <div v-if="monitoringRef" class="value">
          {{ stopName }}
          <span class="id">{{ monitoringRef }}</span>
        </div>
        <div v-else class="value placeholder">Choose a stop on the left</div>
      </div>

      <div class="field">
        <label>Lines <span class="muted" style="font-size: 11px; font-weight: 400">(optional)</span></label>
        <input
          class="inline-input"
          v-model="lines"
          placeholder="A, L, 304"
          spellcheck="false"
        >
      </div>

      <div class="field">
        <label>Modes <span class="muted" style="font-size: 11px; font-weight: 400">(optional)</span></label>
        <div class="flex" style="flex-wrap: wrap; gap: 6px">
          <button
            v-for="mode in availableModes"
            :key="mode"
            class="chip"
            :aria-pressed="selectedModes.includes(mode)"
            @click="toggleMode(mode)"
          >{{ mode }}</button>
        </div>
      </div>

      <div class="field">
        <label>Direction <span class="muted" style="font-size: 11px; font-weight: 400">(optional)</span></label>
        <input
          class="inline-input"
          v-model="direction"
          placeholder="e.g. saint-germain"
          spellcheck="false"
        >
      </div>
      <div class="field">
        <label>Max departures</label>
        <div class="inline-row">
          <input class="inline-input" type="number" v-model="maxDepartures" placeholder="e.g. 5" min="1" :disabled="noLimit">
          <label class="no-limit-label"><input type="checkbox" v-model="noLimit"> no limit</label>
        </div>
      </div>
      <div class="field">
        <label>Within <span class="muted" style="font-size: 11px; font-weight: 400">(minutes, optional)</span></label>
        <input class="inline-input" type="number" v-model="withinMinutes" placeholder="e.g. 30" min="1">
      </div>
    </div>
    <div class="actions">
      <span v-if="!running" class="kbd-hint"><kbd>⏎</kbd> to start<template v-if="$cmdKey"> · <kbd>{{ $cmdKey }}</kbd> switch operator</template></span>
      <span v-else class="running-notice">
        <span class="dot"/>
        <span class="label">{{ running.label || 'Board running' }}</span>
        <span v-if="dirty" class="hint">· restart to apply changes</span>
      </span>
      <span class="spacer"/>
      <button class="btn btn-primary" :disabled="!monitoringRef || (running && !dirty)" @click="startBoardClient">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>
        {{ running ? 'Restart the board' : 'Start the board' }}
      </button>
    </div>
  </section>
</template>

<script>
import axios from 'axios'
import { debounce } from 'lodash'

export default {
  name: 'Idfm',
  inject: ['pushToast', 'setRunning', 'running'],

  data() {
    return {
      stopQuery: '',
      searchedQuery: '', // query that results are for
      results: [],
      monitoringRef: '',
      stopName: '',
      lines: '',
      availableModes: ['bus', 'metro', 'tram', 'rer', 'rail'],
      selectedModes: [],
      direction: '',
      maxDepartures: 5,
      noLimit: false,
      withinMinutes: null,
      dirty: false,
    }
  },

  mounted() {
    window.addEventListener('keydown', this.onEnter)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onEnter)
  },

  watch: {
    lines() { this.dirty = true },
    selectedModes: { handler() { this.dirty = true }, deep: true },
    direction() { this.dirty = true },
    maxDepartures() { this.dirty = true },
    noLimit() { this.dirty = true },
    withinMinutes() { this.dirty = true },
  },

  methods: {
    callDebounceSearch: debounce(function () { this.search() }, 500),

    search() {
      const query = this.stopQuery
      if (query.length < 3) { this.results = []; return }
      axios.get('/idfm/stops/' + query).then(r => {
        if (query !== this.stopQuery) return // superseded
        this.results = r.data
        this.searchedQuery = query
      }).catch(() => {
        if (query !== this.stopQuery) return
        this.results = []
        this.searchedQuery = query
        this.pushToast('Échec de la recherche', 'bad')
      })
    },

    setStop(result) {
      this.monitoringRef = result.monitoring_ref
      this.stopName = result.name
      this.startBoardClient()
    },

    toggleMode(mode) {
      const idx = this.selectedModes.indexOf(mode)
      if (idx === -1) this.selectedModes.push(mode)
      else this.selectedModes.splice(idx, 1)
    },

    parsedLines() {
      return this.lines.split(',').map(s => s.trim()).filter(s => s.length > 0)
    },

    startBoardClient() {
      if (!this.monitoringRef) {
        this.pushToast('Please select a stop', 'bad')
        return
      }
      const lineRefs = this.parsedLines()
      axios.post('/idfm/start-client', {
        monitoring_ref: this.monitoringRef,
        line_refs: lineRefs.length ? lineRefs : null,
        modes: this.selectedModes.length ? this.selectedModes : null,
        direction: this.direction.trim() || null,
        max_departures: this.noLimit ? null : (this.maxDepartures ? parseInt(this.maxDepartures) : null),
        within_minutes: this.withinMinutes ? parseInt(this.withinMinutes) : null,
        label: 'IDFM · ' + this.stopName,
      }).then(r => {
        if (r.data.status === 'OK') {
          this.setRunning({ label: 'IDFM · ' + this.stopName, opId: 'idfm' })
          this.pushToast('Started · IDFM · ' + this.stopName, 'good')
          this.dirty = false
        } else if (r.data.status === 'error') {
          this.pushToast(this.monitoringRef + ': ' + r.data.message, 'bad')
        }
      })
    },

    onEnter(e) {
      if (e.key === 'Enter' && this.monitoringRef && e.target?.tagName?.toLowerCase() !== 'input') {
        this.startBoardClient()
      }
    },
  },
}
</script>

<style scoped>
.inline-input {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--bg-2);
  color: var(--ink);
  font: inherit;
  font-size: 14px;
  padding: 7px 10px;
  outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.inline-input:focus {
  border-color: oklch(from var(--accent) l c h / .55);
  box-shadow: 0 0 0 3px oklch(from var(--accent) l c h / .12);
  background: var(--surface);
}
.inline-input::placeholder { color: var(--ink-3); }
.inline-input:disabled { opacity: .4; }
.inline-row { display: flex; align-items: center; gap: 10px; }
.inline-row .inline-input { flex: 1; min-width: 0; width: auto; }
.no-limit-label { font-size: 13px; color: var(--ink-3); white-space: nowrap; display: flex; align-items: center; gap: 5px; cursor: pointer; user-select: none; }
</style>
