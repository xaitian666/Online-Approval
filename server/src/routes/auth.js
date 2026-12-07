import { Router } from 'express';
import { pool } from '../db.js';
import { signToken, verifyPassword } from '../auth.js';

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

export default router;
