<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import api from '../api';
import { setAuth } from '../store';

const username = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);
const router = useRouter();
const route = useRoute();

async function submit() {
  error.value = '';
  if (!username.value || !password.value) {
    error.value = '请输入用户名和密码';
    return;
  }
  loading.value = true;
  try {
    const { data } = await api.post('/auth/login', {
      username: username.value,
      password: password.value,
    });
    setAuth(data.token, data.user);
    router.push(route.query.redirect || '/certificates');
  } catch (err) {
    error.value = err.response?.data?.error || '登录失败，请检查网络';
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-screen">
    <section class="login-brand">
      <div class="login-brand-top">
        <div class="login-logo">
          <span class="brand-logo">
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 10 12 5 2 10l10 5 10-5Z" />
              <path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
            </svg>
          </span>
          学籍证明审批系统
        </div>
      </div>

      <div class="login-brand-main">
        <h1>让学籍证明开具<br />更规范、更高效</h1>
        <p>辅导员在线填报，二级学院与教务处逐级审核，归档后一键开具带水印与电子印章的在校证明。</p>
        <ul class="login-features">
          <li>
            <span class="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7" /></svg></span>
            三级审批流转，状态实时可查
          </li>
          <li>
            <span class="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7" /></svg></span>
            全程留痕，审核意见完整归档
          </li>
          <li>
            <span class="dot"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7" /></svg></span>
            按模板出具证明，支持直接打印
          </li>
        </ul>
      </div>

      <div class="login-brand-foot">学籍在校证明 · 在线审批</div>
    </section>

    <section class="login-form-side">
      <form class="login-card" @submit.prevent="submit">
        <h2>欢迎回来</h2>
        <p class="login-sub">请使用学校分配的账号登录系统</p>

        <div class="field">
          <label>用户名</label>
          <input v-model="username" placeholder="请输入用户名" autocomplete="username" autofocus />
        </div>
        <div class="field">
          <label>密码</label>
          <input v-model="password" type="password" placeholder="请输入密码" autocomplete="current-password" />
        </div>

        <p v-if="error" class="alert alert-error">{{ error }}</p>

        <button class="btn btn-block" type="submit" :disabled="loading">
          {{ loading ? '登录中…' : '登 录' }}
        </button>

        <div class="demo-accounts">
          <b>演示账号</b><br />
          辅导员 <code>counselor / counselor123</code><br />
          二级学院 <code>college / college123</code><br />
          教务处 <code>academic / academic123</code><br />
          管理员 <code>admin / admin123</code>
        </div>
      </form>
    </section>
  </div>
</template>
