const { z } = require('zod')
const Category = require('./category.model')

const type = z.enum(['income', 'expense'], {
  error: 'Choose income or expense',
})

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(100, 'Name can be up to 100 characters')

const color = z
  .enum(Category.COLORS, { error: 'Pick one of the listed colours' })
  .nullable()

// One emoji (or a short sequence): the length cap covers ZWJ and flag sequences.
const icon = z.string().trim().min(1).max(16, 'Icon is too long').nullable()

const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'Invalid id')

const listQuery = z.object({ type: type.optional() })

const createBody = z.object({
  type,
  name,
  color: color.optional(),
  icon: icon.optional(),
})

const updateBody = z
  .object({
    name: name.optional(),
    color: color.optional(),
    icon: icon.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Change at least one thing to save',
  })

const mergeBody = z.object({ into: objectId })

module.exports = { listQuery, createBody, updateBody, mergeBody }
