import { createServerComponentClient } from '../../../lib/supabase'
import { NextResponse } from 'next/server'

// GET - Fetch all meal plans for the authenticated user
export async function GET(request) {
  try {
    // Get user from request headers
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({
        success: false,
        error: 'No authorization token provided'
      }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const supabase = createServerComponentClient()
    
    // Verify the user token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return NextResponse.json({
        success: false,
        error: 'Invalid or expired token'
      }, { status: 401 })
    }

    // Fetch meal plans for the user
    const { data: mealPlans, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch meal plans',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      mealPlans: mealPlans || []
    })

  } catch (error) {
    console.error('Error fetching meal plans:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// POST - Create a new meal plan (this would be used for manual creation, not Spoonacular generation)
export async function POST(request) {
  try {
    const { name, description, preferences } = await request.json()

    // Validate input
    if (!name || !preferences) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: name, preferences'
      }, { status: 400 })
    }

    // Get user from request headers
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({
        success: false,
        error: 'No authorization token provided'
      }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const supabase = createServerComponentClient()
    
    // Verify the user token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    
    if (authError || !user) {
      return NextResponse.json({
        success: false,
        error: 'Invalid or expired token'
      }, { status: 401 })
    }

    // Create meal plan data
    const mealPlanData = {
      user_id: user.id,
      preferences: preferences,
      plan: {
        name: name,
        description: description || '',
        timeFrame: preferences.timeFrame || 'week',
        servings: preferences.servings || 2,
        targetCalories: preferences.targetCalories || 2000
      }
    }

    // Insert into database
    const { data: savedPlan, error: dbError } = await supabase
      .from('meal_plans')
      .insert([mealPlanData])
      .select()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({
        success: false,
        error: 'Failed to create meal plan',
        details: dbError.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Meal plan created successfully',
      mealPlan: savedPlan[0]
    })

  } catch (error) {
    console.error('Error creating meal plan:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
} 