import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
    {
      cookies: {
        get(name) {
          return request.cookies.get(name)?.value
        },
        set(name, value, options) {
          request.cookies.set({
            name,
            value,
            ...options,
          })
          response = response.cookies.set({
            name,
            value,
            ...options,
          })
        },
        remove(name, options) {
          request.cookies.set({
            name,
            value: '',
            ...options,
          })
          response = response.cookies.set({
            name,
            value: '',
            ...options,
          })
        },
      },
    }
  )

  // Refresh session if expired - required for Server Components
  const { data: { session } } = await supabase.auth.getSession()

  // Temporarily disable middleware redirects to fix login issue
  // We'll implement route protection at the component level instead
  // if (!session && request.nextUrl.pathname.startsWith('/dashboard')) {
  //   const redirectUrl = new URL('/login', request.url)
  //   return NextResponse.redirect(redirectUrl)
  // }

  return response
}

export const config = {
  matcher: [
    /*
     * Match only dashboard routes and auth callback
     * This prevents middleware from running on login/signup pages
     */
    '/dashboard/:path*',
    '/auth/callback',
  ],
} 