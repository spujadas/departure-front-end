<template>
  <div id="idfm">
    <h1 class="d-lg-none">IDFM</h1>
    <div class="row mt-lg-3">
      <!-- search panel -->
      <div id="search" class="col-lg-6" style="padding-right:20px; border-right: 1px solid rgba(0, 0, 0, 0.1);">
        <div class="form-group">
          <label>Search for a stop</label>
          <input
            class="form-control"
            v-model="stopQuery"
            placeholder="Station or stop name"
            @input="callDebounceSearch"
          >
        </div>

        <!-- results -->
        <div v-if="resultsShow" id="results">
          <p><strong>Select a stop</strong></p>
          <ul class="list-group list-group-flush">
            <li
              class="list-group-item"
              v-for="result in results"
              :key="result.monitoring_ref"
              @click="setStop(result)"
            >
              {{ result.name }}
              <span v-if="result.lines" class="text-muted"> — {{ result.lines }}</span>
              <br>
              <mark>{{ result.monitoring_ref }}</mark>
            </li>
          </ul>
        </div>

        <hr class="d-lg-none"/>
      </div>

      <!-- board client panel -->
      <div id="departures" class="col-lg-6">
        <div class="form-group">
          <label>Stop ID (MonitoringRef)</label>
          <input
            class="form-control"
            v-model="monitoringRef"
            placeholder="e.g. STIF:StopPoint:Q:41003:"
            @input="monitoringRefHasErrors = false"
            @keyup.enter="startBoardClient"
            :class="{ 'is-invalid': monitoringRefHasErrors }"
          >
          <div class="invalid-feedback">
            {{ monitoringRefErrorMessage }}
          </div>
        </div>

        <div class="form-group">
          <label>Lines <small class="text-muted">(optional — comma-separated codes, e.g. A, L, 304)</small></label>
          <input
            class="form-control"
            v-model="lines"
            placeholder="A, L, 304"
            @keyup.enter="startBoardClient"
          >
        </div>

        <div class="form-group">
          <label>Modes <small class="text-muted">(optional)</small></label>
          <div class="d-flex flex-wrap gap-2 mt-1">
            <div v-for="mode in availableModes" :key="mode" class="form-check form-check-inline">
              <input
                class="form-check-input"
                type="checkbox"
                :id="'mode-' + mode"
                :value="mode"
                v-model="selectedModes"
              >
              <label class="form-check-label" :for="'mode-' + mode">{{ mode }}</label>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Direction <small class="text-muted">(optional — substring of destination, e.g. boissy, lazare)</small></label>
          <input
            class="form-control"
            v-model="direction"
            placeholder="e.g. saint-germain"
            @keyup.enter="startBoardClient"
          >
        </div>

        <div class="form-group mt-3">
          <button
            @click="startBoardClient"
            type="button"
            class="btn btn-primary form-control"
            ref="start"
            :disabled="!monitoringRef"
          >
            ▶ Start board client
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from 'axios'
import { debounce } from 'lodash';

export default {
  name: 'Idfm',

  inject: ['notyf'],

  data() {
    return {
      stopQuery: '',
      results: [],
      resultsShow: false,
      monitoringRef: '',
      monitoringRefHasErrors: false,
      monitoringRefErrorMessage: '',
      lines: '',
      availableModes: ['bus', 'metro', 'tram', 'rer', 'rail'],
      selectedModes: [],
      direction: '',
    }
  },

  methods: {
    callDebounceSearch: debounce(function(){
      this.search();
    }, 500),

    search() {
      this.resultsShow = false;

      if (this.stopQuery.length < 3) {
        return;
      }

      axios
        .get('/idfm/stops/' + this.stopQuery)
        .then(response => {
          this.results = response.data;
          this.resultsShow = true;
        });
    },

    setStop(result) {
      this.monitoringRef = result.monitoring_ref;
      this.monitoringRefHasErrors = false;
      this.startBoardClient();
    },

    parsedLines() {
      return this.lines
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);
    },

    startBoardClient() {
      this.monitoringRefHasErrors = false;

      if (!this.monitoringRef) {
        this.monitoringRefErrorMessage = "Please enter a stop ID";
        this.monitoringRefHasErrors = true;
        this.notyf.error("Please correct errors");
        return;
      }

      const lineRefs = this.parsedLines();

      axios
        .post(
          '/idfm/start-client',
          {
            'monitoring_ref': this.monitoringRef,
            'line_refs': lineRefs.length > 0 ? lineRefs : null,
            'modes': this.selectedModes.length > 0 ? this.selectedModes : null,
            'direction': this.direction.trim() || null,
          }
        )
        .then((response) => {
          if (response.data.status == "OK") {
            this.notyf.success("Showing departures for " + this.monitoringRef);
          } else if (response.data.status == "error") {
            this.notyf.error(this.monitoringRef + ": " + response.data.message);
          }
        });
    },
  },
}
</script>
