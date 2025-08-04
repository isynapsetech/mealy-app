'use client'

import { useState } from 'react'
import { X, ChefHat, Calendar, Users, Target, AlertTriangle } from 'lucide-react'

export default function MealPreferencesModal({ isOpen, onClose, onSubmit }) {
  const [diet, setDiet] = useState('balanced')
  const [timeFrame, setTimeFrame] = useState('week')
  const [targetCalories, setTargetCalories] = useState(2000)
  const [servings, setServings] = useState(2)
  const [exclusions, setExclusions] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)

  const dietOptions = [
    { value: 'balanced', label: 'Balanced', desc: 'All food groups' },
    { value: 'gluten-free', label: 'Gluten Free', desc: 'No wheat, barley, rye' },
    { value: 'ketogenic', label: 'Ketogenic', desc: 'High fat, low carb' },
    { value: 'vegetarian', label: 'Vegetarian', desc: 'No meat or meat by-products' },
    { value: 'lacto-vegetarian', label: 'Lacto-Vegetarian', desc: 'Vegetarian + dairy, no eggs' },
    { value: 'ovo-vegetarian', label: 'Ovo-Vegetarian', desc: 'Vegetarian + eggs, no dairy' },
    { value: 'vegan', label: 'Vegan', desc: 'No animal products' },
    { value: 'pescetarian', label: 'Pescetarian', desc: 'Fish allowed, no meat' },
    { value: 'paleo', label: 'Paleo', desc: 'Natural foods, no grains/legumes' },
    { value: 'primal', label: 'Primal', desc: 'Paleo + dairy allowed' },
    { value: 'low-fodmap', label: 'Low FODMAP', desc: 'Low fermentable carbs' },
    { value: 'whole30', label: 'Whole30', desc: 'Elimination diet' }
  ]

  const commonAllergens = [
    'shellfish', 'olives', 'nuts', 'dairy', 'eggs', 'soy', 'wheat', 'fish',
    'peanuts', 'tree nuts', 'sesame', 'sulfites', 'celery', 'mustard'
  ]

  const toggleExclusion = (allergen) => {
    setExclusions(prev => 
      prev.includes(allergen) 
        ? prev.filter(item => item !== allergen)
        : [...prev, allergen]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    
    try {
      await onSubmit({ 
        diet, 
        timeFrame, 
        targetCalories, 
        servings, 
        exclude: exclusions.join(',') 
      })
      onClose()
    } catch (error) {
      console.error('Error creating meal plan:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-blue-600 rounded-xl flex items-center justify-center">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Create Meal Plan</h2>
              <p className="text-sm text-gray-600">Customize your preferences</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Time Frame Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <Calendar className="w-4 h-4 inline mr-2" />
              Time Frame
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'day', label: '1 Day', desc: 'Single day plan' },
                { value: 'week', label: '7 Days', desc: 'Full week plan' }
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTimeFrame(option.value)}
                  className={`p-4 rounded-lg border-2 text-center transition-all ${
                    timeFrame === option.value
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div className="font-medium">{option.label}</div>
                  <div className="text-xs text-gray-500">{option.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Diet Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <ChefHat className="w-4 h-4 inline mr-2" />
              Diet Type
            </label>
            <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto">
              {dietOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDiet(option.value)}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    diet === option.value
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div className="font-medium">{option.label}</div>
                  <div className="text-xs text-gray-500">{option.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Target Calories */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <Target className="w-4 h-4 inline mr-2" />
              Daily Calorie Target
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="1200"
                  max="3000"
                  step="100"
                  value={targetCalories}
                  onChange={(e) => setTargetCalories(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
                <span className="text-lg font-bold text-gray-900 min-w-[80px]">
                  {targetCalories} cal
                </span>
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span>1200 cal</span>
                <span>1800 cal</span>
                <span>2400 cal</span>
                <span>3000 cal</span>
              </div>
            </div>
          </div>

          {/* Servings Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <Users className="w-4 h-4 inline mr-2" />
              Servings per Meal
            </label>
            <div className="grid grid-cols-4 gap-3">
              {[1, 2, 4, 6].map((servingOption) => (
                <button
                  key={servingOption}
                  type="button"
                  onClick={() => setServings(servingOption)}
                  className={`p-4 rounded-lg border-2 text-center transition-all ${
                    servings === servingOption
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div className="text-2xl font-bold">{servingOption}</div>
                  <div className="text-xs text-gray-500">servings</div>
                </button>
              ))}
            </div>
          </div>

          {/* Allergen Exclusions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <AlertTriangle className="w-4 h-4 inline mr-2" />
              Exclude Allergens/Ingredients
            </label>
            <div className="grid grid-cols-3 gap-2">
              {commonAllergens.map((allergen) => (
                <button
                  key={allergen}
                  type="button"
                  onClick={() => toggleExclusion(allergen)}
                  className={`p-2 rounded-lg border-2 text-sm transition-all ${
                    exclusions.includes(allergen)
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  {allergen.charAt(0).toUpperCase() + allergen.slice(1)}
                </button>
              ))}
            </div>
            {exclusions.length > 0 && (
              <div className="mt-3 p-3 bg-red-50 rounded-lg">
                <p className="text-sm text-red-700">
                  <strong>Excluding:</strong> {exclusions.join(', ')}
                </p>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-medium text-gray-900 mb-2">Your Plan Summary</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <div>• {timeFrame === 'day' ? '1 day' : '7 days'} meal plan</div>
              <div>• {dietOptions.find(d => d.value === diet)?.label} diet</div>
              <div>• {targetCalories} calories per day</div>
              <div>• {servings} servings per meal</div>
              {exclusions.length > 0 && (
                <div>• Excluding: {exclusions.join(', ')}</div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-blue-600 text-white px-4 py-3 rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Generating Plan...
                </div>
              ) : (
                'Generate Meal Plan'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 