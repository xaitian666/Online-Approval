/** 包装 async 路由，统一把异常交给 Express 错误中间件（Express 4 不会自动捕获） */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
