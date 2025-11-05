/**
 * Form validation utility module
 */

/**
 * Check password strength
 * @param {string} password - Password to check
 * @returns {object} Object containing strength level and feedback information
 */
export function checkPasswordStrength(password) {
  if (!password) {
    return { strength: 0, message: 'Please enter password', color: '#ccc' };
  }

  let strength = 0;
  const feedback = [];

  // Check length
  if (password.length >= 8) {
    strength++;
    feedback.push('✓ Length meets requirement');
  } else {
    feedback.push('✗ Length must be at least 8 characters');
  }

  // Check for lowercase letters
  if (/[a-z]/.test(password)) {
    strength++;
    feedback.push('✓ Contains lowercase letter');
  } else {
    feedback.push('✗ Missing lowercase letter');
  }

  // Check for uppercase letters
  if (/[A-Z]/.test(password)) {
    strength++;
    feedback.push('✓ Contains uppercase letter');
  } else {
    feedback.push('✗ Missing uppercase letter');
  }

  // Check for numbers
  if (/[0-9]/.test(password)) {
    strength++;
    feedback.push('✓ Contains number');
  } else {
    feedback.push('✗ Missing number');
  }

  // Check for special characters
  if (/[^A-Za-z0-9]/.test(password)) {
    strength++;
    feedback.push('✓ Contains special character');
  } else {
    feedback.push('✗ Missing special character');
  }

  // Set color based on strength
  let color = '#ccc';
  if (strength === 5) color = '#4CAF50'; // Strong - Green
  else if (strength >= 3) color = '#FF9800'; // Medium - Orange
  else if (strength > 0) color = '#F44336'; // Weak - Red

  // Strength description
  let description = 'Weak';
  if (strength === 5) description = 'Very Strong';
  else if (strength >= 3) description = 'Medium';
  else if (strength > 0) description = 'Weak';

  return {
    strength,
    message: `Password Strength: ${description}`,
    color,
    feedback,
    isValid: strength >= 3 // At least medium strength
  };
}

/**
 * Validate if passwords match
 * @param {string} password - Password
 * @param {string} confirmPassword - Confirm password
 * @returns {boolean} Whether they match
 */
export function validatePasswords(password, confirmPassword) {
  return password === confirmPassword;
}

/**
 * Validate required fields
 * @param {object} fields - Field object with field names as keys and field values as values
 * @param {array} requiredFields - Array of required field names
 * @returns {object} Validation result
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
      ? `Please fill in the following required fields: ${missingFields.join(', ')}`
      : ''
  };
}

/**
 * Sanitize input field value
 * @param {string} value - Input value
 * @returns {string} Sanitized value
 */
export function sanitizeInput(value) {
  if (typeof value !== 'string') return value;
  // Remove leading/trailing spaces, basic input sanitization
  return value.trim();
}

/**
 * Save form data to local storage
 * @param {string} formId - Form ID
 * @param {object} formData - Form data
 */
export function saveFormState(formId, formData) {
  try {
    localStorage.setItem(`form_state_${formId}`, JSON.stringify(formData));
  } catch (error) {
    console.warn('Unable to save form state:', error);
  }
}

/**
 * Restore form data from local storage
 * @param {string} formId - Form ID
 * @returns {object|null} Restored form data
 */
export function restoreFormState(formId) {
  try {
    const saved = localStorage.getItem(`form_state_${formId}`);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    console.warn('Unable to restore form state:', error);
  }
  return null;
}

/**
 * Clear saved form state
 * @param {string} formId - Form ID
 */
export function clearFormState(formId) {
  try {
    localStorage.removeItem(`form_state_${formId}`);
  } catch (error) {
    console.warn('Unable to clear form state:', error);
  }
}