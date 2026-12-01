import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AuthProvider } from './lib/auth'
import { FeedbackProvider } from './ui/feedback'
import { Spinner } from './ui/bits'
import { SiteLayout, SiteProvider } from './site/Layout'
import { Home } from './site/Home'
import { Services } from './site/Services'
import { Templates } from './site/Templates'
import { TemplateDetail, TemplateFullPreview } from './site/TemplateDetail'
import { About } from './site/About'
import { Reviews } from './site/Reviews'
import { FaqPage } from './site/Faq'
import { Contact } from './site/Contact'
import { Updates, UpdatePost } from './site/Updates'
import { Privacy, NotFound } from './site/Misc'
import { Login, Register, Reset, Setup } from './site/Auth'

// The signed-in area is loaded only when someone opens it, so the public site stays light.
const Portal = lazy(() => import('./app/Portal'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Old one-page links (#/updates, #start…) still land somewhere sensible. */
function LegacyHash() {
  const { hash, pathname } = useLocation()
  if (pathname !== '/' || !hash) return null
  const map: Record<string, string> = {
    '#/updates': '/updates',
    '#/planner': '/contact',
    '#/team': '/about',
    '#start': '/contact',
    '#showcase': '/templates',
    '#services': '/services',
    '#about': '/about',
  }
  const to = map[hash]
  return to ? <Navigate to={to} replace /> : null
}

export function App() {
  return (
    <AuthProvider>
      <FeedbackProvider>
        <SiteProvider>
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <ScrollToTop />
          <LegacyHash />
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<Home />} />
              <Route path="services" element={<Services />} />
              <Route path="templates" element={<Templates />} />
              <Route path="templates/:slug" element={<TemplateDetail />} />
              <Route path="about" element={<About />} />
              <Route path="reviews" element={<Reviews />} />
              <Route path="faq" element={<FaqPage />} />
              <Route path="contact" element={<Contact />} />
              <Route path="updates" element={<Updates />} />
              <Route path="updates/:slug" element={<UpdatePost />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="reset" element={<Reset />} />
              <Route path="setup" element={<Setup />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="templates/:slug/preview" element={<TemplateFullPreview />} />
            <Route
              path="app/*"
              element={
                <Suspense fallback={<Spinner />}>
                  <Portal />
                </Suspense>
              }
            />
          </Routes>
        </SiteProvider>
      </FeedbackProvider>
    </AuthProvider>
  )
}
