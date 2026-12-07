import { reactive } from 'vue';

export const auth = reactive({
  token: localStorage.getItem('token') || '',
  user: JSON.parse(localStorage.getItem('user') || 'null'),
});

export function setAuth(token, user) {
  auth.token = token;
  auth.user = user;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
  auth.token = '';
  auth.user = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export const ROLE_LABELS = {
  counselor: '辅导员',
  college: '二级学院老师',
  academic: '教务处',
  admin: '管理员',
};
