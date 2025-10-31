// 统一错误处理中间件

/**
 * 错误处理中间件，处理所有API错误
 * @param {Error} err - 错误对象
 * @param {import('express').Request} req - 请求对象
 * @param {import('express').Response} res - 响应对象
 * @param {import('express').NextFunction} next - 下一个中间件
 */
export function errorHandler(err, req, res, next) {
  // 已经发送了响应，直接跳过
  if (res.headersSent) {
    return next(err);
  }

  // 根据错误类型返回标准化的错误响应
  let statusCode = 500;
  let errorCode = 'SERVER_ERROR';
  let message = 'Internal server error';

  // 如果是ApiError类型，优先使用其内部状态码
  if (err.status) {
    statusCode = err.status;
  }

  // 处理常见错误类型
  if (err.code === 'UNAUTHORIZED') {
    statusCode = 401;
    errorCode = 'UNAUTHORIZED';
    message = err.message || 'Authentication required';
  } else if (err.code === 'FORBIDDEN') {
    statusCode = 403;
    errorCode = 'FORBIDDEN';
    message = err.message || 'Insufficient permissions';
  } else if (err.code === 'NOT_FOUND') {
    statusCode = 404;
    errorCode = 'NOT_FOUND';
    message = err.message || 'Resource not found';
  } else if (err.code === 'BAD_REQUEST') {
    statusCode = 400;
    errorCode = 'BAD_REQUEST';
    message = err.message || 'Invalid request parameters';
  } else if (err.code === 'VALIDATION_ERROR') {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = err.message || 'Validation failed';
  } else if (err.code === 'INTERNAL_ERROR') {
    statusCode = 500;
    errorCode = 'INTERNAL_ERROR';
    message = err.message || 'Internal server error';
  } else if (err.name === 'ValidationError') {
    // 处理数据验证错误
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = Object.values(err.errors).map(e => e.message).join(', ');
  } else if (err.message && (err.message.includes('not found') || err.message.includes('NOT FOUND'))) {
    // 处理资源不存在的错误
    statusCode = 404;
    errorCode = 'NOT_FOUND';
    message = err.message;
  } else if (err.message === 'Forbidden') {
    // 处理权限错误
    statusCode = 403;
    errorCode = 'FORBIDDEN';
    message = 'Not authorized to perform this action';
  }

  // 记录错误日志
  console.error(`[${errorCode}] ${message}:`, err);

  // 返回标准化的错误响应
  res.status(statusCode).json({
    code: errorCode,
    message: message
  });
}

/**
 * 自定义错误类，用于API错误处理
 */
export class ApiError extends Error {
  /**
   * 创建API错误
   * @param {number} status - HTTP状态码
   * @param {string} code - 错误代码
   * @param {string} message - 错误消息
   */
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
    this.message = message;
  }
}

// 常用错误构造函数

export function createUnauthorizedError(message = 'Authentication required') {
  return new ApiError(401, 'UNAUTHORIZED', message);
}

export function createForbiddenError(message = 'Insufficient permissions') {
  return new ApiError(403, 'FORBIDDEN', message);
}

export function createNotFoundError(message = 'Resource not found') {
  return new ApiError(404, 'NOT_FOUND', message);
}

export function createBadRequestError(message = 'Invalid request parameters') {
  return new ApiError(400, 'BAD_REQUEST', message);
}

export function createValidationError(message = 'Validation failed') {
  return new ApiError(400, 'VALIDATION_ERROR', message);
}