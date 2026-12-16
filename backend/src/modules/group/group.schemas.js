const { z } = require('zod')
const Group = require('./group.model')
const Category = require('../category/category.model')

const name = z
  .string({ error: 'Name is required' })
  .trim()
  .min(1, 'Name is required')
  .max(60, 'Name can be up to 60 characters')

const kind = z.enum(Group.KINDS, { error: 'Choose trip or group' })
const color = z
  .enum(Category.COLORS, { error: 'Pick one of the listed colours' })
  .nullable()
const icon = z.string().trim().min(1).max(16, 'Icon is too long').nullable()

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid date')
  .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Choose a valid date')
  .nullable()

const dates = (v) => !v.startDate || !v.endDate || v.startDate <= v.endDate
const datesMessage = { message: "End date can't be before the start date" }

const createBody = z
  .object({
    name,
    kind: kind.optional(),
    icon: icon.optional(),
    color: color.optional(),
    startDate: day.optional(),
    endDate: day.optional(),
  })
  .refine(dates, datesMessage)

const updateBody = z
  .object({
    name: name.optional(),
    kind: kind.optional(),
    icon: icon.optional(),
    color: color.optional(),
    startDate: day.optional(),
    endDate: day.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: 'Change at least one thing to save',
  })
  .refine(dates, datesMessage)

const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).optional(),
})

module.exports = { createBody, updateBody, listQuery }
