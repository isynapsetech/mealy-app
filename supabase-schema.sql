-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create meal_plans table
CREATE TABLE IF NOT EXISTS public.meal_plans (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    preferences JSONB NOT NULL, -- {diet, days, servings}
    plan JSONB NOT NULL, -- Full Spoonacular response with meals + nutrients
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create recipes table (cache for recipe details)
CREATE TABLE IF NOT EXISTS public.recipes (
    id INTEGER PRIMARY KEY, -- Spoonacular recipe ID
    data JSONB NOT NULL, -- Full recipe info from Spoonacular
    cached_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create grocery_lists table
CREATE TABLE IF NOT EXISTS public.grocery_lists (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    plan_id UUID REFERENCES public.meal_plans(id) ON DELETE CASCADE NOT NULL,
    items JSONB NOT NULL, -- Aggregated ingredients
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_meal_plans_user_id ON public.meal_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_meal_plans_created_at ON public.meal_plans(created_at);
CREATE INDEX IF NOT EXISTS idx_grocery_lists_user_id ON public.grocery_lists(user_id);
CREATE INDEX IF NOT EXISTS idx_grocery_lists_plan_id ON public.grocery_lists(plan_id);
CREATE INDEX IF NOT EXISTS idx_recipes_cached_at ON public.recipes(cached_at);

-- Enable Row Level Security on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grocery_lists ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view own profile" ON public.users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- RLS Policies for meal_plans table
CREATE POLICY "Users can view own meal plans" ON public.meal_plans
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meal plans" ON public.meal_plans
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meal plans" ON public.meal_plans
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own meal plans" ON public.meal_plans
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for recipes table (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view recipes" ON public.recipes
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Service role can manage recipes" ON public.recipes
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for grocery_lists table
CREATE POLICY "Users can view own grocery lists" ON public.grocery_lists
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own grocery lists" ON public.grocery_lists
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own grocery lists" ON public.grocery_lists
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own grocery lists" ON public.grocery_lists
    FOR DELETE USING (auth.uid() = user_id);

-- Function to handle user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create user profile
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_meal_plans_updated_at
    BEFORE UPDATE ON public.meal_plans
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_grocery_lists_updated_at
    BEFORE UPDATE ON public.grocery_lists
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); 

-- Grocery Lists Table
CREATE TABLE IF NOT EXISTS grocery_lists (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  items JSONB NOT NULL DEFAULT '[]',
  meal_plan_id UUID REFERENCES meal_plans(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for grocery lists
CREATE INDEX IF NOT EXISTS idx_grocery_lists_user_id ON grocery_lists(user_id);
CREATE INDEX IF NOT EXISTS idx_grocery_lists_meal_plan_id ON grocery_lists(meal_plan_id);
CREATE INDEX IF NOT EXISTS idx_grocery_lists_active ON grocery_lists(is_active);

-- RLS Policies for grocery lists
ALTER TABLE grocery_lists ENABLE ROW LEVEL SECURITY;

-- Users can only see their own grocery lists
CREATE POLICY "Users can view own grocery lists" ON grocery_lists
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own grocery lists
CREATE POLICY "Users can insert own grocery lists" ON grocery_lists
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own grocery lists
CREATE POLICY "Users can update own grocery lists" ON grocery_lists
  FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own grocery lists
CREATE POLICY "Users can delete own grocery lists" ON grocery_lists
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger to update updated_at column
CREATE TRIGGER update_grocery_lists_updated_at
  BEFORE UPDATE ON grocery_lists
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column(); 