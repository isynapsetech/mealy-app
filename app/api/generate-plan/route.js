import { createServerComponentClient } from '../../../lib/supabase'
import { NextResponse } from 'next/server'

// New endpoint to regenerate specific meals or days
export async function PUT(request) {
  try {
    const { action, mealPlanId, dayIndex, mealIndex, userPreferences } = await request.json()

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

    if (action === 'regenerateMeal') {
      // Try to find an alternative meal from existing data first (no API call)
      const { data: mealPlan, error: fetchError } = await supabase
        .from('meal_plans')
        .select('*')
        .eq('id', mealPlanId)
        .eq('user_id', user.id)
        .single()

      if (fetchError) {
        return NextResponse.json({
          success: false,
          error: 'Meal plan not found'
        }, { status: 404 })
      }

      const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      const dayKey = dayNames[dayIndex]
      
      if (mealPlan.plan.spoonacularData.week[dayKey]) {
        // Try to find an alternative meal from the same meal plan first
        let newMeal = null
        
        // Look for a different meal of the same type from other days
        const currentMeal = mealPlan.plan.spoonacularData.week[dayKey].meals[mealIndex]
        const mealType = mealIndex // 0=breakfast, 1=lunch, 2=dinner
        
        // Search through all days for a different meal of the same type
        for (let searchDayIndex = 0; searchDayIndex < dayNames.length; searchDayIndex++) {
          const searchDayKey = dayNames[searchDayIndex]
          if (searchDayKey !== dayKey && mealPlan.plan.spoonacularData.week[searchDayKey]) {
            const searchMeal = mealPlan.plan.spoonacularData.week[searchDayKey].meals[mealIndex]
            if (searchMeal && searchMeal.id !== currentMeal.id) {
              newMeal = {
                ...searchMeal,
                adjustedServings: userPreferences.servings,
                originalServings: searchMeal.servings,
                servingMultiplier: userPreferences.servings / searchMeal.servings
              }
              break
            }
          }
        }
        
        // If no alternative found in existing data, only then make an API call
        if (!newMeal) {
          try {
            newMeal = await generateSingleMeal(userPreferences)
          } catch (error) {
            return NextResponse.json({
              success: false,
              error: 'Failed to generate new meal',
              details: error.message
            }, { status: 500 })
          }
        }
        
        // Update the specific meal in the database
        mealPlan.plan.spoonacularData.week[dayKey].meals[mealIndex] = newMeal
        
        const { error: updateError } = await supabase
          .from('meal_plans')
          .update({ plan: mealPlan.plan })
          .eq('id', mealPlanId)
          .eq('user_id', user.id)

        if (updateError) {
          return NextResponse.json({
            success: false,
            error: 'Failed to update meal plan'
          }, { status: 500 })
        }

        return NextResponse.json({
          success: true,
          message: 'Meal regenerated successfully',
          newMeal: newMeal
        })
      }
    }

    return NextResponse.json({
      success: false,
      error: 'Invalid action'
    }, { status: 400 })

  } catch (error) {
    console.error('Error regenerating meal:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
}

// Cost-effective function to generate a single meal (only used for meal replacement)
async function generateSingleMeal(userPreferences) {
  const { diet, targetCalories, servings, exclude } = userPreferences
  
  // Use the recipe search API to get a random recipe
  const baseUrl = 'https://api.spoonacular.com/recipes/complexSearch'
  const params = new URLSearchParams({
    query: diet,
    maxCalories: Math.round(targetCalories / 3), // Approximate calories per meal
    diet: diet,
    number: 1,
    addRecipeInformation: true,
    apiKey: process.env.SPOONACULAR_API_KEY
  })

  if (exclude) {
    params.append('excludeIngredients', exclude)
  }

  const response = await fetch(`${baseUrl}?${params.toString()}`)
  
  if (!response.ok) {
    throw new Error(`Spoonacular API error: ${response.status}`)
  }
  
  const data = await response.json()
  
  if (data.results && data.results.length > 0) {
    const recipe = data.results[0]
    return {
      id: recipe.id,
      title: recipe.title,
      image: recipe.image,
      servings: servings,
      adjustedServings: servings,
      originalServings: recipe.servings || servings,
      servingMultiplier: servings / (recipe.servings || servings),
      readyInMinutes: recipe.readyInMinutes || 30,
      sourceUrl: recipe.sourceUrl,
      nutrition: recipe.nutrition
    }
  }
  
  throw new Error('No recipes found')
}

// Fetch full recipe information including ingredients from Spoonacular
async function fetchFullRecipeInformation(recipeId) {
  try {
    const url = `https://api.spoonacular.com/recipes/${recipeId}/information?apiKey=${process.env.SPOONACULAR_API_KEY}`
    const response = await fetch(url)
    
    if (!response.ok) {
      console.log(`Failed to fetch recipe ${recipeId}: ${response.status}`)
      return {}
    }
    
    const recipeData = await response.json()
    return {
      extendedIngredients: recipeData.extendedIngredients || [],
      instructions: recipeData.instructions || '',
      readyInMinutes: recipeData.readyInMinutes || 30,
      servings: recipeData.servings || 2,
      image: recipeData.image || '',
      sourceUrl: recipeData.sourceUrl || '',
      nutrition: recipeData.nutrition || {}
    }
  } catch (error) {
    console.log(`Error fetching recipe ${recipeId}:`, error.message)
    return {}
  }
}

// Cost-effective function to process meal plan data for better variety and serving control
async function processMealPlanData(spoonacularData, userPreferences) {
  const { servings, timeFrame } = userPreferences
  
  if (timeFrame === 'day') {
    // For single day plans, fetch full recipe information including ingredients
    const processedMeals = await Promise.all(
      spoonacularData.meals?.map(async meal => {
        const fullRecipe = await fetchFullRecipeInformation(meal.id)
        return {
          ...meal,
          ...fullRecipe,
          adjustedServings: servings,
          originalServings: meal.servings,
          servingMultiplier: servings / meal.servings
        }
      }) || []
    )
    
    return {
      ...spoonacularData,
      meals: processedMeals
    }
  }
  
  // For week plans, intelligently redistribute meals for better variety
  if (spoonacularData.week) {
    const processedWeek = {}
    const allMeals = []
    const mealTypeMap = {
      0: 'breakfast',
      1: 'lunch', 
      2: 'dinner'
    }
    
    // Collect all meals and categorize them by type
    const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    const mealsByType = { breakfast: [], lunch: [], dinner: [] }
    
    dayNames.forEach(day => {
      if (spoonacularData.week[day]) {
        const dayMeals = spoonacularData.week[day].meals || []
        dayMeals.forEach((meal, index) => {
          const mealType = mealTypeMap[index] || 'dinner'
          if (!mealsByType[mealType].find(m => m.id === meal.id)) {
            mealsByType[mealType].push(meal)
          }
          allMeals.push(meal)
        })
      }
    })
    
    // Redistribute meals to minimize repetition and fetch full recipe information
    for (const day of dayNames) {
      if (spoonacularData.week[day]) {
        const originalMeals = spoonacularData.week[day].meals || []
        const processedMeals = []
        
        for (let mealIndex = 0; mealIndex < originalMeals.length; mealIndex++) {
          const meal = originalMeals[mealIndex]
          const mealType = mealTypeMap[mealIndex] || 'dinner'
          let selectedMeal = meal
          
          // If we have multiple options for this meal type, try to use a different one
          if (mealsByType[mealType].length > 1) {
            // Use a different meal for each day to avoid repetition
            const alternativeIndex = dayIndex % mealsByType[mealType].length
            const alternativeMeal = mealsByType[mealType][alternativeIndex]
            
            if (alternativeMeal && alternativeMeal.id !== meal.id) {
              selectedMeal = alternativeMeal
            }
          }
          
          // Fetch full recipe information including ingredients
          const fullRecipe = await fetchFullRecipeInformation(selectedMeal.id)
          
          // Adjust serving size and add full recipe data
          const adjustedMeal = {
            ...selectedMeal,
            ...fullRecipe,
            adjustedServings: servings,
            originalServings: selectedMeal.servings,
            servingMultiplier: servings / selectedMeal.servings
          }
          
          processedMeals.push(adjustedMeal)
        }
        
        processedWeek[day] = {
          ...spoonacularData.week[day],
          meals: processedMeals
        }
      }
    }
    
    return {
      ...spoonacularData,
      week: processedWeek
    }
  }
  
  return spoonacularData
}

export async function POST(request) {
  try {
    const { diet, timeFrame, targetCalories, servings, exclude } = await request.json()

    // Validate input
    if (!diet || !timeFrame || !targetCalories || !servings) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: diet, timeFrame, targetCalories, servings'
      }, { status: 400 })
    }

    // Build Spoonacular API URL
    const baseUrl = 'https://api.spoonacular.com/mealplanner/generate'
    const params = new URLSearchParams({
      timeFrame: timeFrame,
      targetCalories: targetCalories,
      diet: diet,
      apiKey: process.env.SPOONACULAR_API_KEY
    })

    if (exclude) {
      params.append('exclude', exclude)
    }

    const spoonacularUrl = `${baseUrl}?${params.toString()}`
    console.log('Calling Spoonacular API:', spoonacularUrl)

    // Call Spoonacular API
    const spoonacularResponse = await fetch(spoonacularUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!spoonacularResponse.ok) {
      const errorText = await spoonacularResponse.text()
      console.error('Spoonacular API error:', errorText)
      return NextResponse.json({
        success: false,
        error: 'Failed to generate meal plan from Spoonacular',
        details: errorText
      }, { status: 500 })
    }

    // Get the Spoonacular response and process it for better variety and serving control
    const spoonacularData = await spoonacularResponse.json()
    console.log('Spoonacular response received')
    
    // Process the data with smart variety enhancement and serving adjustments
    const processedData = await processMealPlanData(spoonacularData, {
      servings,
      timeFrame
    })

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

    const userId = user.id

    // Prepare meal plan data for database
    const mealPlanData = {
      user_id: userId,
      preferences: {
        diet: diet,
        timeFrame: timeFrame,
        targetCalories: targetCalories,
        servings: servings,
        exclude: exclude || ''
      },
      plan: {
        name: `${diet.charAt(0).toUpperCase() + diet.slice(1)} ${timeFrame === 'day' ? '1-Day' : '7-Day'} Plan`,
        description: `A ${timeFrame === 'day' ? '1-day' : '7-day'} meal plan with ${diet} diet for ${servings} servings at ${targetCalories} calories/day`,
        timeFrame: timeFrame,
        servings: servings,
        targetCalories: targetCalories,
        spoonacularData: processedData // Store the processed data instead of raw
      }
    }

    // Store in database
    const { data: savedPlan, error: dbError } = await supabase
      .from('meal_plans')
      .insert([mealPlanData])
      .select()

    if (dbError) {
      console.error('Database error:', dbError)
      return NextResponse.json({
        success: false,
        error: 'Failed to save meal plan to database',
        details: dbError.message
      }, { status: 500 })
    }

    console.log('Meal plan saved to database:', savedPlan[0].id)

    // Return the generated plan
    return NextResponse.json({
      success: true,
      message: 'Meal plan generated successfully',
      planId: savedPlan[0].id,
      plan: {
        id: savedPlan[0].id,
        name: mealPlanData.plan.name,
        description: mealPlanData.plan.description,
        preferences: mealPlanData.preferences,
        meals: processedData.meals || [],
        nutrients: processedData.nutrients || {},
        week: processedData.week || {}
      }
    })

  } catch (error) {
    console.error('Error generating meal plan:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      details: error.message
    }, { status: 500 })
  }
} 