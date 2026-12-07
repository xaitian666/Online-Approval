<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api';

const route = useRoute();
const router = useRouter();
const detail = ref(null);
const loading = ref(true);
const error = ref('');

const certNo = computed(() => {
  if (!detail.value) return '';
  if (detail.value.cert_no) return detail.value.cert_no;
  const d = new Date(detail.value.created_at);
  return `XJ${d.getFullYear()}${String(detail.value.id).padStart(6, '0')}`;
});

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

function print() {
  window.print();
}

onMounted(load);
</script>

<template>
  <div v-if="loading" class="card"><p class="muted-sm">加载中…</p></div>
  <div v-else-if="error" class="card"><p class="alert alert-error">{{ error }}</p></div>

  <template v-else-if="detail">
    <div class="no-print page-head">
      <div>
        <h1>开具在校证明</h1>
        <p class="sub">按学籍在校证明模板生成，支持浏览器打印</p>
      </div>
      <div class="page-head-actions">
        <button class="btn" :disabled="detail.status !== 'archived'" @click="print">打印证明</button>
        <button class="btn btn-secondary" @click="router.push(`/certificates/${detail.id}`)">返回详情</button>
      </div>
    </div>

    <p v-if="detail.status !== 'archived'" class="alert alert-error no-print">
      该申请当前状态为「{{ detail.status_label }}」，尚未归档，暂不能开具在校证明。
    </p>

    <div v-else class="certificate">
      <div class="cert-watermark">学籍证明专用</div>
      <div class="cert-header">
        <h1>学籍在校证明</h1>
        <p class="cert-no">编号：{{ certNo }}</p>
      </div>
      <div class="cert-body">
        <p>兹证明 <strong>{{ detail.name }}</strong>（学号：{{ detail.student_no }}，性别：{{ detail.gender || '—' }}，身份证号：{{ detail.id_card }}）系我校
          <strong>{{ detail.class_name }}</strong> 全日制在校学生，籍贯：{{ detail.hometown }}。该生学籍状态正常，学制期间表现良好。</p>
        <p>特此证明。</p>
      </div>
      <div class="cert-footer">
        <div class="cert-seal">
          <div class="seal-circle">
            <span>学校教务处</span>
            <span class="seal-star">★</span>
            <span>学籍专用章</span>
          </div>
        </div>
        <div class="cert-issuer">
          <p>开具单位：教务处</p>
          <p>开具日期：{{ new Date(detail.academic_finalized_at || detail.created_at).toLocaleDateString('zh-CN') }}</p>
        </div>
      </div>
    </div>
  </template>
</template>

<style scoped>
.certificate {
  position: relative;
  max-width: 820px;
  margin: 0 auto;
  overflow: hidden;
  padding: 56px 60px;
  min-height: 660px;
  background: #fff;
  border: 2px solid #1e3a8a;
  border-radius: 6px;
  box-shadow: var(--shadow);
}

.cert-watermark {
  position: absolute;
  top: 42%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-24deg);
  font-size: 66px;
  font-weight: 800;
  letter-spacing: 12px;
  color: rgba(30, 58, 138, 0.08);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}

.cert-header {
  text-align: center;
  margin-bottom: 34px;
}

.cert-header h1 {
  font-size: 34px;
  letter-spacing: 10px;
  color: #1e3a8a;
}

.cert-no {
  margin-top: 10px;
  color: #64748b;
  font-size: 13px;
}

.cert-body {
  font-size: 17px;
  line-height: 2.1;
  text-indent: 2em;
}

.cert-body p {
  margin: 0 0 12px;
}

.cert-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 56px;
}

.cert-issuer {
  text-align: right;
  font-size: 15px;
  line-height: 1.9;
  color: #334155;
}

.seal-circle {
  width: 132px;
  height: 132px;
  border: 3px solid #dc2626;
  border-radius: 50%;
  color: #dc2626;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 2px;
  transform: rotate(8deg);
  opacity: 0.85;
}

.seal-star {
  font-size: 20px;
  margin: 2px 0;
}

@media print {
  .certificate {
    box-shadow: none;
    max-width: none;
    border-radius: 0;
  }
}
</style>
