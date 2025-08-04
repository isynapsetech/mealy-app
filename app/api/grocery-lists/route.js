import { createServerComponentClient } from '../../../lib/supabase'
import { NextResponse } from 'next/server'

// GET - Fetch all grocery lists for the authenticated user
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

    // Fetch grocery lists for the user
    const { data: groceryLists, error } = await supabase
      .from('grocery_lists')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch grocery lists',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      groceryLists: groceryLists || []
    })

  } catch (error) {
    console.error('Error fetching grocery lists:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// POST - Create a new grocery list
export async function POST(request) {
  try {
    const { name, description, items, mealPlanId } = await request.json()

    // Validate input
    if (!name) {
      return NextResponse.json({
        success: false,
        error: 'Missing required field: name'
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

    // Create grocery list data
    const groceryListData = {
      user_id: user.id,
      name: name,
      description: description || '',
      items: items || [],
      meal_plan_id: mealPlanId || null,
      is_active: true
    }

    // Insert into database
    const { data: savedList, error: dbError } = await supabase
      .from('grocery_lists')
      .insert([groceryListData])
      .select()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({
        success: false,
        error: 'Failed to create grocery list',
        details: dbError.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Grocery list created successfully',
      groceryList: savedList[0]
    })

  } catch (error) {
    console.error('Error creating grocery list:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
} 