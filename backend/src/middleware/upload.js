const multer = require('multer')

// Use memory storage for ImageKit upload
const storage = multer.memoryStorage()

// File Filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg']
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Only JPEG and PNG images are allowed'), false)
  }
}

// Limit file size to 2MB
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
})

// Spreadsheets for import: CSV or XLSX, kept in memory and parsed straight away.
upload.sheet = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (/\.(csv|xlsx)$/i.test(file.originalname)) return cb(null, true)
    const err = new Error('Only CSV and XLSX files can be imported')
    err.code = 'BAD_FILE'
    cb(err, false)
  },
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
})

module.exports = upload
