// Schema validation for params, query and body (zod). On success the parsed,
// typed values are available as req.valid.{params,query,body}; the raw req.*
// objects are left untouched (Express 5 makes req.query read-only anyway).
// On failure: 400 { message, errors } where message is the first problem.
const { sendError } = require('../utils/http')

// Our own schemas carry plain-language messages. Anything still carrying zod's
// built-in wording ("Invalid input: expected string, received number") comes from a
// malformed request, not a typo, so it gets a neutral message instead.
const TECHNICAL =
  /^(Invalid (input|option|string|enum)|Unrecognized key|Too (small|big))/i
const readable = (issue) => {
  if (!TECHNICAL.test(issue.message)) return issue.message
  const field = issue.path.at(-1)
  return typeof field === 'string'
    ? `Check the ${field} and try again`
    : "That request wasn't valid. Please try again"
}

const validate = (schemas) => (req, res, next) => {
  const valid = {}
  for (const part of ['params', 'query', 'body']) {
    const schema = schemas[part]
    if (!schema) continue
    const result = schema.safeParse(req[part] ?? {})
    if (!result.success) {
      const { issues } = result.error
      return sendError(res, 400, readable(issues[0]), {
        code: 'VALIDATION_ERROR',
        errors: issues.map((i) => ({
          path: i.path.join('.'),
          message: readable(i),
        })),
      })
    }
    valid[part] = result.data
  }
  req.valid = valid
  next()
}

module.exports = validate
