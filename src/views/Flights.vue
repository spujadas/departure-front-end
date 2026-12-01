<template>
  <!-- Search panel -->
  <section class="panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">Find</span>
        <h2>Flights</h2>
      </div>
    </header>
    <div class="panel-body">
      <!-- no search as you type: not allowed by Nominatim's usage policy -->
      <form class="search-row" @submit.prevent="search">
        <div class="searchbox">
          <span class="icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/>
            </svg>
          </span>
          <input
            v-model="query"
            placeholder="Place, airport code (ORY), or 48.86,2.35"
            spellcheck="false"
            autocomplete="off"
          >
        </div>
        <button class="btn btn-secondary" type="submit" :disabled="!query.trim() || searching">Search</button>
      </form>

      <div style="margin-top: 14px">
        <ul v-if="results.length" class="result-list">
          <li v-for="(result, i) in results" :key="i">
            <button class="result" :aria-current="place === result || undefined" @click="setPlace(result)">
              <span class="leader" style="background: #4F7F86">{{ result.name.slice(0, 2).toUpperCase() }}</span>
              <span class="pri">
                <span class="name">{{ result.name }}</span>
              </span>
              <span class="id">{{ coordinates(result) }}</span>
              <span class="arrow">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </button>
          </li>
        </ul>
        <div v-else-if="searching" class="empty">Searching…</div>
        <div v-else-if="searchedQuery" class="empty">No results. Try another place, or an airport code in capitals.</div>
        <div v-else class="empty">Where are you? Enter a place, then press Search.</div>
      </div>

      <p class="credits">
        Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>
        (<a href="https://operations.osmfoundation.org/policies/nominatim/" target="_blank" rel="noopener">Nominatim</a>).
        Positions: <a href="https://adsb.fi/" target="_blank" rel="noopener">adsb.fi</a>.
        Routes: adsbdb, <a href="https://hexdb.io/" target="_blank" rel="noopener">hexdb.io</a>.
      </p>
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
        <label>Near</label>
        <div v-if="place" class="value">
          {{ shortName }}
          <span class="id">{{ coordinates(place) }}</span>
        </div>
        <div v-else class="value placeholder">Choose a location on the left</div>
      </div>
      <div class="field">
        <label>Refresh</label>
        <div class="value muted" style="font-weight: 400">Every 15 s · live feed</div>
      </div>
      <div class="field">
        <label>Radius <span class="muted" style="font-size: 11px; font-weight: 400">(km)</span></label>
        <input class="inline-input" type="number" v-model="radius" min="1" max="400">
      </div>
      <div class="field">
        <label>Altitude <span class="muted" style="font-size: 11px; font-weight: 400">(feet, optional)</span></label>
        <div class="inline-row">
          <input class="inline-input" type="number" v-model="minAltitude" placeholder="min" min="0">
          <input class="inline-input" type="number" v-model="maxAltitude" placeholder="max" min="0">
        </div>
      </div>
      <div class="field">
        <label>Max flights</label>
        <input class="inline-input" type="number" v-model="maxFlights" min="1">
      </div>
      <div class="field">
        <label>Units</label>
        <select class="inline-input" v-model="units">
          <option value="aviation">Feet and knots</option>
          <option value="metric">Metres and km/h</option>
        </select>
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
      <button class="btn btn-primary" :disabled="!place || (running && !dirty)" @click="startBoardClient">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>
        {{ running ? 'Restart the board' : 'Start the board' }}
      </button>
    </div>
  </section>
</template>

<script>
import axios from 'axios'

export default {
  name: 'Flights',
  inject: ['pushToast', 'setRunning', 'running'],

  data() {
    return {
      query: '',
      searchedQuery: '', // query that results are for
      searching: false,
      results: [],
      place: null,
      radius: 15,
      minAltitude: null,
      maxAltitude: null,
      maxFlights: 6,
      units: 'aviation',
      dirty: false,
    }
  },

  computed: {
    shortName() {
      return this.place.name.split(', ').slice(0, 2).join(', ')
    },
  },

  mounted() {
    window.addEventListener('keydown', this.onEnter)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onEnter)
  },

  watch: {
    radius() { this.dirty = true },
    minAltitude() { this.dirty = true },
    maxAltitude() { this.dirty = true },
    maxFlights() { this.dirty = true },
    units() { this.dirty = true },
  },

  methods: {
    coordinates(place) {
      return place.lat.toFixed(2) + ', ' + place.lon.toFixed(2)
    },

    search() {
      const query = this.query.trim()
      if (!query || this.searching) return
      this.searching = true
      this.results = []
      axios.get('/flights/search/' + encodeURIComponent(query)).then(r => {
        this.results = r.data
        this.searchedQuery = query
      }).catch(() => {
        this.searchedQuery = ''
        this.pushToast('Search failed', 'bad')
      }).finally(() => {
        this.searching = false
      })
    },

    setPlace(result) {
      this.place = result
      this.startBoardClient()
    },

    // empty inputs are '' or null
    number(value) {
      return value === '' || value === null ? null : Number(value)
    },

    startBoardClient() {
      const label = 'Flights · ' + this.shortName
      axios.post('/flights/start-client', {
        location: this.place.lat + ',' + this.place.lon,
        radius_km: this.number(this.radius) ?? 15,
        min_altitude_ft: this.number(this.minAltitude),
        max_altitude_ft: this.number(this.maxAltitude),
        max_departures: this.number(this.maxFlights),
        units: this.units,
        label,
      }).then(r => {
        if (r.data.status === 'OK') {
          this.setRunning({ label, opId: 'flights' })
          this.pushToast('Started · ' + label, 'good')
          this.dirty = false
        } else if (r.data.status === 'error') {
          this.pushToast(r.data.message, 'bad')
        }
      }).catch(() => {
        this.pushToast('Could not start the board', 'bad')
      })
    },

    onEnter(e) {
      const tag = e.target?.tagName?.toLowerCase()
      if (e.key === 'Enter' && this.place && !['input', 'select', 'button', 'a'].includes(tag)) {
        this.startBoardClient()
      }
    },
  },
}
</script>

<style scoped>
.search-row { display: flex; align-items: center; gap: 10px; }
.search-row .searchbox { flex: 1; min-width: 0; }
.credits { margin-top: 18px; font-size: 11px; color: var(--ink-3); }
.credits a { color: inherit; }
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
.inline-row { display: flex; align-items: center; gap: 10px; }
.inline-row .inline-input { flex: 1; min-width: 0; width: auto; }
</style>
