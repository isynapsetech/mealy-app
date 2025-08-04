// Utility functions for API calls with authentication

/**
 * Get the current session token for API calls
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<string|null>} - Session token or null
 */
export async function getSessionToken(supabase) {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token || null
  } catch (error) {
    console.error('Error getting session token:', error)
    return null
  }
}

/**
 * Make an authenticated API request
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - API response
 */
export async function apiRequest(url, options = {}, supabase) {
  try {
    // Convert relative URL to absolute URL for production
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_VERCEL_URL || 'http://localhost:3000'
    const fullUrl = url.startsWith('http') ? url : `${baseUrl}${url}`
    
    console.log('API Request:', { url: fullUrl, method: options.method || 'GET' })
    
    const token = await getSessionToken(supabase)
    
    if (!token) {
      console.log('No authentication token available')
      throw new Error('No authentication token available')
    }

    console.log('Making request with token:', token.substring(0, 10) + '...')

    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    })

    console.log('Response status:', response.status, response.statusText)

    // Check if response is JSON before parsing
    const contentType = response.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      const text = await response.text()
      console.error('Non-JSON response received:', text.substring(0, 200))
      throw new Error(`Expected JSON response but got ${contentType}`)
    }

    const data = await response.json()
    console.log('Response data:', data)

    if (!response.ok) {
      console.log('Request failed:', data.error || `HTTP ${response.status}: ${response.statusText}`)
      throw new Error(data.error || `HTTP ${response.status}: ${response.statusText}`)
    }

    return data
  } catch (error) {
    console.error('API request failed:', error)
    throw error
  }
}

/**
 * Fetch all meal plans for the current user
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Array>} - Array of meal plans
 */
export async function fetchMealPlans(supabase) {
  const response = await apiRequest('/api/meal-plans', {}, supabase)
  return response.mealPlans
}

/**
 * Fetch a specific meal plan by ID
 * @param {string} id - Meal plan ID
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Meal plan data
 */
export async function fetchMealPlan(id, supabase) {
  const response = await apiRequest(`/api/meal-plans/${id}`, {}, supabase)
  return response.mealPlan
}

/**
 * Create a new meal plan
 * @param {Object} mealPlanData - Meal plan data
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Created meal plan
 */
export async function createMealPlan(mealPlanData, supabase) {
  const response = await apiRequest('/api/meal-plans', {
    method: 'POST',
    body: JSON.stringify(mealPlanData),
  }, supabase)
  return response.mealPlan
}

/**
 * Update a meal plan
 * @param {string} id - Meal plan ID
 * @param {Object} updateData - Update data
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Updated meal plan
 */
export async function updateMealPlan(id, updateData, supabase) {
  const response = await apiRequest(`/api/meal-plans/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updateData),
  }, supabase)
  return response.mealPlan
}

/**
 * Delete a meal plan
 * @param {string} id - Meal plan ID
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Success response
 */
export async function deleteMealPlan(id, supabase) {
  const response = await apiRequest(`/api/meal-plans/${id}`, {
    method: 'DELETE',
  }, supabase)
  return response
}

/**
 * Generate a meal plan using Spoonacular
 * @param {Object} preferences - Meal plan preferences
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Generated meal plan
 */
export async function generateMealPlan(preferences, supabase) {
  const response = await apiRequest('/api/generate-plan', {
    method: 'POST',
    body: JSON.stringify(preferences),
  }, supabase)
  return response.plan
}

// Grocery List Functions

/**
 * Fetch all grocery lists for the current user
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Array>} - Array of grocery lists
 */
export async function fetchGroceryLists(supabase) {
  const response = await apiRequest('/api/grocery-lists', {}, supabase)
  return response.groceryLists
}

/**
 * Create a new grocery list
 * @param {Object} groceryListData - Grocery list data
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Created grocery list
 */
export async function createGroceryList(groceryListData, supabase) {
  const response = await apiRequest('/api/grocery-lists', {
    method: 'POST',
    body: JSON.stringify(groceryListData),
  }, supabase)
  return response.groceryList
}

/**
 * Generate a grocery list from a meal plan
 * @param {string} mealPlanId - Meal plan ID
 * @param {Object} options - Generation options
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Generated grocery list
 */
export async function generateGroceryList(mealPlanId, options = {}, supabase) {
  const response = await apiRequest('/api/grocery-lists/generate', {
    method: 'POST',
    body: JSON.stringify({
      mealPlanId,
      includeAllMeals: options.includeAllMeals ?? true,
      selectedDays: options.selectedDays ?? []
    }),
  }, supabase)
  return response.groceryList
}

/**
 * Fetch a single grocery list by ID
 * @param {string} id - Grocery list ID
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Grocery list data
 */
export async function fetchGroceryList(id, supabase) {
  const response = await apiRequest(`/api/grocery-lists/${id}`, {}, supabase)
  return response.groceryList
}

/**
 * Update a grocery list
 * @param {string} id - Grocery list ID
 * @param {Object} updateData - Update data
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Updated grocery list
 */
export async function updateGroceryList(id, updateData, supabase) {
  const response = await apiRequest(`/api/grocery-lists/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updateData),
  }, supabase)
  return response.groceryList
}

/**
 * Delete a grocery list
 * @param {string} id - Grocery list ID
 * @param {Object} supabase - Supabase client instance
 * @returns {Promise<Object>} - Success response
 */
export async function deleteGroceryList(id, supabase) {
  const response = await apiRequest(`/api/grocery-lists/${id}`, {
    method: 'DELETE',
  }, supabase)
  return response
} 