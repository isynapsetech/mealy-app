'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChefHat, Plus, ShoppingCart, Calendar, Trash2, Eye } from 'lucide-react'
import { fetchGroceryLists } from '../../lib/api'
import Header from '../components/Header'
import { supabase } from '../../lib/supabase-client'
import { format } from 'date-fns'
import Footer from '../components/Footer'

export default function GroceryListsPage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [groceryLists, setGroceryLists] = useState([])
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
        await fetchGroceryListsData()
      } catch (error) {
        console.error('Error getting user:', error)
        window.location.href = '/login'
      }
    }

    getUser()
  }, [supabase])

  const fetchGroceryListsData = async () => {
    try {
      console.log('Fetching grocery lists...')
      const data = await fetchGroceryLists(supabase)
      console.log('Fetched grocery lists:', data)
      console.log('Grocery lists count:', data?.length || 0)
      setGroceryLists(data || [])
    } catch (error) {
      console.error('Error fetching grocery lists:', error)
      setGroceryLists([])
    } finally {
      setLoading(false)
    }
  }

  const handleViewList = (listId) => {
    router.push(`/grocery-lists/${listId}`)
  }

  const handleDeleteList = async (listId) => {
    if (confirm('Are you sure you want to delete this grocery list?')) {
      try {
        // TODO: Implement delete functionality
        console.log('Delete list:', listId)
        alert('Delete functionality coming soon!')
      } catch (error) {
        console.error('Error deleting list:', error)
        alert('Failed to delete list')
      }
    }
  }

  const getItemCount = (items) => {
    if (!items || !Array.isArray(items)) return 0
    return items.length
  }

  const getCheckedCount = (items) => {
    if (!items || !Array.isArray(items)) return 0
    return items.filter(item => item.checked).length
  }

  const formatDate = (dateString) => {
    return format(new Date(dateString), 'MMM d, yyyy')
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
          <p className="mt-4 text-gray-600">Loading grocery lists...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex flex-col">
      <Header user={user} currentPage="grocery-lists" onSignOut={handleSignOut} />
      
      <div className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Grocery Lists</h1>
            <p className="text-gray-600 mb-4">
              Manage your shopping lists and ingredients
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

          {/* Grocery Lists Grid */}
          {groceryLists.length === 0 ? (
            <div className="text-center py-12">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gradient-to-r from-emerald-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ShoppingCart className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No grocery lists yet</h3>
                <p className="text-gray-600 mb-6">
                  Create your first grocery list to start organizing your shopping trips.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {groceryLists.map((list) => (
                <div
                  key={list.id}
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-100"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          {list.name || 'Untitled List'}
                        </h3>
                        <p className="text-sm text-gray-500 mb-2">
                          {list.description || 'No description'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          list.is_active 
                            ? 'bg-emerald-100 text-emerald-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {list.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Items:</span>
                        <span className="font-medium text-gray-900">
                          {list.items ? list.items.length : 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Checked:</span>
                        <span className="font-medium text-gray-900">
                          {list.items ? list.items.filter(item => item.checked).length : 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Created:</span>
                        <span className="font-medium text-gray-900">
                          {formatDate(list.created_at)}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleViewList(list.id)}
                      className="w-full mt-4 bg-gradient-to-r from-emerald-500 to-blue-600 text-white py-2 rounded-lg font-medium hover:shadow-lg transition-all"
                    >
                      View List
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