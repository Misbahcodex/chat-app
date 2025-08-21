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
  console.error('MONGODB_URI not found in .env.local file');
  process.exit(1);
}

async function checkDatabase() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db();
    
    // List all collections
    const collections = await db.listCollections().toArray();
    console.log('\n=== CURRENT COLLECTIONS ===');
    console.log(collections.map(c => c.name));
    
    // Check each collection for data
    for (const collection of collections) {
      console.log(`\n=== COLLECTION: ${collection.name} ===`);
      const count = await db.collection(collection.name).countDocuments();
      console.log(`Total documents: ${count}`);
      
      if (count > 0) {
        // Show first few documents
        const docs = await db.collection(collection.name).find({}).limit(3).toArray();
        console.log('Sample documents:');
        docs.forEach((doc, index) => {
          console.log(`\nDocument ${index + 1}:`);
          console.log(JSON.stringify(doc, null, 2));
        });
      }
    }
    
  } catch (error) {
    console.error('Error checking database:', error);
  } finally {
    await client.close();
    console.log('\nDisconnected from MongoDB');
  }
}

checkDatabase();
