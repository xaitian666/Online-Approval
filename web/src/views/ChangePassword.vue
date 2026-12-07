<script setup>
import { ref } from 'vue';
import api from '../api';

const form = ref({ old_password: '', new_password: '', confirm: '' });
const error = ref('');
const success = ref('');
const submitting = ref(false);

async function submit() {
  error.value = '';
  success.value = '';
  if (!form.value.old_password || !form.value.new_password) {
    error.value = '请填写原密码和新密码';
    return;
  }
  if (form.value.new_password.length < 6) {
    error.value = '新密码至少 6 位';
    return;
  }
  if (form.value.new_password !== form.value.confirm) {
    error.value = '两次输入的新密码不一致';
    return;
  }
  if (form.value.new_password === form.value.old_password) {
    error.value = '新密码不能与原密码相同';
    return;
  }
  submitting.value = true;
  try {
    await api.post('/auth/change-password', {
      old_password: form.value.old_password,
      new_password: form.value.new_password,
    });
    success.value = '密码修改成功，下次登录请使用新密码';
    form.value = { old_password: '', new_password: '', confirm: '' };
  } catch (err) {
    error.value = err.response?.data?.error || '修改失败，请稍后重试';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <h1>修改密码</h1>
        <p class="sub">修改当前登录账号的密码，修改后请使用新密码登录</p>
      </div>
    </div>

    <div class="card" style="max-width: 520px">
      <form @submit.prevent="submit">
        <div class="field">
          <label>原密码</label>
          <input v-model="form.old_password" type="password" placeholder="请输入当前密码" autocomplete="current-password" />
        </div>
        <div class="field">
          <label>新密码</label>
          <input v-model="form.new_password" type="password" placeholder="至少 6 位" autocomplete="new-password" />
        </div>
        <div class="field">
          <label>确认新密码</label>
          <input v-model="form.confirm" type="password" placeholder="请再次输入新密码" autocomplete="new-password" />
        </div>

        <p v-if="error" class="alert alert-error">{{ error }}</p>
        <p v-if="success" class="alert alert-success">{{ success }}</p>

        <div class="form-actions">
          <button class="btn" type="submit" :disabled="submitting">
            {{ submitting ? '提交中…' : '确认修改' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
