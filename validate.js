// Edits need the password from the environment. If it isn't configured, nothing is allowed.
const isEditPassword = value => Boolean(process.env.EDIT_PWAD) && value === process.env.EDIT_PWAD
const isId = value => /^\d{1,9}$/.test(String(value))
const isYear = value => /^\d{4}$/.test(String(value))
const isDate = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value))

module.exports = { isEditPassword, isId, isYear, isDate }
