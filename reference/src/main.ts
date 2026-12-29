import { component, register } from 'riot'
import tokens from './design-tokens.json'
import App from './app.riot'
import SiteHeader from './components/site-header.riot'
import SiteFooter from './components/site-footer.riot'
import LandingPage from './components/landing-page.riot'
import PoolPage from './components/pool-page.riot'
import PricingCard from './components/pricing-card.riot'
import TestimonialCard from './components/testimonial-card.riot'
import FaqItem from './components/faq-item.riot'
import './styles/base.css'
import './styles/landing.css'
import './styles/pool.css'

// The design tokens asset is the runtime source for the CSS custom properties.
for (const [name, value] of Object.entries(tokens.cssVariables)) {
  document.documentElement.style.setProperty(name, value)
}

register('site-header', SiteHeader)
register('site-footer', SiteFooter)
register('landing-page', LandingPage)
register('pool-page', PoolPage)
register('pricing-card', PricingCard)
register('testimonial-card', TestimonialCard)
register('faq-item', FaqItem)

const mountPoint = document.getElementById('app')
if (mountPoint) component(App)(mountPoint)
