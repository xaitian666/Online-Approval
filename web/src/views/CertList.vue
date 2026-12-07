<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';
import { auth } from '../store';

const router = useRouter();
const items = ref([]);
const loading = ref(false);
const status = ref('');
const error = ref('');

const STATUS_OPTIONS = [
  ['', '全部状态'],
  ['pending_college', '待学院审核'],
  ['pending_academic', '待教务处终审'],
  ['archived', '已归档'],
  ['rejected', '已驳回'],
];

const BADGE_MAP = {
  pending_college: 'badge-pending',
  pending_academic: 'badge-academ',
  archived: 'badge-approved',
  rejected: 'badge-rejected',
};

function statusClass(s) {
  return ['badge', BADGE_MAP[s] || 'badge-pending'];
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.get('/certificates', {
      params: status.value ? { status: status.value } : {},
    });
    items.value = data;
  } catch (err) {
    items.value = [];
    error.value = err.response?.data?.error || '加载失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}

function formatTime(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '—';
}

onMounted(load);
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <h1>学籍证明申请</h1>
        <p class="sub">查看学籍在校证明的填报与审批进度</p>
      </div>
      <div class="page-head-actions">
        <button v-if="auth.user?.role === 'counselor'" class="btn" @click="router.push('/certificates/new')">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          填报学籍信息
        </button>
      </div>
    </div>

    <div class="toolbar">
      <select v-model="status" class="input" style="width: 180px" @change="load">
        <option v-for="[value, label] in STATUS_OPTIONS" :key="value" :value="value">{{ label }}</option>
      </select>
      <button class="btn btn-secondary" @click="load">刷新</button>
      <span class="spacer"></span>
      <span v-if="!loading" class="muted-sm">共 {{ items.length }} 条记录</span>
    </div>

    <p v-if="error" class="alert alert-error">{{ error }}</p>

    <div v-if="loading" class="card">
      <p class="muted-sm">加载中…</p>
    </div>

    <div v-else-if="!items.length" class="card">
      <div class="empty">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-4" />
          <rect x="9" y="2" width="6" height="4" rx="1" />
          <path d="M8 11h8M8 15h5" />
        </svg>
        <strong>暂无学籍证明申请</strong>
        <span v-if="auth.user?.role === 'counselor'">点击右上角「填报学籍信息」创建第一条申请</span>
        <span v-else>当前筛选条件下没有记录</span>
      </div>
    </div>

    <div v-else class="card" style="padding: 8px 8px 4px">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>编号</th>
              <th>学号</th>
              <th>姓名</th>
              <th>班级</th>
              <th>填报辅导员</th>
              <th>状态</th>
              <th>提交时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id" class="data-row" @click="router.push(`/certificates/${item.id}`)">
              <td class="cell-mono">#{{ item.id }}</td>
              <td class="cell-mono">{{ item.student_no }}</td>
              <td class="cell-strong">{{ item.name }}</td>
              <td>{{ item.class_name }}</td>
              <td>{{ item.counselor_name }}</td>
              <td><span :class="statusClass(item.status)">{{ item.status_label }}</span></td>
              <td class="muted-sm">{{ formatTime(item.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
