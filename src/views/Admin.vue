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
      <span class="spacer"/>
      <button
        class="btn btn-danger"
        :disabled="!boardServerUp || refreshing"
        @click="$refs.boardDialog.showModal()"
      >
        ⚡ Shutdown board server host
      </button>
      <button
        class="btn btn-danger"
        :disabled="boardServerUp || !webServerUp || refreshing"
        @click="$refs.webDialog.showModal()"
      >
        ⚡ Shutdown web server host
      </button>
    </div>
  </section>

  <!-- Confirm: board server shutdown -->
  <dialog ref="boardDialog" class="confirm-dialog">
    <div class="confirm-body">
      <h3>Shutdown board server host?</h3>
      <p>This will power off the machine running the board server.</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary" @click="$refs.boardDialog.close()">Cancel</button>
        <button class="btn btn-danger" @click="shutdownBoardServerHost">Shut down</button>
      </div>
    </div>
  </dialog>

  <!-- Confirm: web server shutdown -->
  <dialog ref="webDialog" class="confirm-dialog">
    <div class="confirm-body">
      <h3>Shutdown web server host?</h3>
      <p>This will power off the machine running this web server.</p>
      <div class="confirm-actions">
        <button class="btn btn-secondary" @click="$refs.webDialog.close()">Cancel</button>
        <button class="btn btn-danger" @click="shutdownWebServerHost">Shut down</button>
      </div>
    </div>
  </dialog>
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
    shutdownBoardServerHost() {
      this.$refs.boardDialog.close()
      axios.post('/shutdown-board-server').then(r => {
        if (r.data.status === 'OK') this.pushToast('Shutting down board server host', 'bad')
        else this.pushToast('Could not shut down board server: ' + r.data.message, 'bad')
      }).catch(e => this.pushToast('Could not shut down board server: ' + e, 'bad'))
    },

    shutdownWebServerHost() {
      this.$refs.webDialog.close()
      this.webServerUp = false
      axios.post('/shutdown-web-server').then(r => {
        if (r.data.status === 'OK') this.pushToast('Shutting down web server — bye!', 'bad')
      }).catch(e => this.pushToast('Could not shut down web server: ' + e, 'bad'))
    },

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

.confirm-dialog {
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-pop);
  padding: 0;
  max-width: 400px;
  width: 100%;
}
.confirm-dialog::backdrop {
  background: oklch(0.18 0.012 60 / .35);
  backdrop-filter: blur(4px);
}
.confirm-body { padding: var(--pad-5); }
.confirm-body h3 { margin: 0 0 8px; font-size: 16px; font-weight: 600; }
.confirm-body p { margin: 0 0 var(--pad-4); color: var(--ink-2); font-size: 14px; }
.confirm-actions { display: flex; gap: 8px; justify-content: flex-end; }
</style>
