import { createServerComponentClient } from '../../../../lib/supabase'
import { NextResponse } from 'next/server'

// Cost-effective grocery list generation using actual recipe ingredients
export async function POST(request) {
  try {
    console.log('Grocery list generation started')
    
    const requestBody = await request.json()
    console.log('Request body:', requestBody)
    
    const { mealPlanId, includeAllMeals = true, selectedDays = [] } = requestBody

    // Get user from request headers
    const authHeader = request.headers.get('authorization')
    console.log('Auth header present:', !!authHeader)
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('No valid authorization header')
      return NextResponse.json({
        success: false,
        error: 'No authorization token provided'
      }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const supabase = createServerComponentClient()
    
    // Verify the user token
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    console.log('Auth result:', { user: !!user, error: authError?.message })
    
    if (authError || !user) {
      console.log('Auth failed:', authError?.message)
      return NextResponse.json({
        success: false,
        error: 'Invalid or expired token'
      }, { status: 401 })
    }

    // Fetch the meal plan
    console.log('Fetching meal plan:', mealPlanId, 'for user:', user.id)
    
    const { data: mealPlan, error: mealPlanError } = await supabase
      .from('meal_plans')
      .select('*')
      .eq('id', mealPlanId)
      .eq('user_id', user.id)
      .single()

    console.log('Meal plan fetch result:', { 
      found: !!mealPlan, 
      error: mealPlanError?.message,
      planName: mealPlan?.plan?.name 
    })

    if (mealPlanError || !mealPlan) {
      console.log('Meal plan not found:', mealPlanError?.message)
      return NextResponse.json({
        success: false,
        error: 'Meal plan not found'
      }, { status: 404 })
    }

    // Generate grocery list from actual recipe ingredients
    console.log('Generating grocery items from recipe ingredients...')
    const groceryItems = await generateGroceryListFromRecipeIngredients(mealPlan, includeAllMeals, selectedDays)
    console.log('Generated grocery items count:', groceryItems.length)

    // Create grocery list name
    const listName = `${mealPlan.plan.name} - Grocery List`

    // Save to database with all required columns
    const groceryListData = {
      user_id: user.id,
      name: listName,
      items: groceryItems,
      plan_id: mealPlanId,
      is_active: true
    }

    console.log('Saving grocery list to database:', {
      name: listName,
      itemCount: groceryItems.length,
      userId: user.id
    })

    const { data: savedList, error: dbError } = await supabase
      .from('grocery_lists')
      .insert([groceryListData])
      .select()

    console.log('Database save result:', { 
      success: !dbError, 
      error: dbError?.message,
      savedCount: savedList?.length 
    })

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
      message: 'Grocery list generated successfully',
      groceryList: savedList[0],
      itemCount: groceryItems.length
    })

  } catch (error) {
    console.error('Error generating grocery list:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// Extract actual recipe ingredients from stored Spoonacular data
async function generateGroceryListFromRecipeIngredients(mealPlan, includeAllMeals, selectedDays) {
  const items = []
  const itemMap = new Map() // To avoid duplicates and merge quantities

  // Get meals from the meal plan
  const meals = extractMealsFromPlan(mealPlan, includeAllMeals, selectedDays)
  console.log(`Extracted ${meals.length} meals for grocery list generation`)

  // Process each meal to extract ingredients
  for (const meal of meals) {
    console.log(`Processing meal: ${meal.title} (ID: ${meal.id})`)
    
    const mealIngredients = await extractIngredientsFromMeal(meal, mealPlan.preferences)
    console.log(`Found ${mealIngredients.length} ingredients for ${meal.title}`)
    
    // Merge ingredients with existing ones
    mealIngredients.forEach(ingredient => {
      const key = ingredient.name.toLowerCase().trim()
      if (itemMap.has(key)) {
        // Merge quantities if item already exists
        const existing = itemMap.get(key)
        existing.quantity = `${parseFloat(existing.quantity) + parseFloat(ingredient.quantity)}`
        existing.meals.push(meal.title)
      } else {
        itemMap.set(key, {
          ...ingredient,
          meals: [meal.title]
        })
      }
    })
  }

  // Convert map to array and sort by category
  const groceryItems = Array.from(itemMap.values()).map(item => ({
    id: Math.random().toString(36).substr(2, 9),
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    category: item.category,
    checked: false,
    meals: item.meals,
    notes: item.notes || ''
  }))

  // Sort by category
  const categoryOrder = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Pantry', 'Spices & Herbs', 'Other']
  groceryItems.sort((a, b) => {
    const aIndex = categoryOrder.indexOf(a.category)
    const bIndex = categoryOrder.indexOf(b.category)
    return aIndex - bIndex
  })

  return groceryItems
}

// Extract meals from meal plan data
function extractMealsFromPlan(mealPlan, includeAllMeals, selectedDays) {
  const meals = []
  const spoonacularData = mealPlan.plan.spoonacularData

  if (mealPlan.preferences.timeFrame === 'day') {
    // Single day plan
    if (spoonacularData.meals) {
      meals.push(...spoonacularData.meals)
    }
  } else {
    // Week plan
    if (spoonacularData.week) {
      const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      
      dayNames.forEach((day, dayIndex) => {
        if (includeAllMeals || selectedDays.includes(dayIndex)) {
          if (spoonacularData.week[day] && spoonacularData.week[day].meals) {
            meals.push(...spoonacularData.week[day].meals)
          }
        }
      })
    }
  }

  return meals
}

// Extract ingredients from a single meal using stored recipe data or API fallback
async function extractIngredientsFromMeal(meal, preferences) {
  const ingredients = []
  const servings = meal.adjustedServings || meal.servings || preferences.servings || 2
  const servingMultiplier = servings / (meal.originalServings || meal.servings || servings)

  // First, try to extract from stored recipe data
  if (meal.extendedIngredients) {
    console.log(`Using stored ingredients for ${meal.title}`)
    meal.extendedIngredients.forEach(ingredient => {
      const adjustedAmount = (ingredient.amount || 0) * servingMultiplier
      ingredients.push({
        name: ingredient.name,
        quantity: adjustedAmount.toFixed(2),
        unit: ingredient.unit || 'unit',
        category: categorizeIngredient(ingredient.name),
        notes: ingredient.original || ''
      })
    })
    return ingredients
  }

  // If no stored ingredients, try to fetch from Spoonacular API (cost-effective)
  if (meal.id) {
    console.log(`Fetching ingredients from Spoonacular API for recipe ${meal.id}`)
    try {
      const recipeData = await fetchRecipeIngredients(meal.id)
      if (recipeData && recipeData.extendedIngredients) {
        recipeData.extendedIngredients.forEach(ingredient => {
          const adjustedAmount = (ingredient.amount || 0) * servingMultiplier
          ingredients.push({
            name: ingredient.name,
            quantity: adjustedAmount.toFixed(2),
            unit: ingredient.unit || 'unit',
            category: categorizeIngredient(ingredient.name),
            notes: ingredient.original || ''
          })
        })
        return ingredients
      }
    } catch (error) {
      console.log(`Failed to fetch ingredients for recipe ${meal.id}:`, error.message)
    }
  }

  // Fallback to basic ingredient generation based on meal title
  console.log(`Using fallback ingredient generation for ${meal.title}`)
  return generateBasicGroceryItems(meal, preferences)
}

// Fetch recipe ingredients from Spoonacular API (cost-effective)
async function fetchRecipeIngredients(recipeId) {
  const url = `https://api.spoonacular.com/recipes/${recipeId}/information?apiKey=${process.env.SPOONACULAR_API_KEY}`
  
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`)
  }
  
  return await response.json()
}

// Categorize ingredients based on name
function categorizeIngredient(ingredientName) {
  const name = ingredientName.toLowerCase()
  
  // Produce
  if (name.includes('tomato') || name.includes('onion') || name.includes('garlic') || 
      name.includes('lettuce') || name.includes('spinach') || name.includes('kale') ||
      name.includes('carrot') || name.includes('bell pepper') || name.includes('cucumber') ||
      name.includes('mushroom') || name.includes('potato') || name.includes('sweet potato') ||
      name.includes('broccoli') || name.includes('cauliflower') || name.includes('zucchini') ||
      name.includes('eggplant') || name.includes('avocado') || name.includes('lemon') ||
      name.includes('lime') || name.includes('apple') || name.includes('banana') ||
      name.includes('strawberry') || name.includes('blueberry') || name.includes('orange')) {
    return 'Produce'
  }
  
  // Meat & Seafood
  if (name.includes('chicken') || name.includes('beef') || name.includes('pork') ||
      name.includes('salmon') || name.includes('tuna') || name.includes('shrimp') ||
      name.includes('turkey') || name.includes('lamb') || name.includes('fish') ||
      name.includes('bacon') || name.includes('ham') || name.includes('sausage')) {
    return 'Meat & Seafood'
  }
  
  // Dairy & Eggs
  if (name.includes('milk') || name.includes('cheese') || name.includes('yogurt') ||
      name.includes('cream') || name.includes('butter') || name.includes('egg') ||
      name.includes('sour cream') || name.includes('cottage cheese') || name.includes('parmesan')) {
    return 'Dairy & Eggs'
  }
  
  // Spices & Herbs
  if (name.includes('salt') || name.includes('pepper') || name.includes('oregano') ||
      name.includes('basil') || name.includes('thyme') || name.includes('rosemary') ||
      name.includes('cumin') || name.includes('paprika') || name.includes('cinnamon') ||
      name.includes('nutmeg') || name.includes('ginger') || name.includes('garlic powder') ||
      name.includes('onion powder') || name.includes('chili powder') || name.includes('cayenne')) {
    return 'Spices & Herbs'
  }
  
  // Default to Pantry
  return 'Pantry'
}

// Fallback function for basic ingredient generation (kept for compatibility)
function generateBasicGroceryItems(meal, preferences) {
  const items = []
  const title = meal.title.toLowerCase()
  const servings = meal.adjustedServings || meal.servings || preferences.servings || 2

  // Common ingredients based on meal titles and diet preferences
  const commonIngredients = {
    'quinoa': { name: 'Quinoa', quantity: servings * 0.5, unit: 'cups', category: 'Pantry' },
    'rice': { name: 'Rice', quantity: servings * 0.75, unit: 'cups', category: 'Pantry' },
    'pasta': { name: 'Pasta', quantity: servings * 2, unit: 'oz', category: 'Pantry' },
    'chicken': { name: 'Chicken Breast', quantity: servings * 4, unit: 'oz', category: 'Meat & Seafood' },
    'salmon': { name: 'Salmon', quantity: servings * 4, unit: 'oz', category: 'Meat & Seafood' },
    'eggs': { name: 'Eggs', quantity: servings * 1, unit: 'each', category: 'Dairy & Eggs' },
    'milk': { name: 'Milk', quantity: servings * 0.5, unit: 'cups', category: 'Dairy & Eggs' },
    'cheese': { name: 'Cheese', quantity: servings * 1, unit: 'oz', category: 'Dairy & Eggs' },
    'tomatoes': { name: 'Tomatoes', quantity: servings * 0.5, unit: 'each', category: 'Produce' },
    'onions': { name: 'Onions', quantity: servings * 0.25, unit: 'each', category: 'Produce' },
    'garlic': { name: 'Garlic', quantity: servings * 1, unit: 'cloves', category: 'Produce' },
    'olive oil': { name: 'Olive Oil', quantity: servings * 1, unit: 'tbsp', category: 'Pantry' },
    'salt': { name: 'Salt', quantity: 1, unit: 'tsp', category: 'Spices & Herbs' },
    'pepper': { name: 'Black Pepper', quantity: 1, unit: 'tsp', category: 'Spices & Herbs' }
  }

  // Add ingredients based on meal title keywords
  Object.keys(commonIngredients).forEach(keyword => {
    if (title.includes(keyword)) {
      items.push(commonIngredients[keyword])
    }
  })

  // Add basic staples that are commonly needed
  items.push(
    { name: 'Olive Oil', quantity: 2, unit: 'tbsp', category: 'Pantry' },
    { name: 'Salt', quantity: 1, unit: 'tsp', category: 'Spices & Herbs' },
    { name: 'Black Pepper', quantity: 1, unit: 'tsp', category: 'Spices & Herbs' }
  )

  return items
} 