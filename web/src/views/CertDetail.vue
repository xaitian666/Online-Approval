<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api';
import { auth } from '../store';

const route = useRoute();
const router = useRouter();
const detail = ref(null);
const loading = ref(true);
const error = ref('');
const comment = ref('');
const deciding = ref(false);

const BADGE_MAP = {
  pending_college: 'badge-pending',
  pending_academic: 'badge-academ',
  archived: 'badge-approved',
  rejected: 'badge-rejected',
};

const canReview = computed(() => {
  if (!detail.value) return false;
  const { status } = detail.value;
  if (status !== 'pending_college' && status !== 'pending_academic') return false;
  if (auth.user?.role === 'admin') return true;
  if (status === 'pending_college') return auth.user?.role === 'college';
  return auth.user?.role === 'academic';
});

const stageLabel = computed(() =>
  detail.value?.status === 'pending_college' ? '二级学院审核' : '教务处终审'
);

async function load() {
  loading.value = true;
  try {
    const { data } = await api.get(`/certificates/${route.params.id}`);
    detail.value = data;
  } catch (err) {
    error.value = err.response?.data?.error || '加载失败';
  } finally {
    loading.value = false;
  }
}

async function decide(action) {
  error.value = '';
  deciding.value = true;
  try {
    await api.post(`/certificates/${route.params.id}/review`, {
      action,
      comment: comment.value,
    });
    comment.value = '';
    await load();
  } catch (err) {
    error.value = err.response?.data?.error || '操作失败';
  } finally {
    deciding.value = false;
  }
}

function actionLabel(a) {
  return { approved: '通过', rejected: '驳回' }[a] || a;
}

function formatTime(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '—';
}

onMounted(load);
</script>

<template>
  <div v-if="loading" class="card"><p class="muted-sm">加载中…</p></div>
  <div v-else-if="error && !detail" class="card"><p class="alert alert-error">{{ error }}</p></div>

  <template v-else-if="detail">
    <div class="page-head">
      <div>
        <h1>申请详情</h1>
        <p class="sub">编号 #{{ detail.id }} · {{ detail.status_label }}</p>
      </div>
      <div class="page-head-actions">
        <span :class="['badge', BADGE_MAP[detail.status]]">{{ detail.status_label }}</span>
        <button v-if="detail.status === 'archived'" class="btn" @click="router.push(`/certificates/${detail.id}/print`)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" rx="1" />
          </svg>
          打印 / 开具证明
        </button>
        <button class="btn btn-secondary" @click="router.push('/certificates')">返回列表</button>
      </div>
    </div>

    <div class="card">
      <h2 class="section-title">学生学籍信息</h2>
      <dl class="detail-grid">
        <dt>学号</dt><dd class="cell-mono">{{ detail.student_no }}</dd>
        <dt>姓名</dt><dd class="cell-strong">{{ detail.name }}</dd>
        <dt>性别</dt><dd>{{ detail.gender || '—' }}</dd>
        <dt>班级</dt><dd>{{ detail.class_name }}</dd>
        <dt>籍贯</dt><dd>{{ detail.hometown }}</dd>
        <dt>身份证号</dt><dd>{{ detail.id_card }}</dd>
        <dt>填报辅导员</dt><dd>{{ detail.counselor_name }}</dd>
        <dt>建档时间</dt><dd class="muted-sm">{{ formatTime(detail.created_at) }}</dd>
        <dt>学院审核时间</dt><dd class="muted-sm">{{ formatTime(detail.college_reviewed_at) }}</dd>
        <dt>教务处终审时间</dt><dd class="muted-sm">{{ formatTime(detail.academic_finalized_at) }}</dd>
        <template v-if="detail.cert_no">
          <dt>证明编号</dt><dd class="cell-mono">{{ detail.cert_no }}</dd>
        </template>
      </dl>
    </div>

    <div class="card">
      <h2 class="section-title">审核进度</h2>
      <p v-if="!detail.records.length" class="muted-sm" style="padding: 8px 0">暂无审核记录，等待{{ stageLabel }}。</p>
      <div v-else class="timeline">
        <div v-for="rec in detail.records" :key="rec.id" :class="['timeline-item', rec.action]">
          <div class="timeline-head">
            <strong>{{ rec.reviewer_name }}</strong>
            <span :class="['timeline-action', rec.action]">
              {{ rec.stage === 'college' ? '学院二审' : '教务处终审' }}：{{ actionLabel(rec.action) }}
            </span>
            <span class="muted-sm">{{ formatTime(rec.created_at) }}</span>
          </div>
          <div v-if="rec.comment" class="timeline-comment">审核意见：{{ rec.comment }}</div>
        </div>
      </div>

      <div v-if="canReview" class="review-panel">
        <div class="field">
          <label>{{ stageLabel }}意见（可选）</label>
          <textarea v-model="comment" placeholder="填写审核意见…"></textarea>
        </div>
        <p v-if="error" class="alert alert-error">{{ error }}</p>
        <div class="review-actions">
          <button class="btn btn-green" :disabled="deciding" @click="decide('approved')">
            {{ detail.status === 'pending_college' ? '学院审核通过' : '终审通过并归档' }}
          </button>
          <button class="btn btn-danger" :disabled="deciding" @click="decide('rejected')">驳回申请</button>
        </div>
      </div>
      <p v-else-if="detail.status === 'pending_college' || detail.status === 'pending_academic'" class="alert alert-info" style="margin-top: 18px">
        当前等待{{ stageLabel }}，您没有该阶段的审核权限。
      </p>
    </div>
  </template>
</template>
