import { body, param, query, validationResult } from 'express-validator';

// Middleware to check validation results
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      message: "Validation failed",
      errors: errors.array() 
    });
  }
  next();
};

// Auth validations
export const validateRegister = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail()
    .custom((value) => {
      if (!value.endsWith('@paruluniversity.ac.in')) {
        throw new Error('Email must be from @paruluniversity.ac.in domain');
      }
      return true;
    }),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name must contain only letters and spaces'),
  validate
];

export const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  validate
];

// File validations
export const validateFileId = [
  param('fileId')
    .isMongoId()
    .withMessage('Invalid file ID'),
  validate
];

export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 500 })
    .withMessage('Limit must be between 1 and 500'),
  validate
];

// Record update validation
export const validateRecordUpdates = [
  body('updates')
    .isArray({ min: 1 })
    .withMessage('Updates must be a non-empty array'),
  body('updates.*.recordId')
    .isMongoId()
    .withMessage('Invalid record ID'),
  body('updates.*.notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be less than 500 characters'),
  body('updates.*.potentialDuplicate')
    .optional()
    .isBoolean()
    .withMessage('potentialDuplicate must be boolean'),
  validate
];

// Export validation
export const validateExport = [
  body('format')
    .isIn(['pdf', 'xlsx'])
    .withMessage('Format must be pdf or xlsx'),
  validate
];
