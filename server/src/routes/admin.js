import { Router } from 'express';
import { pool } from '../db.js';
import { authMiddleware, requireRole, hashPassword } from '../auth.js';
import { asyncHandler } from '../async-handler.js';

const router = Router();
router.use(authMiddleware, requireRole('admin'));

const MANAGEABLE_ROLES = ['counselor', 'college', 'academic'];

// GET /api/admin/users?role=college&keyword=张  账号列表
router.get('/users', asyncHandler(async (req, res) => {
  const { role, keyword } = req.query;
  const params = [];
  const where = ['deleted_at IS NULL', `role IN (${MANAGEABLE_ROLES.map(() => '?').join(',')})`];
  params.push(...MANAGEABLE_ROLES);
  if (role && MANAGEABLE_ROLES.includes(role)) {
    where.push('role = ?');
    params.push(role);
  }
  if (keyword && String(keyword).trim()) {
    where.push('(username LIKE ? OR name LIKE ?)');
    const like = `%${String(keyword).trim()}%`;
    params.push(like, like);
  }
  const [rows] = await pool.query(
    `SELECT id, username, name, role, status, created_at
     FROM users
     WHERE ${where.join(' AND ')}
     ORDER BY role ASC, created_at DESC`,
    params
  );
  res.json(rows);
}));

// POST /api/admin/users/batch  批量新增辅导员/二级学院/教务处账号
router.post('/users/batch', asyncHandler(async (req, res) => {
  const list = Array.isArray(req.body?.users) ? req.body.users : [];
  if (!list.length) return res.status(400).json({ error: '请至少填写一条账号信息' });
  if (list.length > 100) return res.status(400).json({ error: '单次最多新增 100 个账号' });

  const failed = [];
  const created = [];

  for (const [index, item] of list.entries()) {
    const username = String(item?.username || '').trim();
    const password = String(item?.password || '');
    const name = String(item?.name || '').trim();
    const role = String(item?.role || '').trim();
    const rowLabel = `第 ${index + 1} 行`;

    if (!username || !name || !password) {
      failed.push({ username, error: `${rowLabel}：姓名、用户名、初始密码均不能为空` });
      continue;
    }
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(username)) {
      failed.push({ username, error: `${rowLabel}：用户名需为 3-50 位字母、数字或下划线` });
      continue;
    }
    if (password.length < 6) {
      failed.push({ username, error: `${rowLabel}：初始密码至少 6 位` });
      continue;
    }
    if (!MANAGEABLE_ROLES.includes(role)) {
      failed.push({ username, error: `${rowLabel}：角色只能是辅导员、二级学院老师或教务处老师` });
      continue;
    }

    try {
      const [result] = await pool.query(
        `INSERT INTO users (username, password_hash, name, role, created_by)
         VALUES (?, ?, ?, ?, ?)`,
        [username, hashPassword(password), name, role, req.user.id]
      );
      created.push({ id: result.insertId, username, name, role });
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        failed.push({ username, error: `${rowLabel}：用户名 ${username} 已存在` });
      } else {
        failed.push({ username, error: `${rowLabel}：${err.message}` });
      }
    }
  }

  res.json({ created_count: created.length, created, failed_count: failed.length, failed });
}));

// DELETE /api/admin/users/batch  批量删除辅导员/二级学院/教务处账号（软删除，保留审核历史）
router.delete('/users/batch', asyncHandler(async (req, res) => {
  const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const ids = [...new Set(rawIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) return res.status(400).json({ error: '请选择要删除的账号' });

  const [rows] = await pool.query(
    `SELECT id, name FROM users
     WHERE id IN (?) AND deleted_at IS NULL AND role IN (?)`,
    [ids, MANAGEABLE_ROLES]
  );
  if (!rows.length) {
    return res.status(400).json({ error: '所选账号不存在或不允许删除' });
  }
  const deletableIds = rows.map((r) => r.id);
  await pool.query(
    `UPDATE users SET deleted_at = NOW(), status = 'disabled'
     WHERE id IN (?) AND deleted_at IS NULL`,
    [deletableIds]
  );
  res.json({ deleted_count: deletableIds.length, skipped_count: ids.length - deletableIds.length });
}));

export default router;
