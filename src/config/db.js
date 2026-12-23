const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    try {
      const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
      return;
    } catch (error) {
      console.warn(`⚠️ Gagal konek ke Atlas (${error.message}), beralih ke MongoDB Lokal...`);
    }
  }
  const mongoServer = await MongoMemoryServer.create();
  const memUri = mongoServer.getUri();
  const conn = await mongoose.connect(memUri);
  console.log(`✅ MongoDB Lokal Connected: ${conn.connection.host}`);
};

module.exports = connectDB;
