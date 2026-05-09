import { createRouter, createWebHashHistory } from 'vue-router'

import Idfm from '../views/Idfm.vue'
import Sncf from '../views/Sncf.vue'
import NationalRail from '../views/NationalRail.vue'
import TflTube from '../views/TflTube.vue'
import Ns from '../views/NS.vue'
import Admin from '../views/Admin.vue'

const routes = [
  { path: '/idfm', component: Idfm },
  { path: '/sncf', component: Sncf },
  { path: '/national-rail', component: NationalRail },
  { path: '/tfl-tube', component: TflTube },
  { path: '/ns', component: Ns },
  { path: '/admin', component: Admin },
]

export default createRouter({
  history: createWebHashHistory(),
  routes,
})
