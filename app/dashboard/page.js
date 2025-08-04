'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChefHat, Plus, Calendar, ShoppingCart, LogOut, User, Bell, Settings, ChevronLeft, ChevronRight } from 'lucide-react'
import MealPreferencesModal from '../components/MealPreferencesModal'
import { fetchMealPlans, generateMealPlan } from '../../lib/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { supabase } from '../../lib/supabase-client'

export default function DashboardPage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mealPlans, setMealPlans] = useState([])
  const [groceryLists, setGroceryLists] = useState([])
  const [isCreatingPlan, setIsCreatingPlan] = useState(false)
  const [showPreferencesModal, setShowPreferencesModal] = useState(false)
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(3) // Show 3 meal plans per page
  const router = useRouter()

  useEffect(() => {
    const getUser = async () => {
      try {
        console.log('Dashboard: Getting user...')
        const { data: { user }, error } = await supabase.auth.getUser()
        console.log('Dashboard: User result:', { user, error })
        
        if (error) {
          console.error('Dashboard: Error getting user:', error)
          router.push('/login')
          return
        }
        
        if (user) {
          console.log('Dashboard: User found:', user)
          setUser(user)
          await fetchUserData(user.id)
          setLoading(false)
        } else {
          console.log('Dashboard: No user found, redirecting to login')
          router.push('/login')
        }
      } catch (error) {
        console.error('Dashboard: Error in getUser:', error)
        router.push('/login')
      }
    }

    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Dashboard: Auth state change:', event, session)
      if (event === 'SIGNED_OUT') {
        console.log('Dashboard: User signed out, redirecting to login')
        router.push('/login')
      } else if (session && session.user) {
        console.log('Dashboard: Session established:', session.user)
        setUser(session.user)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [router])

  const fetchUserData = async (userId) => {
    try {
      console.log('Fetching user data for:', userId)
      
      // Fetch meal plans using API
      try {
        const mealPlansData = await fetchMealPlans(supabase)
        console.log('Meal plans fetched:', mealPlansData)
        setMealPlans(mealPlansData || [])
      } catch (error) {
        console.error('Error fetching meal plans:', error)
      }

      // Fetch grocery lists (keeping direct DB call for now, can be converted later)
      const { data: groceryListsData, error: groceryListsError } = await supabase
        .from('grocery_lists')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      
      if (groceryListsError) {
        console.error('Error fetching grocery lists:', groceryListsError)
      } else {
        console.log('Grocery lists fetched:', groceryListsData)
        setGroceryLists(groceryListsData || [])
      }
    } catch (error) {
      console.error('Error fetching user data:', error)
    }
  }

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut()
      router.push('/')
    } catch (error) {
      console.error('Sign out error:', error)
    }
  }

  const handleCreateMealPlan = () => {
    setShowPreferencesModal(true)
  }

  const handleGenerateMealPlan = async (preferences) => {
    if (!user) return
    
    setIsCreatingPlan(true)
    try {
      console.log('Generating meal plan with preferences:', preferences)
      
      const result = await generateMealPlan(preferences, supabase)
      console.log('Meal plan generated successfully:', result)
      await fetchUserData(user.id) // Refresh data
      alert('Meal plan generated successfully!')
    } catch (error) {
      console.error('Error generating meal plan:', error)
      alert(`Failed to generate meal plan: ${error.message}`)
    } finally {
      setIsCreatingPlan(false)
    }
  }

  // Pagination calculations
  const totalPages = Math.ceil(mealPlans.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentMealPlans = mealPlans.slice(startIndex, endIndex)

  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex flex-col">
      <Header user={user} currentPage="dashboard" onSignOut={handleSignOut} />

      {/* Main Content */}
      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Section - Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* Welcome Section */}
              <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900">
                  Welcome back, {user.user_metadata?.name || 'Chef'}!
                </h1>
                <button 
                  onClick={handleCreateMealPlan}
                  disabled={isCreatingPlan}
                  className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5" />
                  <span>{isCreatingPlan ? 'Creating...' : 'Create New Meal Plan'}</span>
                </button>
              </div>

              {/* Meal Plans Section */}
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">Your Meal Plans</h2>
                  {mealPlans.length > 0 && (
                    <span className="text-sm text-gray-500">
                      Showing {startIndex + 1}-{Math.min(endIndex, mealPlans.length)} of {mealPlans.length} plans
                    </span>
                  )}
                </div>
                
                <div className="space-y-6">
                  {mealPlans.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-lg p-6 text-center">
                      <p className="text-gray-500 mb-4">No meal plans yet. Create your first one!</p>
                    </div>
                  ) : (
                    <>
                      {/* Meal Plans List */}
                      <div className="space-y-6">
                        {currentMealPlans.map((mealPlan) => (
                          <div 
                            key={mealPlan.id} 
                            className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer"
                            onClick={() => router.push(`/meal-plans/${mealPlan.id}`)}
                          >
                            <div className="text-emerald-600 text-sm mb-2">
                              Last Updated: {new Date(mealPlan.updated_at).toLocaleDateString()}
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2">
                              {mealPlan.plan?.name || 'Untitled Meal Plan'}
                            </h3>
                            <p className="text-emerald-600">
                              {mealPlan.plan?.description || 'No description available'}
                            </p>
                            <div className="mt-4 flex items-center justify-between">
                              <div className="flex items-center space-x-4 text-sm text-gray-500">
                                <span>Diet: {mealPlan.preferences?.diet || 'Not specified'}</span>
                                <span>Time: {mealPlan.preferences?.timeFrame === 'day' ? '1 Day' : '7 Days'}</span>
                                <span>Calories: {mealPlan.preferences?.targetCalories || 2000}</span>
                                <span>Servings: {mealPlan.preferences?.servings || 2}</span>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  router.push(`/meal-plans/${mealPlan.id}`)
                                }}
                                className="text-emerald-600 hover:text-emerald-700 font-medium text-sm"
                              >
                                View Details →
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination Controls */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-between bg-white rounded-xl shadow-lg p-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={handlePreviousPage}
                              disabled={currentPage === 1}
                              className="flex items-center space-x-1 px-3 py-2 text-sm font-medium text-gray-500 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <ChevronLeft className="w-4 h-4" />
                              <span>Previous</span>
                            </button>
                          </div>

                          <div className="flex items-center space-x-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                              <button
                                key={page}
                                onClick={() => handlePageChange(page)}
                                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                                  currentPage === page
                                    ? 'bg-emerald-500 text-white'
                                    : 'text-gray-500 bg-gray-100 hover:bg-gray-200'
                                }`}
                              >
                                {page}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center space-x-2">
                            <button
                              onClick={handleNextPage}
                              disabled={currentPage === totalPages}
                              className="flex items-center space-x-1 px-3 py-2 text-sm font-medium text-gray-500 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <span>Next</span>
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* View All Plans Button */}
                      {mealPlans.length > itemsPerPage && (
                        <div className="text-center">
                          <button
                            onClick={() => router.push('/meal-plans')}
                            className="text-emerald-600 hover:text-emerald-700 font-medium text-sm underline"
                          >
                            View All Meal Plans →
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Right Section - Image Cards */}
            <div className="space-y-6">
              {/* Mediterranean Theme Card */}
              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="h-64 bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center">
                  <div className="text-center p-6">
                    <div className="w-16 h-16 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <ChefHat className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">Mediterranean</h3>
                    <p className="text-sm text-gray-600">Fresh & Healthy</p>
                  </div>
                </div>
              </div>

              {/* Vegetarian Theme Card */}
              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="h-64 bg-gradient-to-br from-green-100 to-emerald-100 flex items-center justify-center">
                  <div className="text-center p-6">
                    <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">Vegetarian</h3>
                    <p className="text-sm text-gray-600">Plant-Based Goodness</p>
                  </div>
                </div>
              </div>

              {/* Family Theme Card */}
              <div className="bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="h-64 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                  <div className="text-center p-6">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full flex items-center justify-center mx-auto mb-4">
                      <User className="w-8 h-8 text-white" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">Family-Friendly</h3>
                    <p className="text-sm text-gray-600">Everyone's Favorite</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />

      {/* Meal Preferences Modal */}
      <MealPreferencesModal
        isOpen={showPreferencesModal}
        onClose={() => setShowPreferencesModal(false)}
        onSubmit={handleGenerateMealPlan}
      />
    </div>
  )
} 