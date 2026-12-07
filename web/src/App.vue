<script setup>
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { auth, clearAuth, ROLE_LABELS } from './store';

const router = useRouter();
const route = useRoute();
const roleLabel = computed(() => ROLE_LABELS[auth.user?.role] || '');
const initial = computed(() => (auth.user?.name || auth.user?.username || '?').slice(0, 1));

function logout() {
  clearAuth();
  router.push('/login');
}
</script>

<template>
  <router-view v-if="route.path === '/login'" />

  <div v-else class="app-shell">
    <aside class="sidebar">
      <div class="side-brand">
        <span class="brand-logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 10 12 5 2 10l10 5 10-5Z" />
            <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
          </svg>
        </span>
        <div class="brand-text">
          <strong>学籍证明审批</strong>
          <span>Online Approval</span>
        </div>
      </div>

      <nav class="side-nav">
        <span class="nav-section">工作台</span>
        <router-link to="/certificates" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
            <rect x="9" y="2" width="6" height="4" rx="1" />
            <path d="M8 11h8M8 15h5" />
          </svg>
          学籍证明申请
        </router-link>
        <router-link v-if="auth.user?.role === 'counselor'" to="/certificates/new" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
            <path d="M14 3v6h6M12 12v6M9 15h6" />
          </svg>
          填报学籍信息
        </router-link>
        <router-link v-if="auth.user?.role === 'admin'" to="/admin/accounts" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          账号管理
        </router-link>
        <router-link to="/account/password" class="nav-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="10" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          修改密码
        </router-link>
      </nav>

      <div class="side-user">
        <span class="avatar">{{ initial }}</span>
        <div class="side-user-info">
          <strong>{{ auth.user?.name }}</strong>
          <span>{{ roleLabel }}</span>
        </div>
        <button class="icon-btn" type="button" title="退出登录" @click="logout">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="m16 17 5-5-5-5M21 12H9" />
          </svg>
        </button>
      </div>
    </aside>

    <div class="main-area">
      <main class="page">
        <router-view />
      </main>
    </div>
  </div>
</template>
