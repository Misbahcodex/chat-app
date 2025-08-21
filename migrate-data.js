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

// Get connection strings for both databases
const OLD_MONGODB_URI = envVars.MONGODB_URI.replace('/chatboat', '/test');
const NEW_MONGODB_URI = envVars.MONGODB_URI;

if (!OLD_MONGODB_URI || !NEW_MONGODB_URI) {
  console.error('❌ MONGODB_URI not found in .env.local file');
  process.exit(1);
}

console.log('🔍 Starting data migration from \'test\' to \'chatboat\'...');
console.log('📡 Old database:', OLD_MONGODB_URI.substring(0, 50) + '...');
console.log('📡 New database:', NEW_MONGODB_URI.substring(0, 50) + '...');

async function migrateData() {
  const oldClient = new MongoClient(OLD_MONGODB_URI);
  const newClient = new MongoClient(NEW_MONGODB_URI);
  
  try {
    // Connect to old database (test)
    console.log('🔄 Connecting to old database (test)...');
    await oldClient.connect();
    const oldDb = oldClient.db();
    console.log('✅ Connected to old database:', oldDb.databaseName);
    
    // Connect to new database (chatbot)
    console.log('🔄 Connecting to new database (chatboat)...');
    await newClient.connect();
    const newDb = newClient.db();
    console.log('✅ Connected to new database:', newDb.databaseName);
    
    // Get collections from old database
    const collections = await oldDb.listCollections().toArray();
    console.log('📁 Collections found in old database:', collections.map(c => c.name));
    
    // Migrate each collection
    for (const collection of collections) {
      const collectionName = collection.name;
      console.log(`🔄 Migrating collection: ${collectionName}`);
      
      // Get all documents from old collection
      const documents = await oldDb.collection(collectionName).find({}).toArray();
      console.log(`📊 Found ${documents.length} documents in ${collectionName}`);
      
      if (documents.length > 0) {
        // Insert documents into new collection
        const result = await newDb.collection(collectionName).insertMany(documents);
        console.log(`✅ ${collectionName} migrated successfully: ${result.insertedCount} documents`);
      } else {
        console.log(`ℹ️ ${collectionName} is empty, skipping...`);
      }
    }
    
    console.log('🎉 Migration completed successfully!');
    
    // Verify migration
    console.log('\n🔍 Verifying migration...');
    const newCollections = await newDb.listCollections().toArray();
    console.log('�� Collections in new database:', newCollections.map(c => c.name));
    
    for (const collection of newCollections) {
      const count = await newDb.collection(collection.name).countDocuments();
      console.log(`📈 Documents in ${collection.name}: ${count}`);
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    
    if (error.message.includes('ENOTFOUND')) {
      console.log('�� This usually means the hostname cannot be resolved');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.log('�� This usually means the connection was refused');
    } else if (error.message.includes('authentication')) {
      console.log('�� This usually means username/password is incorrect');
    } else if (error.message.includes('network')) {
      console.log('�� This usually means a network connectivity issue');
    }
    
  } finally {
    await oldClient.close();
    await newClient.close();
    console.log('�� Connections closed');
  }
}

migrateData();