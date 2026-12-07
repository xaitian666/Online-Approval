<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import api from '../api';

const router = useRouter();
const form = ref({
  student_no: '',
  name: '',
  class_name: '',
  id_card: '',
  hometown: '',
});
const error = ref('');
const submitting = ref(false);

async function submit() {
  error.value = '';
  for (const [key, label] of [
    ['student_no', '学号'],
    ['name', '姓名'],
    ['class_name', '班级'],
    ['id_card', '身份证号'],
    ['hometown', '籍贯'],
  ]) {
    if (!form.value[key].trim()) {
      error.value = `${label}不能为空`;
      return;
    }
  }
  if (!/^\d{17}[\dXx]$/.test(form.value.id_card.trim())) {
    error.value = '身份证号应为18位（最后一位可以是X）';
    return;
  }
  submitting.value = true;
  try {
    await api.post('/certificates', { ...form.value });
    router.push('/certificates');
  } catch (err) {
    error.value = err.response?.data?.error || '提交失败';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <h1>填报学籍信息</h1>
        <p class="sub">辅导员填写学生学籍信息，提交后进入二级学院审核</p>
      </div>
    </div>

    <div class="card" style="max-width: 820px">
      <div class="form-grid">
        <div class="field">
          <label>学号</label>
          <input v-model="form.student_no" placeholder="例如：2024010101" />
        </div>
        <div class="field">
          <label>姓名</label>
          <input v-model="form.name" placeholder="学生真实姓名" />
        </div>
        <div class="field">
          <label>班级</label>
          <input v-model="form.class_name" placeholder="例如：计算机2301班" />
        </div>
        <div class="field">
          <label>籍贯</label>
          <input v-model="form.hometown" placeholder="例如：河北省石家庄市" />
        </div>
        <div class="field full">
          <label>身份证号</label>
          <input v-model="form.id_card" placeholder="18位身份证号，系统将自动识别性别" maxlength="18" />
        </div>
      </div>

      <p class="alert alert-info">身份证号仅用于核验学生身份并生成在校证明，请确保填写准确。</p>
      <p v-if="error" class="alert alert-error">{{ error }}</p>

      <div class="form-actions">
        <button class="btn" :disabled="submitting" @click="submit">
          {{ submitting ? '提交中…' : '提交，等待学院审核' }}
        </button>
        <button class="btn btn-secondary" @click="router.back()">取消</button>
      </div>
    </div>
  </div>
</template>
