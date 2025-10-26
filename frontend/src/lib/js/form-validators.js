/**
 * 表单验证工具模块
 */

/**
 * 检查密码强度
 * @param {string} password - 要检查的密码
 * @returns {object} 包含强度等级和反馈信息的对象
 */
export function checkPasswordStrength(password) {
  if (!password) {
    return { strength: 0, message: '请输入密码', color: '#ccc' };
  }
  
  let strength = 0;
  const feedback = [];
  
  // 检查长度
  if (password.length >= 8) {
    strength++;
    feedback.push('✓ 长度符合要求');
  } else {
    feedback.push('✗ 长度至少为8位');
  }
  
  // 检查是否包含小写字母
  if (/[a-z]/.test(password)) {
    strength++;
    feedback.push('✓ 包含小写字母');
  } else {
    feedback.push('✗ 缺少小写字母');
  }
  
  // 检查是否包含大写字母
  if (/[A-Z]/.test(password)) {
    strength++;
    feedback.push('✓ 包含大写字母');
  } else {
    feedback.push('✗ 缺少大写字母');
  }
  
  // 检查是否包含数字
  if (/[0-9]/.test(password)) {
    strength++;
    feedback.push('✓ 包含数字');
  } else {
    feedback.push('✗ 缺少数字');
  }
  
  // 检查是否包含特殊字符
  if (/[^A-Za-z0-9]/.test(password)) {
    strength++;
    feedback.push('✓ 包含特殊字符');
  } else {
    feedback.push('✗ 缺少特殊字符');
  }
  
  // 根据强度设置颜色
  let color = '#ccc';
  if (strength === 5) color = '#4CAF50'; // 强 - 绿色
  else if (strength >= 3) color = '#FF9800'; // 中 - 橙色
  else if (strength > 0) color = '#F44336'; // 弱 - 红色
  
  // 强度描述
  let description = '弱';
  if (strength === 5) description = '非常强';
  else if (strength >= 3) description = '中等';
  else if (strength > 0) description = '弱';
  
  return {
    strength,
    message: `密码强度: ${description}`,
    color,
    feedback,
    isValid: strength >= 3 // 至少中等强度
  };
}

/**
 * 验证密码是否匹配
 * @param {string} password - 密码
 * @param {string} confirmPassword - 确认密码
 * @returns {boolean} 是否匹配
 */
export function validatePasswords(password, confirmPassword) {
  return password === confirmPassword;
}

/**
 * 验证必填字段
 * @param {object} fields - 字段对象，键为字段名，值为字段值
 * @param {array} requiredFields - 必填字段名数组
 * @returns {object} 验证结果
 */
export function validateRequiredFields(fields, requiredFields) {
  const missingFields = [];
  
  for (const field of requiredFields) {
    if (!fields[field] || fields[field].trim() === '') {
      missingFields.push(field);
    }
  }
  
  return {
    isValid: missingFields.length === 0,
    missingFields,
    errorMessage: missingFields.length > 0 
      ? `请填写以下必填字段: ${missingFields.join(', ')}` 
      : ''
  };
}

/**
 * 清理输入字段值
 * @param {string} value - 输入值
 * @returns {string} 清理后的值
 */
export function sanitizeInput(value) {
  if (typeof value !== 'string') return value;
  // 去除首尾空格，基本的输入清理
  return value.trim();
}

/**
 * 保存表单数据到本地存储
 * @param {string} formId - 表单ID
 * @param {object} formData - 表单数据
 */
export function saveFormState(formId, formData) {
  try {
    localStorage.setItem(`form_state_${formId}`, JSON.stringify(formData));
  } catch (error) {
    console.warn('无法保存表单状态:', error);
  }
}

/**
 * 从本地存储恢复表单数据
 * @param {string} formId - 表单ID
 * @returns {object|null} 恢复的表单数据
 */
export function restoreFormState(formId) {
  try {
    const saved = localStorage.getItem(`form_state_${formId}`);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('无法恢复表单状态:', error);
  }
  return null;
}

/**
 * 清除保存的表单状态
 * @param {string} formId - 表单ID
 */
export function clearFormState(formId) {
  try {
    localStorage.removeItem(`form_state_${formId}`);
  } catch (error) {
    console.warn('无法清除表单状态:', error);
  }
}