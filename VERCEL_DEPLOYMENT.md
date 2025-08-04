# Vercel Deployment Guide for Mealy App

## Environment Variables Required

Add these environment variables in your Vercel project settings:

### Supabase Configuration
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### Spoonacular API
```
SPOONACULAR_API_KEY=your_spoonacular_api_key
```

### Vercel Configuration (Optional)
```
NEXT_PUBLIC_VERCEL_URL=your_vercel_app_url
```

## Setup Steps

### 1. Configure Environment Variables in Vercel
1. Go to your Vercel dashboard
2. Select your deployed project
3. Go to **Settings** → **Environment Variables**
4. Add each variable listed above

### 2. Database Setup
1. Go to Supabase dashboard → SQL Editor
2. Copy and paste the contents of `supabase-schema.sql`
3. Execute the script to create all tables and policies

### 3. Supabase Authentication Configuration
1. Go to Supabase dashboard → Authentication → URL Configuration
2. Add your Vercel domain URLs:
   ```
   https://your-app.vercel.app/auth/callback
   https://your-app.vercel.app/login
   https://your-app.vercel.app/signup
   ```

### 4. Test the Application
1. Visit your deployed app
2. Test signup/login functionality
3. Test meal plan generation
4. Test grocery list creation

## Troubleshooting

### "Unexpected token '<', "<!DOCTYPE "... is not valid JSON"
This error occurs when:
- API routes are missing (✅ Fixed)
- Environment variables are not configured
- Supabase connection issues

### Common Issues
1. **Authentication errors**: Check Supabase redirect URLs
2. **API errors**: Verify Spoonacular API key and rate limits
3. **Database errors**: Ensure schema is properly deployed
4. **CORS errors**: Check Supabase CORS settings

## API Endpoints

The app now includes all necessary API routes:
- `/api/meal-plans` - CRUD operations for meal plans
- `/api/grocery-lists` - CRUD operations for grocery lists
- `/api/generate-plan` - Generate meal plans with Spoonacular
- `/api/grocery-lists/generate` - Generate grocery lists from meal plans

## Security Notes
- Keep `SUPABASE_SERVICE_ROLE_KEY` secret (server-side only)
- `NEXT_PUBLIC_*` variables are exposed to the browser
- Use different API keys for development and production 