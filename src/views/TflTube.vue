<template>
  <!-- Search panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Find</span>
        <h2>TfL Tube</h2>
      </div>
      <div class="right flex" style="gap: 6px">
        <button class="chip" :aria-pressed="mode === 'line'" @click="setMode('line')">Browse by line</button>
        <button class="chip" :aria-pressed="mode === 'search'" @click="setMode('search')">Search station</button>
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
          v-model="query"
          :placeholder="mode === 'line' ? 'Filter lines…' : 'Search a Tube station…'"
          spellcheck="false"
          autocomplete="off"
          @input="mode === 'search' && callDebounceStationSearch()"
        >
        <button v-if="query" class="clear" @click="query = ''" aria-label="Clear">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 6l12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>

      <!-- Line-browse mode -->
      <template v-if="mode === 'line'">
        <div style="margin-top: 14px">
          <ul class="result-list">
            <li v-for="(name, id) in filteredLines" :key="id">
              <button class="result" :aria-current="lineId === id || undefined" @click="selectLine(id, name)">
                <span class="leader" :class="id" :style="lineSwatches[id] ? { background: lineSwatches[id] } : {}">{{ name[0] }}</span>
                <span class="pri">
                  <span class="name">{{ name }} line</span>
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
        </div>

        <!-- Stations on selected line -->
        <template v-if="lineId">
          <div style="display: flex; align-items: center; gap: 10px; margin: 16px 4px 8px">
            <span class="muted" style="font-size: 12px; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap">
              Stations on {{ lines[lineId] }}
            </span>
            <span style="height: 1px; background: var(--line); flex: 1"/>
          </div>

          <div v-if="lineStationsLoading" class="flex" style="gap: 8px; padding: 12px 4px; color: var(--ink-3)">
            <svg class="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Loading stations…
          </div>

          <ul v-else class="result-list" style="margin-top: 0">
            <li v-for="(stationData, stationId) in lineStations" :key="stationId">
              <button class="result" :aria-current="selectedStationId === stationId || undefined" @click="selectStation(stationId, stationData.name)">
                <span class="leader" :style="lineSwatches[lineId] ? { background: lineSwatches[lineId] } : {}">·</span>
                <span class="pri">
                  <span class="name">{{ stationData.name }}</span>
                </span>
                <span class="id">{{ stationId }}</span>
                <span class="arrow">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M5 12h14M13 6l6 6-6 6"/>
                  </svg>
                </span>
              </button>
            </li>
          </ul>
        </template>
      </template>

      <!-- Station-search mode -->
      <template v-else>
        <div style="margin-top: 14px">
          <div v-if="stationsLoading" class="flex" style="gap: 8px; padding: 12px 4px; color: var(--ink-3)">
            <svg class="spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Searching…
          </div>
          <ul v-else-if="searchStations && Object.keys(searchStations).length" class="result-list">
            <template v-for="(stationData, stationId) in searchStations" :key="stationId">
              <li v-for="lid in stationData.lines" :key="lid + '/' + stationId">
                <button class="result" :aria-current="(selectedStationId === stationId && lineId === lid) || undefined" @click="selectLineAndStation(lid, stationId, stationData.name)">
                  <span class="leader" :style="lineSwatches[lid] ? { background: lineSwatches[lid] } : {}">{{ lid[0].toUpperCase() }}</span>
                  <span class="pri">
                    <span class="name">{{ stationData.name }}</span>
                    <span class="meta">{{ lines[lid] || lid }}</span>
                  </span>
                  <span class="id">{{ stationId }}</span>
                  <span class="arrow">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6"/>
                    </svg>
                  </span>
                </button>
              </li>
            </template>
          </ul>
          <div v-else-if="query.length >= 2" class="empty">No matches. Try a different station name.</div>
          <div v-else class="empty">Type to search any Tube station.</div>
        </div>
      </template>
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
      <!-- Steps -->
      <div class="steps">
        <div :class="['step', { done: !!lineId, active: !lineId }]">
          <span class="num">
            <svg v-if="lineId" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>
            <template v-else>1</template>
          </span>
          <span class="label">Pick line</span>
        </div>
        <span class="step sep">›</span>
        <div :class="['step', { done: !!selectedStationId, active: lineId && !selectedStationId }]">
          <span class="num">
            <svg v-if="selectedStationId" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>
            <template v-else>2</template>
          </span>
          <span class="label">Pick station</span>
        </div>
        <span class="step sep">›</span>
        <div :class="['step', { done: !!direction, active: selectedStationId && !direction }]">
          <span class="num">
            <svg v-if="direction" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>
            <template v-else>3</template>
          </span>
          <span class="label">Direction</span>
        </div>
      </div>

      <!-- Fields -->
      <div class="field">
        <label>Line</label>
        <div v-if="lineId" class="value">
          <span class="leader" :style="{ background: lineSwatches[lineId] || '#888', width: '18px', height: '18px', borderRadius: '6px', fontSize: '10px' }">·</span>
          {{ lines[lineId] }}
          <span class="id">{{ lineId }}</span>
        </div>
        <div v-else class="value placeholder">Choose a line on the left</div>
      </div>

      <div class="field">
        <label>Station</label>
        <div v-if="selectedStationId" class="value">
          {{ selectedStationName }}
          <span class="id">{{ selectedStationId }}</span>
        </div>
        <div v-else class="value placeholder">{{ lineId ? 'Pick a station from the list' : 'Pick a line first' }}</div>
      </div>

      <div class="field">
        <label>Direction</label>
        <div v-if="selectedStationId && directions.length" class="direction-row" style="grid-column: 2">
          <button
            v-for="d in directions"
            :key="d"
            class="dir-btn"
            :aria-pressed="direction === d || undefined"
            @click="direction = d"
          >
            <span class="dir-name">{{ d }}</span>
          </button>
        </div>
        <div v-else class="value placeholder">{{ selectedStationId ? 'Loading…' : 'Pick a station to choose direction' }}</div>
      </div>
    </div>

    <div class="actions">
      <span class="kbd-hint"><kbd>⏎</kbd> to start · <kbd>⌘K</kbd> switch operator</span>
      <span class="spacer"/>
      <button class="btn btn-primary" :disabled="!canStart" @click="startBoardClient">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>
        Start board client
      </button>
    </div>
  </section>
