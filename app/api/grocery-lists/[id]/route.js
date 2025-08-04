import { createServerComponentClient } from '../../../../lib/supabase'
import { NextResponse } from 'next/server'

// GET - Fetch a specific grocery list by ID
export async function GET(request, { params }) {
  try {
    const { id } = params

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

    // Fetch the grocery list
    const { data: groceryList, error } = await supabase
      .from('grocery_lists')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to fetch grocery list',
        details: error.message
      }, { status: 500 })
    }

    if (!groceryList) {
      return NextResponse.json({
        success: false,
        error: 'Grocery list not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      groceryList: groceryList
    })

  } catch (error) {
    console.error('Error fetching grocery list:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// PUT - Update a grocery list
export async function PUT(request, { params }) {
  try {
    const { id } = params
    const updateData = await request.json()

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

    // Update the grocery list
    const { data: updatedList, error } = await supabase
      .from('grocery_lists')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to update grocery list',
        details: error.message
      }, { status: 500 })
    }

    if (!updatedList) {
      return NextResponse.json({
        success: false,
        error: 'Grocery list not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      groceryList: updatedList
    })

  } catch (error) {
    console.error('Error updating grocery list:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// DELETE - Delete a grocery list
export async function DELETE(request, { params }) {
  try {
    const { id } = params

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

    // Delete the grocery list
    const { error } = await supabase
      .from('grocery_lists')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to delete grocery list',
        details: error.message
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Grocery list deleted successfully'
    })

  } catch (error) {
    console.error('Error deleting grocery list:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
} 