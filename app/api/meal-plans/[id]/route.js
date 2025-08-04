import { createServerComponentClient } from '../../../../lib/supabase'
import { NextResponse } from 'next/server'

// GET - Fetch a specific meal plan by ID
export async function GET(request, { params }) {
  try {
    const { id } = await params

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

    // Fetch the specific meal plan
    const { data: mealPlan, error } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Meal plan not found',
        details: error.message
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      mealPlan: mealPlan
    })

  } catch (error) {
    console.error('Error fetching meal plan:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// PUT - Update a meal plan
export async function PUT(request, { params }) {
  try {
    const { id } = await params
    const { name, description, preferences, plan } = await request.json()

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

    // Prepare update data
    const updateData = {}
    if (name) updateData.plan = { ...updateData.plan, name }
    if (description) updateData.plan = { ...updateData.plan, description }
    if (preferences) updateData.preferences = preferences
    if (plan) updateData.plan = { ...updateData.plan, ...plan }

    // Update the meal plan
    const { data: updatedPlan, error } = await supabase
      .from('meal_plans')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to update meal plan',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Meal plan updated successfully',
      mealPlan: updatedPlan
    })

  } catch (error) {
    console.error('Error updating meal plan:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// DELETE - Delete a meal plan
export async function DELETE(request, { params }) {
  try {
    const { id } = await params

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

    // Delete the meal plan
    const { error } = await supabase
      .from('meal_plans')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to delete meal plan',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Meal plan deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting meal plan:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
} 