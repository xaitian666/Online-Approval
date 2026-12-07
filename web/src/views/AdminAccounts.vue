<script setup>
import { ref, computed, onMounted } from 'vue';
import api from '../api';

const ROLE_LABELS = { counselor: '辅导员', college: '二级学院老师', academic: '教务处老师' };
const ROLE_OPTIONS = [
  ['counselor', '辅导员'],
  ['college', '二级学院老师'],
  ['academic', '教务处老师'],
];

const users = ref([]);
const loading = ref(false);
const error = ref('');
const success = ref('');

const activeRole = ref('');
const keyword = ref('');
const selectedIds = ref([]);

const showModal = ref(false);
const addRows = ref([]);
const submitting = ref(false);
const addResult = ref(null);

const allSelected = computed(
  () => users.value.length > 0 && selectedIds.value.length === users.value.length
);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await api.get('/admin/users', {
      params: {
        role: activeRole.value || undefined,
        keyword: keyword.value.trim() || undefined,
      },
    });
    users.value = data;
    const ids = new Set(data.map((u) => u.id));
    selectedIds.value = selectedIds.value.filter((id) => ids.has(id));
  } catch (err) {
    users.value = [];
    error.value = err.response?.data?.error || '加载账号列表失败';
  } finally {
    loading.value = false;
  }
}

function switchRole(role) {
  activeRole.value = role;
  selectedIds.value = [];
  load();
}

function toggle(id) {
  const idx = selectedIds.value.indexOf(id);
  if (idx >= 0) selectedIds.value.splice(idx, 1);
  else selectedIds.value.push(id);
}

function toggleAll(event) {
  selectedIds.value = event.target.checked ? users.value.map((u) => u.id) : [];
}

function formatTime(value) {
  return value ? new Date(value).toLocaleString('zh-CN') : '—';
}

async function removeUsers(ids) {
  if (!ids.length) return;
  if (!window.confirm(`确认删除选中的 ${ids.length} 个账号吗？删除后该账号将无法登录。`)) return;
  error.value = '';
  success.value = '';
  try {
    const { data } = await api.delete('/admin/users/batch', { data: { ids } });
    success.value = `已删除 ${data.deleted_count} 个账号` +
      (data.skipped_count ? `，${data.skipped_count} 个账号被跳过` : '');
    selectedIds.value = [];
    await load();
  } catch (err) {
    error.value = err.response?.data?.error || '删除失败';
  }
}

function openModal() {
  addResult.value = null;
  addRows.value = [emptyRow()];
  showModal.value = true;
}

function emptyRow() {
  return {
    name: '',
    username: '',
    password: '',
    role: ['counselor', 'college', 'academic'].includes(activeRole.value) ? activeRole.value : 'college',
  };
}

function addRow() {
  addRows.value.push(emptyRow());
}

function removeRow(index) {
  if (addRows.value.length > 1) addRows.value.splice(index, 1);
}

