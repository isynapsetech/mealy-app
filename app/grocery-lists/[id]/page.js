'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { 
  ChefHat, 
  ShoppingCart, 
  Calendar, 
  CheckCircle, 
  Circle,
  ArrowLeft,
  Trash2,
  Edit
} from 'lucide-react'
import { fetchGroceryList, updateGroceryList } from '../../../lib/api'
import Header from '../../components/Header'
import { supabase } from '../../../lib/supabase-client'

export default function GroceryListDetailPage() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [groceryList, setGroceryList] = useState(null)
  const [updatingItem, setUpdatingItem] = useState(null)
  const params = useParams()
  const router = useRouter()
  const listId = params.id

  useEffect(() => {
    const getUser = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()
        if (error || !user) {
          window.location.href = '/login'
          return
        }
        setUser(user)
        await fetchGroceryListData()
      } catch (error) {
        console.error('Error getting user:', error)
        window.location.href = '/login'
      }
    }

    getUser()
  }, [supabase, listId])

  const fetchGroceryListData = async () => {
    try {
      console.log('Fetching grocery list:', listId)
      const data = await fetchGroceryList(listId, supabase)
      console.log('Fetched grocery list:', data)
      setGroceryList(data)
    } catch (error) {
      console.error('Error fetching grocery list:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleItem = async (itemIndex) => {
    if (!groceryList) return

    const updatedItems = [...groceryList.items]
    updatedItems[itemIndex] = {
      ...updatedItems[itemIndex],
      checked: !updatedItems[itemIndex].checked
    }

    const updatedList = {
      ...groceryList,
      items: updatedItems
    }

    setGroceryList(updatedList)

    try {
      await updateGroceryList(listId, updatedList, supabase)
    } catch (error) {
      console.error('Error updating grocery list:', error)
      // Revert the change if update failed
      setGroceryList(groceryList)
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
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading grocery list...</p>
        </div>
      </div>
    )
  }

  if (!groceryList) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingCart className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Grocery list not found</h3>
          <p className="text-gray-600 mb-6">The grocery list you're looking for doesn't exist.</p>
          <button
            onClick={() => router.push('/grocery-lists')}
            className="bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:shadow-lg transition-all"
          >
            Back to Grocery Lists
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-blue-50">
      <Header user={user} currentPage="grocery-lists" />

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{groceryList.name}</h1>
              {groceryList.description && (
                <p className="text-gray-600 text-lg mb-4">{groceryList.description}</p>
              )}
              
              {/* Stats */}
              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <ShoppingCart className="w-4 h-4" />
                  <span>{getItemCount(groceryList.items)} items</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4" />
                  <span>{getCheckedCount(groceryList.items)} checked</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>Created {formatDate(groceryList.created_at)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Progress</span>
              <span>{getItemCount(groceryList.items) > 0 ? Math.round((getCheckedCount(groceryList.items) / getItemCount(groceryList.items)) * 100) : 0}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-blue-600 h-3 rounded-full transition-all duration-300"
                style={{ 
                  width: `${getItemCount(groceryList.items) > 0 ? (getCheckedCount(groceryList.items) / getItemCount(groceryList.items)) * 100 : 0}%` 
                }}
              ></div>
            </div>
          </div>
        </div>

        {/* Grocery Items */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Shopping Items</h2>
          
          {groceryList.items.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-600">No items in this list yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {groceryList.items.map((item, index) => (
                <div 
                  key={index}
                  className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                    item.checked 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <button
                    onClick={() => handleToggleItem(index)}
                    className="flex-shrink-0"
                  >
                    {item.checked ? (
                      <CheckCircle className="w-6 h-6 text-green-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                  
                  <div className="flex-1">
                    <span 
                      className={`text-lg font-medium ${
                        item.checked ? 'line-through text-gray-500' : 'text-gray-900'
                      }`}
                    >
                      {item.name}
                    </span>
                    {item.quantity && (
                      <span className="text-sm text-gray-600 ml-2">
                        ({item.quantity})
                      </span>
                    )}
                  </div>
                  
                  {item.category && (
                    <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-full">
                      {item.category}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 