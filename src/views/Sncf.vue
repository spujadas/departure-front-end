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
        <h2>Board client</h2>
      </div>
      <div class="right">
        <span class="kbd-hint"><kbd>⏎</kbd> to start</span>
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
        <div class="value muted" style="font-weight: 400">Every 30 s · live feed</div>
      </div>
    </div>
    <div class="actions">
      <span class="kbd-hint"><kbd>⏎</kbd> to start · <kbd>⌘K</kbd> switch operator</span>
      <span class="spacer"/>
      <button class="btn btn-primary" :disabled="!stopAreaId" @click="startBoardClient">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>
        Start board client
      </button>
    </div>
  </section>
</template>

<script>
import axios from 'axios'
import { debounce } from 'lodash'

export default {
  name: 'Sncf',
  inject: ['pushToast', 'setRunning'],

  data() {
    return {
      stationQuery: '',
      results: {},
      stopAreaId: '',
      stationName: '',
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

  methods: {
    callDebounceSearch: debounce(function () { this.search() }, 500),

    search() {
      if (this.stationQuery.length < 3) { this.results = {}; return }
      axios.get('/sncf/search/' + this.stationQuery).then(r => { this.results = r.data })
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
      axios.post('/sncf/start-client', { stop_area_id: this.stopAreaId }).then(r => {
        if (r.data.status === 'OK') {
          this.setRunning({ label: 'SNCF · ' + this.stationName, opId: 'sncf' })
          this.pushToast('Started · SNCF · ' + this.stationName, 'good')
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
