import { test, expect, type Page } from '@playwright/test'

const PASSWORD = 'e2e-password-123'
const unique = () => Math.random().toString(36).slice(2, 8)

async function noOverflow(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(extra).toBeLessThanOrEqual(1)
}

/** The owner account, made once through /setup (the API is fresh every run). */
async function owner(page: Page) {
  const status = await page.request.get('/api/auth/setup')
  if ((await status.json()).open) {
    await page.goto('/setup')
    await page.getByLabel('Setup code').fill('e2e-setup')
    await page.getByLabel('Username').fill('owner')
    await page.getByLabel('Your name').fill('Test Owner')
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: 'Create owner account' }).click()
    await page.waitForURL('**/app')
    return
  }
  await page.goto('/login')
  await page.getByLabel('Email or username').fill('owner')
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL('**/app')
}

test('public pages load and link together', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('finally online')
  for (const [link, heading] of [
    ['Templates', 'starting point'],
    ['What we do', 'We build the website'],
    ['About', 'small team'],
    ['Reviews', 'What clients say'],
    ['FAQ', 'Questions people usually ask'],
    ['Updates', 'What’s new'],
  ]) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: link }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
    await noOverflow(page)
  }
  await page.getByRole('link', { name: /Sura is open/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sura is open')
})

test('template store search, filters and live preview', async ({ page }) => {
  await page.goto('/templates')
  await expect(page.getByText(/9 of 9 templates/)).toBeVisible()
  await page.getByLabel('Search templates').fill('barber')
  await expect(page.getByRole('heading', { name: 'Chair' })).toBeVisible()
  await expect(page.getByText(/1 of 9/)).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await page.getByRole('button', { name: 'Food & Drink', exact: true }).click()
  await expect(page).toHaveURL(/category=Food/)
  await page.getByRole('link', { name: /Pantry, Food & Drink template/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pantry' })).toBeVisible()
  // The preview's menu tabs actually work.
  const preview = page.locator('.device-screen')
  await preview.getByRole('button', { name: 'Bread' }).click()
  await expect(preview.getByText('Pandesal (6)')).toBeVisible()
  await page.getByRole('radio', { name: 'Phone' }).click()
  await expect(page.locator('.device-phone')).toBeVisible()
  await page.getByRole('link', { name: 'Start with this template' }).click()
  await expect(page).toHaveURL(/contact\?template=pantry/)
})

test('theme choice sticks across pages and reloads', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.locator('footer').getByRole('radio', { name: 'Light' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  // The header switch follows the footer one straight away.
  await expect(page.getByRole('button', { name: /^Theme: Light/ })).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('a new visitor signs up through the inquiry and lands in their chat', async ({ page }) => {
  const id = unique()
  let sends = 0
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/api\/(auth\/register|inquiries)$/.test(r.url())) sends++
  })
  await page.goto('/contact?template=stall')
  await page.getByLabel('Business name').fill(`Shop ${id}`)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('button', { name: 'Stall', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Warm' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('A sentence or two helps us a lot.')).toBeVisible()
  await page
    .getByLabel('Tell us about your project')
    .fill('We sell bags online through Facebook and want our own store.')
  await page.getByRole('button', { name: 'Next' }).click()
  // Reaching the last step must not send anything (a reused button once submitted the form here).
  await expect(page.getByRole('button', { name: 'Create account and send' })).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.getByText('Name is required.')).toHaveCount(0)
  expect(sends).toBe(0)
  await page.getByLabel('Your name').fill('Rina Test')
  await page.getByLabel('Email').fill(`rina-${id}@example.test`)
  await page.getByLabel('Choose a password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account and send' }).click()
  await page.waitForURL(/\/app\/inquiries\/.+\?sent=1/)
  await expect(page.getByText('Inquiry sent.')).toBeVisible()
  await page.getByLabel('Message', { exact: true }).fill('Hello from the test')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.locator('.msg.mine').getByText('Hello from the test')).toBeVisible()
  await expect(page.locator('.msg.mine .msg-time')).not.toHaveText('sending')
})

test('quick question works without an account', async ({ page }) => {
  await page.goto('/contact#question')
  await page.getByLabel('Name').fill('Walk In')
  await page.getByLabel('Email').fill(`walk-${unique()}@example.test`)
  await page.getByLabel('Your question').fill('Do you make booking websites?')
  await page.getByRole('button', { name: 'Send question' }).click()
  await expect(page.getByText('Got it, thank you')).toBeVisible()
})

test('owner sees the inquiry, turns it into a project, and the client sees it', async ({
  page,
  browser,
}) => {
  test.setTimeout(60_000)
  // A client sends an inquiry.
  const client = await browser.newPage()
  const email = `client-${unique()}@example.test`
  await client.request.post('/api/auth/register', {
    data: { name: 'Lia Client', email, password: PASSWORD },
    headers: { origin: 'http://127.0.0.1:4173' },
  })
  await client.request.post('/api/inquiries', {
    data: { businessName: 'Lia Flowers', details: 'Flower shop that wants a simple site.' },
    headers: { origin: 'http://127.0.0.1:4173' },
  })

  await owner(page)
  await page.getByRole('link', { name: 'Inquiries' }).first().click()
  await page.getByRole('link', { name: 'Lia Flowers' }).click()
  await page.getByRole('button', { name: 'Make it a project' }).click()
  await page.getByRole('button', { name: 'Create project' }).click()
  await page.waitForURL(/\/app\/projects\//)
  await expect(page.getByRole('heading', { level: 1, name: 'Lia Flowers' })).toBeVisible()
  await page.getByRole('tab', { name: /Tasks/ }).click()
  await page.getByLabel('New task').fill('Collect flower photos')
  await page.getByLabel('New task').press('Enter')
  await expect(page.getByText('Collect flower photos')).toBeVisible()

  // The client (still signed in from sign-up) sees their project, but no team-only tabs.
  await client.goto('/login')
  await client.waitForURL('**/app')
  await client
    .getByRole('link', { name: /Lia Flowers/ })
    .first()
    .click()
  await expect(client.getByRole('tab', { name: 'Overview' })).toBeVisible()
  await expect(client.getByRole('tab', { name: /Tasks/ })).toHaveCount(0)
  await expect(client.getByRole('tab', { name: /Team chat/ })).toHaveCount(0)
})

test('signed-out visitors are sent to sign in, then back', async ({ page }) => {
  await page.goto('/app/messages')
  await expect(page).toHaveURL(/\/login\?next=%2Fapp%2Fmessages/)
})

test('phone menu opens, closes with Escape, and nothing scrolls sideways @mobile', async ({
  page,
}) => {
  await page.goto('/')
  await noOverflow(page)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.locator('#mobile-nav')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mobile-nav')).toHaveCount(0)
  for (const path of ['/templates', '/templates/frame', '/contact', '/faq']) {
    await page.goto(path)
    await noOverflow(page)
  }
})
