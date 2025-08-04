'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChefHat, Plus, Calendar, Clock, Users, Target, Edit, Trash2, Utensils } from 'lucide-react'
import { fetchMealPlans, deleteMealPlan } from '../../lib/api'
import Header from '../components/Header'
import { supabase } from '../../lib/supabase-client'
import { format } from 'date-fns'
import Footer from '../components/Footer'

export default function MealPlansPage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mealPlans, setMealPlans] = useState([])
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
        await fetchMealPlansData(user.id)
      } catch (error) {
        console.error('Error getting user:', error)
        window.location.href = '/login'
      }
    }

    getUser()
  }, [supabase])

  const fetchMealPlansData = async (userId) => {
    try {
      const data = await fetchMealPlans(supabase)
      setMealPlans(data || [])
    } catch (error) {
      console.error('Error fetching meal plans:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteMealPlan = async (planId) => {
    if (!confirm('Are you sure you want to delete this meal plan?')) return
    
    try {
      await deleteMealPlan(planId, supabase)
      await fetchMealPlansData(user.id)
      alert('Meal plan deleted successfully')
    } catch (error) {
      console.error('Error deleting meal plan:', error)
      alert(`Failed to delete meal plan: ${error.message}`)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading meal plans...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex flex-col">
      <Header user={user} currentPage="meal-plans" onSignOut={handleSignOut} />
      
      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Meal Plans</h1>
            <p className="text-gray-600 mb-4">
              View and manage your personalized meal plans
            </p>
            {/* Button moved below description for mobile-first design */}
            <div className="flex justify-start md:justify-end">
              <button
                onClick={() => router.push('/dashboard')}
                className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center space-x-2 w-full md:w-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Go To Dashboard</span>
              </button>
            </div>
          </div>

          {/* Meal Plans Grid */}
          {mealPlans.length === 0 ? (
            <div className="text-center py-12">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gradient-to-r from-emerald-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Utensils className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No meal plans yet</h3>
                <p className="text-gray-600 mb-6">
                  Create your first meal plan to get started with personalized recipes and meal suggestions.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mealPlans.map((mealPlan) => (
                <div
                  key={mealPlan.id}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-100"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {mealPlan.plan?.name || mealPlan.name || 'Untitled Plan'}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {mealPlan.plan?.timeFrame === 'week' || mealPlan.timeFrame === 'week' ? 'Weekly Plan' : 'Daily Plan'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          {mealPlan.preferences?.diet || mealPlan.diet || 'Any'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Meals:</span>
                        <span className="font-medium text-gray-900">
                          {(() => {
                            // Count meals from spoonacular data
                            const spoonacularData = mealPlan.plan?.spoonacularData
                            if (spoonacularData) {
                              if (mealPlan.preferences?.timeFrame === 'day' || mealPlan.plan?.timeFrame === 'day') {
                                return spoonacularData.meals?.length || 0
                              } else if (spoonacularData.week) {
                                // For week plans, count all meals across all days
                                let totalMeals = 0
                                Object.values(spoonacularData.week).forEach(day => {
                                  totalMeals += day.meals?.length || 0
                                })
                                return totalMeals
                              }
                            }
                            // Fallback to old structure
                            return mealPlan.meals ? Object.keys(mealPlan.meals).length : 0
                          })()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Created:</span>
                        <span className="font-medium text-gray-900">
                          {format(new Date(mealPlan.created_at), 'MMM d, yyyy')}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => router.push(`/meal-plans/${mealPlan.id}`)}
                      className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:shadow-lg transition-all text-sm"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      
      <Footer />
    </div>
  )
} 