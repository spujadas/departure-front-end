<template>
  <!-- Single panel spanning full width -->
  <section class="panel admin-panel">
    <header class="panel-header">
      <div class="flex-col" style="gap: 2px">
        <span class="eyebrow">System</span>
        <h2>Administration</h2>
      </div>
    </header>
    <div class="panel-body">
      <div class="field">
        <label>Board server</label>
        <div class="value">
          <span :class="['status-dot', boardServerUp ? 'up' : 'down']"/>
          {{ refreshing ? 'Checking…' : boardServerUp ? 'Online' : 'Offline' }}
        </div>
      </div>
      <div class="field">
        <label>Web server</label>
        <div class="value">
          <span :class="['status-dot', webServerUp ? 'up' : 'down']"/>
          {{ refreshing ? 'Checking…' : webServerUp ? 'Online' : 'Offline' }}
        </div>
      </div>
    </div>
    <div class="actions" style="gap: 8px; flex-wrap: wrap">
      <button class="btn btn-secondary" @click="refreshServerStatus" :disabled="refreshing">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path fill-rule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2v1z"/>
          <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466z"/>
        </svg>
        Refresh status
      </button>
    </div>
  </section>
</template>

<script>
import axios from 'axios'

export default {
  name: 'Admin',
  inject: ['pushToast'],

  data() {
    return {
      boardServerUp: true,
      webServerUp: true,
      refreshing: true,
    }
  },

  created() {
    this.refreshServerStatus()
  },

  methods: {
    refreshServerStatus() {
      this.refreshing = true
      this.boardServerUp = false
      this.webServerUp = false
      axios.get('/board-server-status').then(r => {
        this.webServerUp = true
        if (r.data.status === 'OK') this.boardServerUp = r.data.server_up
        else this.pushToast('Could not get board server status: ' + r.data.message, 'bad')
        this.refreshing = false
      }).catch(e => {
        this.pushToast('Could not refresh: ' + e, 'bad')
        this.refreshing = false
      })
    },
  },
}
</script>

<style scoped>
.admin-panel { grid-column: 1 / -1; max-width: 600px; }

.status-dot {
  width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0;
}
.status-dot.up { background: var(--good); }
.status-dot.down { background: var(--bad); }
</style>
