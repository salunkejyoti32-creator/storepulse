import type { Request, Response, NextFunction } from 'express';
import { body, param, validationResult } from 'express-validator';
import { AppError } from '../utils/appError.ts';
import type { FieldError } from '../utils/appError.ts';

const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;
const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9]/;

const nameRules = body('name')
  .trim()
  .notEmpty()
  .withMessage('Name is required.')
  .isLength({ min: 20, max: 60 })
  .withMessage('Name must be between 20 and 60 characters.');

const emailRules = body('email')
  .trim()
  .notEmpty()
  .withMessage('Email address is required.')
  .isEmail()
  .withMessage('Please provide a valid email address.')
  .normalizeEmail({ gmail_remove_dots: false });

const addressRules = body('address')
  .trim()
  .notEmpty()
  .withMessage('Address is required.')
  .isLength({ max: 400 })
  .withMessage('Address must not exceed 400 characters.');

function passwordValidatorChain(fieldName: string, label = 'Password') {
  return body(fieldName)
    .isString()
    .withMessage(`${label} must be a text string.`)
    .isLength({ min: 8, max: 16 })
    .withMessage(`${label} must be between 8 and 16 characters.`)
    .custom((value: string) => {
      if (!PASSWORD_UPPERCASE_REGEX.test(value)) {
        throw new Error(`${label} must contain at least one uppercase letter.`);
      }
      if (!PASSWORD_SPECIAL_REGEX.test(value)) {
        throw new Error(`${label} must contain at least one special character.`);
      }
      return true;
    });
}

export const registerValidator = [
  nameRules,
  emailRules,
  passwordValidatorChain('password', 'Password'),
  addressRules,
];

export const loginValidator = [
  emailRules,
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required.'),
];

export const updatePasswordValidator = [
  body('currentPassword')
    .isString()
    .notEmpty()
    .withMessage('Current password is required.'),
  passwordValidatorChain('newPassword', 'New password'),
];

export const adminCreateUserValidator = [
  nameRules,
  emailRules,
  passwordValidatorChain('password', 'Password'),
  addressRules,
  body('role')
    .trim()
    .isIn(['admin', 'user', 'store_owner'])
    .withMessage('Role must be admin, user, or store_owner.'),
];

export const adminCreateStoreValidator = [
  nameRules,
  emailRules,
  addressRules,
  body('ownerId')
    .optional({ values: 'null' })
    .custom((value) => {
      if (value === '' || value === null || value === undefined) return true;
      const num = Number(value);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Owner ID must be a valid positive integer.');
      }
      return true;
    }),
];

export const ratingValidator = [
  body('storeId')
    .custom((value) => {
      const num = Number(value);
      if (!Number.isInteger(num) || num <= 0) {
        throw new Error('Valid store ID is required.');
      }
      return true;
    }),
  body('rating')
    .custom((value) => {
      const num = Number(value);
      if (!Number.isInteger(num) || num < 1 || num > 5) {
        throw new Error('Rating must be an integer between 1 and 5.');
      }
      return true;
    }),
];

export const idParamValidator = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('Resource ID must be a positive integer.'),
];

export function validateRequest(req: Request, _res: Response, next: NextFunction): void {
  const result = validationResult(req);
  if (result.isEmpty()) {
    next();
    return;
  }

  const formatted: FieldError[] = result.array({ onlyFirstError: true }).map((err) => ({
    field: 'path' in err ? String(err.path) : 'general',
    message: String(err.msg),
  }));

  next(new AppError(formatted[0]?.message || 'Validation failed.', 400, formatted));
}
