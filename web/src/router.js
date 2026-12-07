import { createRouter, createWebHistory } from 'vue-router';
import { auth } from './store';

const routes = [
  { path: '/', redirect: '/certificates' },
  { path: '/login', component: () => import('./views/Login.vue') },
  {
    path: '/certificates',
    component: () => import('./views/CertList.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/certificates/new',
    component: () => import('./views/CertForm.vue'),
    meta: { requiresAuth: true, roles: ['counselor'] },
  },
  {
    path: '/certificates/:id',
    component: () => import('./views/CertDetail.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/certificates/:id/print',
    component: () => import('./views/CertificatePrint.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/account/password',
    component: () => import('./views/ChangePassword.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/admin/accounts',
    component: () => import('./views/AdminAccounts.vue'),
    meta: { requiresAuth: true, roles: ['admin'] },
  },
];

const router = createRouter({ history: createWebHistory(), routes });

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !auth.token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }
  if (to.meta.roles && !to.meta.roles.includes(auth.user?.role)) {
    return { path: '/certificates' };
  }
});

export default router;
