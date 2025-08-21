const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

// Read .env.local file manually
const envPath = path.join(__dirname, '.env.local');
let envContent = '';
try {
  envContent = fs.readFileSync(envPath, 'utf8');
} catch (error) {
  console.error('Error reading .env.local file:', error);
  process.exit(1);
}

// Parse environment variables
const envVars = {};
envContent.split('\n').forEach(line => {
  const [key, value] = line.split('=');
  if (key && value) {
    envVars[key.trim()] = value.trim();
  }
});

const MONGODB_URI = envVars.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not found in .env.local file');
  process.exit(1);
}

console.log('🔍 Testing MongoDB connection...');
console.log('📡 Connection string:', MONGODB_URI.substring(0, 50) + '...');

async function testMongoDBConnection() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    console.log('🔄 Attempting to connect...');
    await client.connect();
    console.log('✅ MongoDB connected successfully!');
    
    const db = client.db();
    console.log('📊 Database name:', db.databaseName);
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('📁 Collections found:', collections.map(c => c.name));
    
    // Test a simple query
    if (collections.length > 0) {
      const firstCollection = collections[0].name;
      const count = await db.collection(firstCollection).countDocuments();
      console.log(`📈 Documents in ${firstCollection}:`, count);
    }
    
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    
    if (error.message.includes('ENOTFOUND')) {
      console.log('💡 This usually means the hostname cannot be resolved');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('💡 This usually means the connection was refused');
    } else if (error.message.includes('authentication')) {
      console.log('💡 This usually means username/password is incorrect');
    } else if (error.message.includes('network')) {
      console.log('💡 This usually means a network connectivity issue');
    }
    
  } finally {
    await client.close();
    console.log('🔌 Connection closed');
  }
}

testMongoDBConnection();
