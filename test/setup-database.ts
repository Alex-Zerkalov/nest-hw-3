import mongoose from 'mongoose';

// Тести працюють з окремою порожньою базою, робочі дані не змінюються
process.loadEnvFile('.env');
const uri = new URL(process.env.MONGO_URI ?? '');
uri.pathname = '/cinema_test';
process.env.MONGO_URI = uri.toString();

await mongoose.connect(process.env.MONGO_URI);
await mongoose.connection.dropDatabase();
await mongoose.disconnect();
