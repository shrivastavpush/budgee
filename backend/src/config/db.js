const mongoose = require('mongoose')
const { env } = require('./env')

const connectDB = async () => {
  await mongoose.connect(env.mongoUri, {
    maxPoolSize: env.mongoMaxPool,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  })
  console.log('MongoDb connected')
}

module.exports = connectDB
