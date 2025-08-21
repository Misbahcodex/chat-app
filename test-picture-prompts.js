const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI);

// Import the StoryScript model
const StoryScript = require('./src/models/StoryScript').default;

async function checkPicturePrompts() {
  try {
    console.log('🔍 Checking for StoryScript documents with imagePrompts...');
    
    // Find all StoryScript documents that have imagePrompts
    const scriptsWithPrompts = await StoryScript.find({
      'imagePrompts.0': { $exists: true }
    });
    
    console.log(`📊 Found ${scriptsWithPrompts.length} StoryScript documents with imagePrompts`);
    
    if (scriptsWithPrompts.length > 0) {
      console.log('\n📝 Sample documents:');
      scriptsWithPrompts.slice(0, 3).forEach((script, index) => {
        console.log(`\n--- Document ${index + 1} ---`);
        console.log(`ID: ${script._id}`);
        console.log(`Heading: ${script.headingName}`);
        console.log(`Image Prompts Count: ${script.imagePrompts.length}`);
        console.log(`Image Prompts:`, JSON.stringify(script.imagePrompts, null, 2));
      });
    } else {
      console.log('❌ No StoryScript documents found with imagePrompts');
      
      // Check total StoryScript count
      const totalScripts = await StoryScript.countDocuments();
      console.log(`📊 Total StoryScript documents in database: ${totalScripts}`);
      
      // Check a few random scripts to see their structure
      const sampleScripts = await StoryScript.find().limit(3);
      console.log('\n📝 Sample StoryScript documents:');
      sampleScripts.forEach((script, index) => {
        console.log(`\n--- Document ${index + 1} ---`);
        console.log(`ID: ${script._id}`);
        console.log(`Heading: ${script.headingName}`);
        console.log(`Has imagePrompts field: ${script.imagePrompts ? 'YES' : 'NO'}`);
        console.log(`imagePrompts value:`, script.imagePrompts);
      });
    }
    
  } catch (error) {
    console.error('❌ Error checking picture prompts:', error);
  } finally {
    mongoose.disconnect();
  }
}

checkPicturePrompts();