async function submitBatch() {
  error.value = '';
  addResult.value = null;
  submitting.value = true;
  try {
    const { data } = await api.post('/admin/users/batch', { users: addRows.value });
    addResult.value = data;
    if (data.created_count > 0) {
      await load();
    }
    if (data.failed_count === 0) {
      showModal.value = false;
      success.value = `成功新增 ${data.created_count} 个账号`;
    } else if (data.created_count > 0) {
      // 保留失败的行以便修正，已成功的行从表单中移除，避免重复提交
      const failedNames = new Set(data.failed.map((f) => f.username));
      addRows.value = addRows.value.filter((row) => failedNames.has(String(row.username).trim()));
      if (!addRows.value.length) addRows.value = [emptyRow()];
    }
  } catch (err) {
    error.value = err.response?.data?.error || '新增失败';
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <h1>账号管理</h1>
        <p class="sub">批量新增或删除辅导员、二级学院老师、教务处老师账号</p>
      </div>
      <div class="page-head-actions">
        <button class="btn" @click="openModal">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14" /></svg>
          批量新增账号
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="tabs">
        <button :class="['tab', { active: activeRole === '' }]" @click="switchRole('')">全部</button>
        <button :class="['tab', { active: activeRole === 'counselor' }]" @click="switchRole('counselor')">辅导员</button>
        <button :class="['tab', { active: activeRole === 'college' }]" @click="switchRole('college')">二级学院老师</button>
        <button :class="['tab', { active: activeRole === 'academic' }]" @click="switchRole('academic')">教务处老师</button>
      </div>
      <input
        v-model="keyword"
        class="input"
        style="width: 220px"
        placeholder="搜索用户名 / 姓名"
        @keyup.enter="load"
      />
      <button class="btn btn-secondary" @click="load">搜索</button>
      <span class="spacer"></span>
      <button
        class="btn btn-danger btn-sm"
        :disabled="!selectedIds.length"
        @click="removeUsers(selectedIds)"
      >
        删除选中{{ selectedIds.length ? `（${selectedIds.length}）` : '' }}
      </button>
    </div>

    <p v-if="success" class="alert alert-success">{{ success }}</p>
    <p v-if="error" class="alert alert-error">{{ error }}</p>

    <div v-if="loading" class="card"><p class="muted-sm">加载中…</p></div>

    <div v-else-if="!users.length" class="card">
      <div class="empty">
        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <strong>暂无账号</strong>
        <span>点击右上角「批量新增账号」添加二级学院或教务处老师</span>
      </div>
    </div>

    <div v-else class="card" style="padding: 8px 8px 4px">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="row-check">
                <input type="checkbox" class="check" :checked="allSelected" @change="toggleAll" />
              </th>
              <th>用户名</th>
              <th>姓名</th>
              <th>角色</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user.id">
              <td class="row-check">
                <input type="checkbox" class="check" :checked="selectedIds.includes(user.id)" @change="toggle(user.id)" />
              </td>
              <td class="cell-mono">{{ user.username }}</td>
              <td class="cell-strong">{{ user.name }}</td>
              <td>{{ ROLE_LABELS[user.role] || user.role }}</td>
              <td>
                <span :class="['badge', user.status === 'active' ? 'badge-approved' : 'badge-rejected']">
                  {{ user.status === 'active' ? '正常' : '已停用' }}
                </span>
              </td>
              <td class="muted-sm">{{ formatTime(user.created_at) }}</td>
              <td>
                <button class="btn btn-sm btn-secondary" @click="removeUsers([user.id])">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="showModal" class="modal-mask" @click.self="showModal = false">
      <div class="modal">
        <div class="modal-head">
          <h2>批量新增账号</h2>
          <button class="icon-btn" style="background: var(--surface-2); color: var(--muted)" title="关闭" @click="showModal = false">×</button>
        </div>
        <div class="modal-body">
          <p class="muted-sm" style="margin-bottom: 16px">每行填写一个账号，可一次性新增多个二级学院老师或教务处老师账号。</p>

          <div class="add-row-grid">
            <span class="muted-sm">姓名</span>
            <span class="muted-sm">用户名</span>
            <span class="muted-sm">初始密码</span>
            <span class="muted-sm">角色</span>
            <span></span>
          </div>

          <div v-for="(row, index) in addRows" :key="index" class="add-row-grid">
            <input v-model="row.name" class="input" placeholder="姓名" />
            <input v-model="row.username" class="input" placeholder="登录用户名" />
            <input v-model="row.password" class="input" placeholder="至少 6 位" />
            <select v-model="row.role" class="input">
              <option v-for="[value, label] in ROLE_OPTIONS" :key="value" :value="value">{{ label }}</option>
            </select>
            <button class="icon-btn" style="background:var(--surface-2);color:var(--muted)" title="删除该行" @click="removeRow(index)">×</button>
          </div>

          <button class="btn btn-secondary btn-sm" style="margin-top: 6px" @click="addRow">+ 添加一行</button>

          <div v-if="addResult" class="alert" :class="addResult.failed_count ? 'alert-error' : 'alert-success'">
            成功新增 {{ addResult.created_count }} 个账号。
            <template v-if="addResult.failed_count">
              <br />以下 {{ addResult.failed_count }} 行失败：
              <ul style="margin: 6px 0 0; padding-left: 18px">
                <li v-for="(f, i) in addResult.failed" :key="i">{{ f.error }}</li>
              </ul>
            </template>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-secondary" @click="showModal = false">取消</button>
          <button class="btn" :disabled="submitting" @click="submitBatch">
            {{ submitting ? '提交中…' : '确认新增' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
