const { toFile } = require('@imagekit/nodejs')
const { sendError } = require('../../utils/http')
const imagekit = require('../../config/imagekit')
const User = require('./user.model')

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
}

// Verify magic bytes so a spoofed Content-Type can't smuggle other file types.
const hasValidSignature = (buf, ext) => {
  if (!buf || buf.length < 8) return false
  if (ext === 'png') {
    return buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  }
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
}

exports.uploadImage = async (req, res, next) => {
  if (!req.file) {
    return sendError(res, 400, 'Choose an image to upload')
  }

  const ext = MIME_TO_EXT[req.file.mimetype]
  if (!ext) {
    return sendError(res, 400, 'Only JPEG and PNG images are allowed')
  }

  if (!hasValidSignature(req.file.buffer, ext)) {
    return sendError(res, 400, "That file isn't a valid image")
  }

  try {
    const fileName = `${req.user.id}_${Date.now()}.${ext}`
    const result = await imagekit.files.upload({
      file: await toFile(req.file.buffer, fileName),
      fileName,
      folder: '/budgee/avatars',
    })

    const previous = await User.findByIdAndUpdate(
      req.user.id,
      { profileImageUrl: result.url, profileImageFileId: result.fileId },
      { returnDocument: 'before' }
    ).select('+profileImageFileId')
    await imagekit.deleteQuietly(previous?.profileImageFileId)

    res.status(200).json({ imageUrl: result.url })
  } catch (error) {
    next(error)
  }
}
