<template>
  <!-- Search panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Find</span>
        <h2>National Rail</h2>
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
          placeholder="Search station name or CRS…"
          spellcheck="false"
          autocomplete="off"
          @input="callDebounceSearch"
        >
        <button v-if="stationQuery" class="clear" @click="stationQuery = ''; results = []" aria-label="Clear">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 6l12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>

      <div style="margin-top: 14px">
        <ul v-if="Object.keys(results).length" class="result-list">
          <li v-for="(name, code) in results" :key="code">
            <button class="result" :aria-current="stationCode === code || undefined" @click="setStation(code, name)">
              <span class="leader" style="background: #3D6B8A">{{ (code || '?').slice(0, 2) }}</span>
              <span class="pri">
                <span class="name">{{ name }}</span>
              </span>
              <span class="id">{{ code }}</span>
              <span class="arrow">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <div v-else-if="stationQuery.length >= 3" class="empty">No matches. Try a different station name or CRS code.</div>
        <div v-else class="empty">Start typing to find a station.</div>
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
        <label>Station</label>
        <div v-if="stationCode" class="value">
          {{ stationName }}
          <span class="id">{{ stationCode }}</span>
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
      <button class="btn btn-primary" :disabled="!stationCode" @click="startBoardClient">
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
  name: 'NationalRail',
  inject: ['pushToast', 'setRunning'],

  data() {
    return {
      stationQuery: '',
      results: [],
      stationCode: '',
      stationName: '',
    }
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
      if (this.stationQuery.length < 3) { this.results = []; return }
      axios.get('/national-rail/search/' + this.stationQuery).then(r => { this.results = r.data })
    },

    setStation(code, name) {
      this.stationCode = code
      this.stationName = name || code
      this.startBoardClient()
    },

    startBoardClient() {
      if (this.stationCode.length !== 3) {
        this.pushToast('Please enter a 3-letter CRS station code', 'bad')
        return
      }
      axios.post('/national-rail/start-client', { code: this.stationCode }).then(r => {
        if (r.data.status === 'OK') {
          this.setRunning({ label: 'National Rail · ' + this.stationCode, opId: 'nr' })
          this.pushToast('Started · National Rail · ' + this.stationCode, 'good')
        } else if (r.data.status === 'error') {
          this.pushToast(this.stationCode + ': ' + r.data.message, 'bad')
        }
      })
    },

    onEnter(e) {
      if (e.key === 'Enter' && this.stationCode && e.target?.tagName?.toLowerCase() !== 'input') {
        this.startBoardClient()
      }
    },
  },
}
</script>
