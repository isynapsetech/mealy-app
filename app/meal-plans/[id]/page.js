'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { 
  ChefHat, 
  Calendar, 
  Clock, 
  Users, 
  Target, 
  ShoppingCart,
  Plus,
  RefreshCw,
  Heart,
  Share2,
  Print,
  Eye
} from 'lucide-react'
import { fetchMealPlan, generateGroceryList } from '../../../lib/api'
import Header from '../../components/Header'
import { supabase } from '../../../lib/supabase-client'

export default function MealPlanDetailPage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mealPlan, setMealPlan] = useState(null)
  const [selectedDay, setSelectedDay] = useState(0)
  const [isCreatingGroceryList, setIsCreatingGroceryList] = useState(false)
  const params = useParams()
  const router = useRouter()

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()
        if (error || !user) {
          window.location.href = '/login'
          return
        }
        setUser(user)
        await fetchMealPlanData(params.id, user.id)
      } catch (error) {
        console.error('Error getting user:', error)
        window.location.href = '/login'
      }
    }

    getUser()
  }, [supabase, params.id])

  const fetchMealPlanData = async (planId, userId) => {
    try {
      const data = await fetchMealPlan(planId, supabase)
      console.log('Fetched meal plan data:', data)
      setMealPlan(data)
    } catch (error) {
      console.error('Error fetching meal plan:', error)
      alert('Meal plan not found')
      router.push('/dashboard')
    } finally {
      setLoading(false)
    }
  }

  const getMealsForDay = (dayIndex) => {
    // Check if we have the spoonacular data
    if (!mealPlan?.plan?.spoonacularData) {
      console.log('No spoonacular data found:', mealPlan?.plan)
      return []
    }
    
    const spoonacularData = mealPlan.plan.spoonacularData
    
    // For day-based plans, return all meals
    if (mealPlan.preferences?.timeFrame === 'day') {
      const meals = spoonacularData.meals || []
      // Map meals to their types based on position (0=breakfast, 1=lunch, 2=dinner)
      return meals.map((meal, index) => ({
        ...meal,
        slot: ['breakfast', 'lunch', 'dinner'][index] || 'snack'
      }))
    }
    
    // For week-based plans, check if we have week data
    if (spoonacularData.week) {
      const weekData = spoonacularData.week
      
      // Map day index to the correct day name in chronological order
      const dayNames = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
      const dayKey = dayNames[dayIndex]
      
      if (!dayKey || !weekData[dayKey]) {
        console.log(`No data found for day ${dayIndex} (${dayKey})`)
        return []
      }
      
      const meals = weekData[dayKey].meals || []
      console.log(`Found ${meals.length} meals for ${dayKey}:`, meals.map(m => m.title))
      
      // Map meals to their types based on position (0=breakfast, 1=lunch, 2=dinner)
      return meals.map((meal, index) => ({
        ...meal,
        slot: ['breakfast', 'lunch', 'dinner'][index] || 'snack'
      }))
    }
    
    // Fallback: if no week structure, return all meals for the first day
    if (dayIndex === 0) {
      const meals = spoonacularData.meals || []
      return meals.map((meal, index) => ({
        ...meal,
        slot: ['breakfast', 'lunch', 'dinner'][index] || 'snack'
      }))
    }
    
    return []
  }

  const getDayName = (dayIndex) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    return days[dayIndex] || `Day ${dayIndex + 1}`
  }

  const getMealTypeName = (mealType) => {
    const types = {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snack: 'Snack'
    }
    return types[mealType] || mealType
  }

  const handleViewRecipe = (meal) => {
    // TODO: Implement recipe view
    console.log('View recipe for:', meal.title)
    alert(`Viewing recipe for ${meal.title}`)
  }

  const handleReplaceMeal = (mealType) => {
    // TODO: Implement meal replacement
    console.log('Replace meal for:', mealType)
    alert(`Replace ${mealType} meal`)
  }

  const handleAddMeal = (mealType) => {
    // TODO: Implement add meal
    console.log('Add meal for:', mealType)
    alert(`Add ${mealType} meal`)
  }

  const handleCreateGroceryList = async () => {
    try {
      console.log('Creating grocery list for meal plan:', params.id)
      
      const groceryList = await generateGroceryList(params.id, {
        includeAllMeals: true,
        selectedDays: []
      }, supabase)
      
      console.log('Grocery list created:', groceryList)
      alert(`Grocery list created successfully! ${groceryList.items?.length || 0} items added.`)
      
      // Optionally redirect to grocery list page
      // router.push(`/grocery-lists/${groceryList.id}`)
      
    } catch (error) {
      console.error('Error creating grocery list:', error)
      alert('Failed to create grocery list: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading meal plan...</p>
        </div>
      </div>
    )
  }

  if (!mealPlan) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Meal plan not found</p>
        </div>
      </div>
    )
  }

  const meals = getMealsForDay(selectedDay)
  const mealTypes = ['breakfast', 'lunch', 'dinner']
  
  // Debug: Log the meals for the selected day
  console.log('Meals for day', selectedDay, ':', meals)

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50">
      <Header user={user} currentPage="meal-plans" />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Your Meal Plan</h1>
          <p className="text-gray-600 text-lg">
            Here's your personalized meal plan for the week. You can view recipes, replace meals, or add new ones.
          </p>
        </div>

        {/* Plan Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="flex items-center space-x-2">
              <Calendar className="w-5 h-5 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Duration</span>
            </div>
            <p className="text-lg font-bold text-gray-900 mt-1">
              {mealPlan.preferences?.timeFrame === 'day' ? '1 Day' : '7 Days'}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="flex items-center space-x-2">
              <Target className="w-5 h-5 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Calories</span>
            </div>
            <p className="text-lg font-bold text-gray-900 mt-1">
              {mealPlan.preferences?.targetCalories || 2000}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Servings</span>
            </div>
            <p className="text-lg font-bold text-gray-900 mt-1">
              {mealPlan.preferences?.servings || 2}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 shadow-sm">
            <div className="flex items-center space-x-2">
              <ChefHat className="w-5 h-5 text-emerald-600" />
              <span className="text-sm font-medium text-gray-700">Diet</span>
            </div>
            <p className="text-lg font-bold text-gray-900 mt-1 capitalize">
              {mealPlan.preferences?.diet || 'Balanced'}
            </p>
          </div>
        </div>

        {/* Day Navigation */}
        {mealPlan.preferences?.timeFrame !== 'day' && (
          <div className="mb-8">
            <div className="flex space-x-1 bg-white rounded-lg p-1 shadow-sm">
              {Array.from({ length: 7 }, (_, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedDay(i)}
                  className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition-colors ${
                    selectedDay === i
                      ? 'bg-emerald-500 text-white'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  {getDayName(i)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Meals Section */}
        <div className="space-y-8">
          {mealTypes.map((mealType) => {
            // Find meal by slot (which we now add in getMealsForDay)
            const mealForType = meals.find(m => m.slot === mealType) || null
            
            return (
              <div key={mealType} className="bg-white rounded-xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {getMealTypeName(mealType)}
                  </h2>
                  <button
                    onClick={() => handleAddMeal(mealType)}
                    className="flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-sm font-medium">Add Meal</span>
                  </button>
                </div>

                {mealForType ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Meal Info */}
                    <div className="lg:col-span-2">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">
                        {mealForType.title}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {mealForType.title} - A delicious and nutritious meal.
                      </p>
                      
                      {/* Meal Stats */}
                      <div className="flex items-center space-x-6 text-sm text-gray-500 mb-4">
                        <div className="flex items-center space-x-1">
                          <Clock className="w-4 h-4" />
                          <span>{mealForType.readyInMinutes || 30} min</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Target className="w-4 h-4" />
                          <span>~{Math.round((mealForType.nutrition?.calories || 500) / (mealForType.adjustedServings || mealForType.servings || 1))} cal</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Users className="w-4 h-4" />
                          <span>
                            {mealForType.adjustedServings || mealForType.servings || mealPlan.preferences?.servings || 2} servings
                            {mealForType.originalServings && mealForType.originalServings !== mealForType.adjustedServings && (
                              <span className="text-xs text-gray-400 ml-1">
                                (adjusted from {mealForType.originalServings})
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex space-x-3">
                        <button
                          onClick={() => handleViewRecipe(mealForType)}
                          className="flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:shadow-lg transition-all"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Recipe →</span>
                        </button>
                      </div>
                    </div>

                    {/* Meal Image */}
                    <div className="relative">
                      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                        {mealForType.image ? (
                          <img
                            src={mealForType.image.startsWith('http') ? mealForType.image : `https://spoonacular.com/recipeImages/${mealForType.image}`}
                            alt={mealForType.title}
                            className="w-full h-full object-cover rounded-lg"
                            onError={(e) => {
                              e.target.style.display = 'none';
                              e.target.nextSibling.style.display = 'flex';
                            }}
                          />
                        ) : null}
                        <div className={`text-center text-gray-400 ${mealForType.image ? 'hidden' : 'flex'} flex-col items-center justify-center`}>
                          <ChefHat className="w-16 h-16 mx-auto mb-2" />
                          <p className="text-sm">{mealForType.title}</p>
                        </div>
                      </div>
                      
                      {/* Replace Button */}
                      <button
                        onClick={() => handleReplaceMeal(mealType)}
                        className="absolute bottom-2 right-2 bg-white hover:bg-gray-50 text-gray-700 px-3 py-1 rounded-lg text-sm font-medium transition-colors shadow-sm"
                      >
                        Replace
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Plus className="w-8 h-8 text-gray-400" />
                    </div>
                    <p className="text-gray-500 mb-4">No {mealType} planned for this day</p>
                    <button
                      onClick={() => handleAddMeal(mealType)}
                      className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:shadow-lg transition-all"
                    >
                      Add {getMealTypeName(mealType)}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Create Grocery List Button */}
        <div className="mt-12 text-center">
          <button
            onClick={handleCreateGroceryList}
            className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-lg transition-all flex items-center space-x-3 mx-auto"
          >
            <ShoppingCart className="w-6 h-6" />
            <span>Create Grocery List</span>
          </button>
        </div>
      </div>
    </div>
  )
} 