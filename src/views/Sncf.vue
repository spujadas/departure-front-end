<template>
  <!-- Search panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Find</span>
        <h2>SNCF</h2>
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
          v-model="stationQuery"
          placeholder="Rechercher une gare…"
          spellcheck="false"
          autocomplete="off"
          @input="callDebounceSearch"
        >
        <button v-if="stationQuery" class="clear" @click="stationQuery = ''; results = {}" aria-label="Clear">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 6l12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>

      <div style="margin-top: 14px">
        <ul v-if="sortedResults.length" class="result-list">
          <li v-for="[id, station] in sortedResults" :key="id">
            <button class="result" :aria-current="stopAreaId === id || undefined" @click="setStation(id, station.nom)">
              <span class="leader" style="background: #7A6E54">{{ (station.nom || '?').slice(0, 2).toUpperCase() }}</span>
              <span class="pri">
                <span class="name">{{ station.nom }}</span>
              </span>
              <span class="id">{{ id }}</span>
              <span class="arrow">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <div v-else-if="stationQuery.length >= 3 && searchedQuery !== stationQuery" class="empty">Recherche…</div>
        <div v-else-if="stationQuery.length >= 3" class="empty">Aucun résultat. Essayez un autre nom de gare.</div>
        <div v-else class="empty">Tapez pour rechercher une gare.</div>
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
        <label>Stop area</label>
        <div v-if="stopAreaId" class="value">
          {{ stationName }}
          <span class="id">{{ stopAreaId }}</span>
        </div>
        <div v-else class="value placeholder">Choose a station on the left</div>
      </div>
      <div class="field">
        <label>Refresh</label>
        <div class="value muted" style="font-weight: 400">Every 15 s · live feed</div>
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
      <button class="btn btn-primary" :disabled="!stopAreaId || (running && !dirty)" @click="startBoardClient">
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
  name: 'Sncf',
  inject: ['pushToast', 'setRunning', 'running'],

  data() {
    return {
      stationQuery: '',
      searchedQuery: '', // query that results are for
      results: {},
      stopAreaId: '',
      stationName: '',
      maxDepartures: 5,
      noLimit: false,
      withinMinutes: null,
      dirty: false,
    }
  },

  computed: {
    sortedResults() {
      return Object.entries(this.results).sort((a, b) => a[1].nom.localeCompare(b[1].nom))
    },
  },

  mounted() {
    window.addEventListener('keydown', this.onEnter)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onEnter)
  },

  watch: {
    maxDepartures() { this.dirty = true },
    noLimit() { this.dirty = true },
    withinMinutes() { this.dirty = true },
  },

  methods: {
    callDebounceSearch: debounce(function () { this.search() }, 500),

    search() {
      const query = this.stationQuery
      if (query.length < 3) { this.results = {}; return }
      axios.get('/sncf/search/' + query).then(r => {
        if (query !== this.stationQuery) return // superseded
        this.results = r.data
        this.searchedQuery = query
      }).catch(() => {
        if (query !== this.stationQuery) return
        this.results = {}
        this.searchedQuery = query
        this.pushToast('Échec de la recherche', 'bad')
      })
    },

    setStation(id, nom) {
      this.stopAreaId = id
      this.stationName = nom || id
      this.startBoardClient()
    },

    startBoardClient() {
      if (this.stopAreaId.length !== 8) {
        this.pushToast('Please enter an 8-figure stop area id', 'bad')
        return
      }
      axios.post('/sncf/start-client', {
        stop_area_id: this.stopAreaId,
        max_departures: this.noLimit ? null : (this.maxDepartures ? parseInt(this.maxDepartures) : null),
        within_minutes: this.withinMinutes ? parseInt(this.withinMinutes) : null,
        label: 'SNCF · ' + this.stationName,
      }).then(r => {
        if (r.data.status === 'OK') {
          this.setRunning({ label: 'SNCF · ' + this.stationName, opId: 'sncf' })
          this.pushToast('Started · SNCF · ' + this.stationName, 'good')
          this.dirty = false
        } else if (r.data.status === 'error') {
          this.pushToast(this.stopAreaId + ': ' + r.data.message, 'bad')
        }
      })
    },

    onEnter(e) {
      if (e.key === 'Enter' && this.stopAreaId && e.target?.tagName?.toLowerCase() !== 'input') {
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
