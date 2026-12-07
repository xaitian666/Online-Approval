-- =====================================================
-- 学籍在校证明审批系统 · 数据库结构（本机 MySQL）
-- 直接导入即可，不依赖 Node 脚本：
--   mysql -u root -p --default-character-set=utf8mb4 < schema.sql
--   或在 Navicat / MySQL Workbench 中执行本文件
-- 注意：会重建表并清空已有业务数据
-- =====================================================

CREATE DATABASE IF NOT EXISTS approval_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE approval_db;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS review_records;
DROP TABLE IF EXISTS certificate_requests;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------
-- 用户表
-- ----------------------------
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  username VARCHAR(50) NOT NULL COMMENT '登录用户名',
  password_hash VARCHAR(255) NOT NULL COMMENT 'scrypt 加盐哈希',
  name VARCHAR(50) NOT NULL COMMENT '姓名',
  role ENUM('counselor','college','academic','admin') NOT NULL COMMENT '角色',
  status ENUM('active','disabled') NOT NULL DEFAULT 'active' COMMENT '账号状态',
  created_by INT UNSIGNED NULL COMMENT '创建人（管理员）',
  deleted_at TIMESTAMP NULL DEFAULT NULL COMMENT '软删除时间',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_users_username (username),
  KEY idx_users_role (role),
  KEY idx_users_deleted (deleted_at),
  CONSTRAINT fk_users_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统用户';

-- ----------------------------
-- 学籍证明申请表
-- ----------------------------
CREATE TABLE certificate_requests (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  student_no VARCHAR(30) NOT NULL COMMENT '学号',
  name VARCHAR(50) NOT NULL COMMENT '姓名',
  gender ENUM('男','女') DEFAULT NULL COMMENT '性别（由身份证推断）',
  class_name VARCHAR(100) NOT NULL COMMENT '班级',
  id_card VARCHAR(18) NOT NULL COMMENT '身份证号',
  hometown VARCHAR(100) NOT NULL COMMENT '籍贯',
  status ENUM('pending_college','pending_academic','archived','rejected')
    NOT NULL DEFAULT 'pending_college' COMMENT '流程状态',
  cert_no VARCHAR(30) DEFAULT NULL COMMENT '证明编号（归档时生成）',
  counselor_id INT UNSIGNED NOT NULL COMMENT '填报辅导员',
  college_reviewed_by INT UNSIGNED NULL COMMENT '学院审核人',
  academic_reviewed_by INT UNSIGNED NULL COMMENT '教务处终审人',
  college_reviewed_at TIMESTAMP NULL DEFAULT NULL,
  academic_finalized_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_cert_no (cert_no),
  KEY idx_cert_status (status),
  KEY idx_cert_counselor (counselor_id),
  KEY idx_cert_created (created_at),
  CONSTRAINT fk_cert_counselor FOREIGN KEY (counselor_id) REFERENCES users(id),
  CONSTRAINT fk_cert_college_reviewer FOREIGN KEY (college_reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_cert_academic_reviewer FOREIGN KEY (academic_reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='学籍在校证明申请';

-- ----------------------------
-- 审核记录表
-- ----------------------------
CREATE TABLE review_records (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  request_id INT UNSIGNED NOT NULL COMMENT '申请ID',
  reviewer_id INT UNSIGNED NOT NULL COMMENT '审核人',
  stage ENUM('college','academic') NOT NULL COMMENT '审核层级',
  action ENUM('approved','rejected') NOT NULL COMMENT '审核动作',
  comment VARCHAR(500) DEFAULT NULL COMMENT '审核意见',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_review_request (request_id),
  KEY idx_review_reviewer (reviewer_id),
  CONSTRAINT fk_review_request FOREIGN KEY (request_id) REFERENCES certificate_requests(id) ON DELETE CASCADE,
  CONSTRAINT fk_review_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审核记录';

-- ----------------------------
-- 演示账号（密码均为 scrypt 加盐哈希）
-- counselor / counselor123
-- college   / college123
-- academic  / academic123
-- admin     / admin123
-- ----------------------------
INSERT INTO users (username, password_hash, name, role) VALUES
('counselor', 'scrypt$f57689a714005e3c69c57b5a0bb65870$762208306bf738b78cae53f415d25b78728f8eff6b74021988b09109bed2d9009eafe0d0d81de62eb68cdb58bf18a849b2fd96185fb933d2c41e17f72ddedef1', '张辅导员', 'counselor'),
('college',   'scrypt$444ec1bad744ad5a2bf584345e590a28$8cbff0e872d4553c50ecd315e7bd597d01c4d40b4d934d016ebae518cfba0a7068dc198de13ca02580834cf6e3c5e4870fec1995664c3d695666dcc83f8d6588', '李老师（二级学院）', 'college'),
('academic',  'scrypt$b916e44302c9767d8466bda7f4129212$e8cb1251ed2a34d6194d2e6ca8a5c79854087c42340de7090e59808cb2987e2d5de4dee1a51856902a6a483a79ad2a43a4e18cfb713c198d78a5aa823f7c449b', '王老师（教务处）', 'academic'),
('admin',     'scrypt$1dba7f887dd6b3d83391b01b6caec951$730562c5840780f120124c023b321548638a41da23e1b59fee73791c76cc41ce7640ef9efe4f843cccb658885d6c25f22ed30f2a4e9aa42dd12087108c86f772', '系统管理员', 'admin');
