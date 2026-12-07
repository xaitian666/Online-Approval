import { Router } from 'express';
import { pool } from '../db.js';
import { signToken, hashPassword, verifyPassword, authMiddleware } from '../auth.js';
import { asyncHandler } from '../async-handler.js';

const router = Router();

// POST /api/auth/login  登录
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: '用户名和密码不能为空' });
  }
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE username = ? AND deleted_at IS NULL',
    [username]
  );
  const user = rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }
  if (user.status !== 'active') {
    return res.status(403).json({ error: '账号已被停用，请联系管理员' });
  }
  const token = signToken({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  });
  res.json({
    token,
    user: { id: user.id, username: user.username, name: user.name, role: user.role },
  });
});

// POST /api/auth/change-password  登录用户修改自己的密码
router.post('/change-password', authMiddleware, asyncHandler(async (req, res) => {
  const { old_password, new_password } = req.body || {};
  if (!old_password || !new_password) {
    return res.status(400).json({ error: '原密码和新密码不能为空' });
  }
  if (String(new_password).length < 6) {
    return res.status(400).json({ error: '新密码至少 6 位' });
  }
  if (String(new_password) === String(old_password)) {
    return res.status(400).json({ error: '新密码不能与原密码相同' });
  }

  const [rows] = await pool.query(
    'SELECT * FROM users WHERE id = ? AND deleted_at IS NULL',
    [req.user.id]
  );
  const user = rows[0];
  if (!user) return res.status(404).json({ error: '账号不存在' });
  if (!verifyPassword(old_password, user.password_hash)) {
    return res.status(400).json({ error: '原密码不正确' });
  }

  await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
    hashPassword(new_password),
    user.id,
  ]);
  res.json({ ok: true, message: '密码修改成功' });
}));

export default router;