</template>

<script>
import axios from 'axios'
import { debounce } from 'lodash'

const LINE_SWATCHES = {
  bakerloo: '#9E5B30', central: '#D7423B', circle: '#D9A33A',
  district: '#3F8B47', 'hammersmith-city': '#D08AA1', jubilee: '#7B8084',
  metropolitan: '#7A2849', northern: '#1A1A1A', piccadilly: '#1F3F8C',
  victoria: '#1F8FB5', 'waterloo-city': '#7DBFB3',
  elizabeth: '#7156A5', 'london-overground': '#EE7C0E',
}

export default {
  name: 'TflTube',
  inject: ['pushToast', 'setRunning'],

  data() {
    return {
      mode: 'line',
      query: '',
      lines: [],
      lineSwatches: LINE_SWATCHES,
      lineId: '',
      lineStations: [],
      lineStationsLoading: false,
      searchStations: [],
      stationsLoading: false,
      selectedStationId: '',
      selectedStationName: '',
      directions: [],
      directionsLineId: '',
      direction: '',
    }
  },

  computed: {
    filteredLines() {
      if (!this.query) return this.lines
      const q = this.query.toLowerCase()
      return Object.fromEntries(
        Object.entries(this.lines).filter(([id, name]) =>
          name.toLowerCase().includes(q) || id.includes(q)
        )
      )
    },
    canStart() {
      return !!(this.lineId && this.selectedStationId && this.direction)
    },
  },

  mounted() {
    axios.get('/tfl-tube/lines').then(r => { this.lines = r.data })
    window.addEventListener('keydown', this.onEnter)
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.onEnter)
  },

  methods: {
    setMode(m) {
      this.mode = m
      this.query = ''
      this.searchStations = []
    },

    selectLine(id, name) {
      this.lineId = id
      this.selectedStationId = ''
      this.selectedStationName = ''
      this.direction = ''
      this.lineStationsLoading = true
      this.lineStations = []
      axios.get('/tfl-tube/stations-line/' + id).then(r => {
        this.lineStations = r.data
        this.lineStationsLoading = false
      })
      if (this.directionsLineId !== id) {
        this.directions = []
        axios.get('/tfl-tube/directions/' + id).then(r => {
          this.directions = r.data
          this.directionsLineId = id
        })
      }
    },

    selectStation(stationId, stationName) {
      this.selectedStationId = stationId
      this.selectedStationName = stationName
      this.direction = ''
    },

    selectLineAndStation(lineId, stationId, stationName) {
      if (this.lineId !== lineId) {
        this.lineId = lineId
        this.directions = []
        axios.get('/tfl-tube/directions/' + lineId).then(r => {
          this.directions = r.data
          this.directionsLineId = lineId
        })
      }
      this.selectedStationId = stationId
      this.selectedStationName = stationName
      this.direction = ''
    },

    callDebounceStationSearch: debounce(function () { this.stationSearch() }, 200),

    stationSearch() {
      if (this.query.length < 2) { this.searchStations = []; return }
      this.stationsLoading = true
      axios.get('/tfl-tube/stations/' + this.query).then(r => {
        this.searchStations = r.data
        this.stationsLoading = false
      })
    },

    startBoardClient() {
      if (!this.canStart) return
      axios.post('/tfl-tube/start-client', {
        line_id: this.lineId,
        station_id: this.selectedStationId,
        direction: this.direction,
      }).then(r => {
        if (r.data.status === 'OK') {
          const label = `${this.lines[this.lineId]} · ${this.selectedStationName} · ${this.direction}`
          this.setRunning({ label, opId: 'tfl' })
          this.pushToast('Started · ' + label, 'good')
        } else if (r.data.status === 'error') {
          this.pushToast(this.selectedStationId + ': ' + r.data.message, 'bad')
        }
      })
    },

    onEnter(e) {
      if (e.key === 'Enter' && this.canStart && e.target?.tagName?.toLowerCase() !== 'input') {
        this.startBoardClient()
      }
    },
  },
}
</script>

<style scoped>
@keyframes spin { to { transform: rotate(360deg); } }
.spin { animation: spin 1s linear infinite; }
</style>
