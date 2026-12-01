import { createRouter, createWebHashHistory } from 'vue-router'

import Idfm from '../views/Idfm.vue'
import Sncf from '../views/Sncf.vue'
import NationalRail from '../views/NationalRail.vue'
import TflTube from '../views/TflTube.vue'
import Ns from '../views/NS.vue'
import Flights from '../views/Flights.vue'
import Admin from '../views/Admin.vue'

const routes = [
  { path: '/', redirect: '/tfl-tube' },
  { path: '/tfl-tube', component: TflTube },
  { path: '/national-rail', component: NationalRail },
  { path: '/ns', component: Ns },
  { path: '/idfm', component: Idfm },
  { path: '/sncf', component: Sncf },
  { path: '/flights', component: Flights },
  { path: '/admin', component: Admin },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
