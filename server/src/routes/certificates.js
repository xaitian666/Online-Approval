import { Router } from 'express';
import { pool } from '../db.js';
import { authMiddleware } from '../auth.js';
import { asyncHandler } from '../async-handler.js';

const router = Router();
router.use(authMiddleware);

const STATUS_LABELS = {
  pending_college: '待学院审核',
  pending_academic: '待教务处终审',
  archived: '已归档',
  rejected: '已驳回',
};

// 由18位身份证号第17位推断性别：奇数为男，偶数为女
function inferGender(idCard) {
  const digit = String(idCard || '').trim().charAt(16);
  if (!/\d/.test(digit)) return null;
  return Number(digit) % 2 === 1 ? '男' : '女';
}

// 学籍在校证明填报：辅导员填报学生学籍信息
router.post('/', asyncHandler(async (req, res) => {
  if (req.user.role !== 'counselor') {
    return res.status(403).json({ error: '只有辅导员可以填报学籍信息' });
  }
  const { student_no, name, class_name, id_card, hometown } = req.body || {};
  for (const [key, label] of [
    ['student_no', '学号'],
    ['name', '姓名'],
    ['class_name', '班级'],
    ['id_card', '身份证号'],
    ['hometown', '籍贯'],
  ]) {
    if (!String(req.body?.[key] || '').trim()) {
      return res.status(400).json({ error: `${label}不能为空` });
    }
  }
  if (!/^\d{17}[\dXx]$/.test(String(id_card).trim())) {
    return res.status(400).json({ error: '身份证号格式不正确（应为18位）' });
  }
  const normalizedIdCard = String(id_card).trim().toUpperCase();
  const [result] = await pool.query(
    `INSERT INTO certificate_requests
       (student_no, name, gender, class_name, id_card, hometown, counselor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [String(student_no).trim(), String(name).trim(), inferGender(normalizedIdCard),
     String(class_name).trim(), normalizedIdCard, String(hometown).trim(), req.user.id]
  );
  res.json({ id: result.insertId, message: '学籍信息已提交，等待二级学院审核' });
}));

// 申请列表（可按状态筛选 / 只看自己填报的）。列表不返回身份证号等敏感信息
router.get('/', asyncHandler(async (req, res) => {
  const { status } = req.query;
  let mine = req.query.mine;
  // 辅导员只能看到自己填报的记录
  if (req.user.role === 'counselor') mine = '1';

  let sql = `
    SELECT r.id, r.student_no, r.name, r.gender, r.class_name, r.hometown,
           r.status, r.cert_no, r.created_at,
           u.name AS counselor_name
    FROM certificate_requests r
    JOIN users u ON u.id = r.counselor_id`;
  const params = [];
  const where = [];
  if (status) {
    where.push('r.status = ?');
    params.push(status);
  }
  if (mine === '1' || mine === 'true') {
    where.push('r.counselor_id = ?');
    params.push(req.user.id);
  }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');
  sql += ' ORDER BY r.created_at DESC';
  const [rows] = await pool.query(sql, params);
  res.json(rows.map((row) => ({ ...row, status_label: STATUS_LABELS[row.status] })));
}));

// 申请详情（含两级审核记录）
router.get('/:id', asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.*, u.name AS counselor_name
     FROM certificate_requests r
     JOIN users u ON u.id = r.counselor_id
     WHERE r.id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: '申请不存在' });
  const [records] = await pool.query(
    `SELECT rec.*, u.name AS reviewer_name
     FROM review_records rec
     JOIN users u ON u.id = rec.reviewer_id
     WHERE rec.request_id = ?
     ORDER BY rec.created_at ASC`,
    [req.params.id]
  );
  res.json({
    ...rows[0],
    gender: rows[0].gender || inferGender(rows[0].id_card),
    records,
    status_label: STATUS_LABELS[rows[0].status],
  });
}));

// 审核接口：学院二审 或 教务处终审（依据当前状态 + 角色判断层级）
router.post('/:id/review', asyncHandler(async (req, res) => {
  const { action, comment } = req.body || {};
  if (!['approved', 'rejected'].includes(action)) {
    return res.status(400).json({ error: '非法的审核动作' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      'SELECT * FROM certificate_requests WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ error: '申请不存在' });
    }
    const request = rows[0];

    let stage = null;
    let requiredRole = null;
    if (request.status === 'pending_college') {
      stage = 'college';
      requiredRole = 'college';
    } else if (request.status === 'pending_academic') {
      stage = 'academic';
      requiredRole = 'academic';
    } else {
      await conn.rollback();
      return res.status(400).json({ error: '该申请已处理完毕，无法再次审核' });
    }
    if (req.user.role !== requiredRole && req.user.role !== 'admin') {
      await conn.rollback();
      return res.status(403).json({ error: `此阶段需${stage === 'college' ? '二级学院老师' : '教务处'}审核` });
    }

    await conn.query(
      'INSERT INTO review_records (request_id, reviewer_id, stage, action, comment) VALUES (?, ?, ?, ?, ?)',
      [request.id, req.user.id, stage, action, comment ? String(comment).trim() : null]
    );

    const next = action === 'approved'
      ? (stage === 'college' ? 'pending_academic' : 'archived')
      : 'rejected';
    const updates = { status: next };
    if (stage === 'college') {
      updates.college_reviewed_by = req.user.id;
      updates.college_reviewed_at = new Date();
    }
    if (stage === 'academic') {
      updates.academic_reviewed_by = req.user.id;
      updates.academic_finalized_at = new Date();
    }
    if (next === 'archived') {
      updates.cert_no = `XJ${new Date().getFullYear()}${String(request.id).padStart(6, '0')}`;
    }

    const setClause = Object.keys(updates).map((k) => `${k} = ?`).join(', ');
    const [updateResult] = await conn.query(
      `UPDATE certificate_requests SET ${setClause} WHERE id = ? AND status = ?`,
      [...Object.values(updates), request.id, request.status]
    );
    if (updateResult.affectedRows === 0) {
      await conn.rollback();
      return res.status(409).json({ error: '申请状态已变化，请刷新后重试' });
    }
    await conn.commit();

    res.json({
      ok: true,
      status: STATUS_LABELS[next],
      status_code: next,
      archived: next === 'archived',
      cert_no: updates.cert_no || request.cert_no || null,
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

export default router;
