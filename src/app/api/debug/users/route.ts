import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Get all users (for debugging only - remove in production)
    const users = await User.find({}).select('email name createdAt');
    
    return NextResponse.json({
      success: true,
      data: {
        users: users,
        count: users.length
      }
    });
  } catch (error) {
    console.error('Debug users error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}
