// Schema validation for params, query and body (zod). On success the parsed,
// typed values are available as req.valid.{params,query,body}; the raw req.*
// objects are left untouched (Express 5 makes req.query read-only anyway).
// On failure: 400 { message, errors } where message is the first problem.
const { sendError } = require('../utils/http')

const validate = (schemas) => (req, res, next) => {
  const valid = {}
  for (const part of ['params', 'query', 'body']) {
    const schema = schemas[part]
    if (!schema) continue
    const result = schema.safeParse(req[part] ?? {})
    if (!result.success) {
      const { issues } = result.error
      return sendError(res, 400, issues[0].message, {
        code: 'VALIDATION_ERROR',
        errors: issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      })
    }
    valid[part] = result.data
  }
  req.valid = valid
  next()
}

module.exports = validate
