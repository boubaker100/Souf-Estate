import Navbar from "../../components/navbar/Navbar"
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@clerk/clerk-react"
import { useEffect } from "react"


function Layout() { 
  const { pathname } = useLocation()

  // Scroll to top immediately on every route change so listings open at the
  // top of the page (not wherever the previous page was scrolled).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
   
  return (
   
    <div>
        <Navbar />
        <Outlet />
    </div>
  
   
  )
}

function RequireAuth() {
  const { isSignedIn, isLoaded } = useAuth()

  if (!isLoaded) return null

  if (!isSignedIn) return <Navigate to="/sign-in" />

  return <Layout />
}

export { Layout, RequireAuth }