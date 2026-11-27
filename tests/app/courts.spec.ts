import { expect } from '@playwright/test'
import { test } from './setup/ourTest'
import type { WorldEventPairs } from './setup/wordlyTest'

const participants = [
  { id: 'p-alice', userId: 'u-alice', user: { name: 'Alice', firstName: 'Alice', lastName: 'Wonderland', elo: 1500 } },
  { id: 'p-bob', userId: 'u-bob', user: { name: 'Bob', firstName: 'Bob', lastName: 'Johnson', elo: 1600 } },
  { id: 'p-carol', userId: 'u-carol', user: { name: 'Carol', firstName: 'Carol', lastName: 'White', elo: 1400 } },
  { id: 'p-dave', userId: 'u-dave', user: { name: 'Dave', firstName: 'Dave', lastName: 'Smith', elo: 1550 } },
  { id: 'p-eve', userId: 'u-eve', user: { name: 'Eve', firstName: 'Eve', lastName: 'Brown', elo: 1450 } },
  { id: 'p-frank', userId: 'u-frank', user: { name: 'Frank', firstName: 'Frank', lastName: 'Miller', elo: 1300 } },
]

async function openCourts(page: import('@playwright/test').Page, world: import('./setup/wordlyTest').World) {
  world.givenEvents([
    { id: 'evt-1', title: 'Morning Padel', participants },
  ])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()
  return page.getByRole('dialog')
}

test('actions menu offers the courts option', async ({ page, world }) => {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()

  await expect(page.getByRole('menuitem', { name: 'Courts' })).toBeVisible()
})

test('courts dialog groups participants by elo desc into courts of 4 by default', async ({ page, world }) => {
  const dialog = await openCourts(page, world)

  await expect(dialog.getByTestId('court-1')).toContainText('Court 1')
  await expect(dialog.getByTestId('court-2')).toContainText('Court 2')

  const court1Names = dialog.getByTestId('court-1').locator('.court-player-name')
  await expect(court1Names).toHaveText(['Bob', 'Dave', 'Alice', 'Eve'])
  const court1Elos = dialog.getByTestId('court-1').locator('.court-player-elo')
  await expect(court1Elos).toHaveText(['1600', '1550', '1500', '1450'])

  const court2Names = dialog.getByTestId('court-2').locator('.court-player-name')
  await expect(court2Names).toHaveText(['Carol', 'Frank'])
})

test('courts dialog can switch to courts of 5', async ({ page, world }) => {
  const dialog = await openCourts(page, world)

  await dialog.getByTestId('court-size-5').click()

  const court1Names = dialog.getByTestId('court-1').locator('.court-player-name')
  await expect(court1Names).toHaveText(['Bob', 'Dave', 'Alice', 'Eve', 'Carol'])
  const court2Names = dialog.getByTestId('court-2').locator('.court-player-name')
  await expect(court2Names).toHaveText(['Frank'])
})

test('courts dialog closes', async ({ page, world }) => {
  const dialog = await openCourts(page, world)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)
})

test('courts dialog shows the waitlist size', async ({ page, world }) => {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants, waitlistCount: 2 }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('waitlist-count')).toHaveText('Waitlist: 2')
})

test('courts dialog shows a zero waitlist size when there is no waitlist', async ({ page, world }) => {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants, waitlistCount: 0 }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('waitlist-count')).toHaveText('Waitlist: 0')
})

test('courts dialog shows participant name directly', async ({ page, world }) => {
  const dialog = await openCourts(page, world)

  const alice = dialog.getByTestId('court-player-p-alice')
  await expect(alice.locator('.court-player-name')).toHaveText('Alice')
})

test('participant name links to its sunsetpadel profile', async ({ page, world }) => {
  const dialog = await openCourts(page, world)

  const alice = dialog.getByTestId('court-player-p-alice')
  await expect(alice.locator('.court-player-name-link')).toHaveAttribute('href', 'https://sunsetpadel.at/players/u-alice')
})

test('participant name displays the user name directly', async ({ page, world }) => {
  const abbreviated = [
    { id: 'p-mykola', userId: 'u-mykola', user: { name: 'Mykola G.', elo: 1416 } },
  ]
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants: abbreviated }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  const mykola = page.getByRole('dialog').getByTestId('court-player-p-mykola')
  await expect(mykola.locator('.court-player-name-link')).toHaveText('Mykola G.')
})

test('participant profile link is keyboard accessible', async ({ page, world, context }) => {
  const dialog = await openCourts(page, world)

  const alice = dialog.getByTestId('court-player-p-alice')
  const link = alice.getByRole('link', { name: 'Alice' })
  await expect(link).toBeVisible()

  const [newPage] = await Promise.all([
    context.waitForEvent('page'),
    link.press('Enter'),
  ])
  await expect(newPage).toHaveURL('https://sunsetpadel.at/players/u-alice')
})

test('courts dialog marks premium participants with a badge', async ({ page, world }) => {
  const withPremium = [
    { id: 'p-alice', userId: 'u-alice', premiumSubscriptionId: 'sub-1', user: { name: 'Alice', firstName: 'Alice', lastName: '', elo: 1500 } },
    { id: 'p-bob', userId: 'u-bob', premiumSubscriptionId: null, user: { name: 'Bob', firstName: 'Bob', lastName: '', elo: 1600 } },
  ]
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants: withPremium }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('court-player-p-alice').getByTestId('premium-badge')).toBeVisible()
  await expect(dialog.getByTestId('court-player-p-bob').getByTestId('premium-badge')).toHaveCount(0)
})

test('highlights the court of the current user', async ({ page, world }) => {
  const withMine = [
    ...participants,
    { id: 'p-me', userId: 'user-1', user: { name: 'Me', firstName: 'Me', lastName: '', elo: 1700 } },
  ]
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants: withMine }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByTestId('court-1')).toHaveClass(/court-card-mine/)
  await expect(dialog.getByTestId('court-1')).toContainText('mine')
  await expect(dialog.getByTestId('court-2')).not.toHaveClass(/court-card-mine/)
})

async function openCourtsWithDescription(page: import('@playwright/test').Page, world: import('./setup/wordlyTest').World, description: string) {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', description }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()
  return page.getByRole('dialog')
}

test('shows ladder format indicator for a ladder description', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'Climb the Ladder format event details')
  await expect(dialog.getByTestId('event-format-indicator')).toHaveText('ladder')
})

test('shows king format indicator for a king of the court description', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'King of the Court tournament')
  await expect(dialog.getByTestId('event-format-indicator')).toHaveText('king')
})

test('shows unknown format indicator otherwise', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'Casual padel evening')
  await expect(dialog.getByTestId('event-format-indicator')).toHaveText('unknown')
})

test('clicking the format indicator pops up the description', async ({ page, world }) => {
  const description = 'Climb the Ladder format - start on court 4 and move up'
  const dialog = await openCourtsWithDescription(page, world, description)

  await dialog.getByTestId('event-format-indicator').click()

  await expect(page.getByTestId('event-format-description')).toContainText(description)
})

test('description popup stays open until clicked away', async ({ page, world }) => {
  const description = 'Climb the Ladder format - start on court 4 and move up'
  await page.clock.install()
  const dialog = await openCourtsWithDescription(page, world, description)

  await dialog.getByTestId('event-format-indicator').click()
  const popup = page.getByTestId('event-format-description')
  await expect(popup).toContainText(description)
  await expect(popup).toBeVisible()
  await page.clock.fastForward(3000)
  await expect(popup).toBeVisible()

  await page.mouse.click(10, 10)
  await expect(popup).toHaveCount(0)
})

test('preselects 5 players per court for king format and allows switching', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'King of the Court tournament')

  await expect(dialog.getByTestId('court-size-5')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByTestId('court-size-4')).toHaveAttribute('aria-pressed', 'false')

  await dialog.getByTestId('court-size-4').click()

  await expect(dialog.getByTestId('court-size-4')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByTestId('court-size-5')).toHaveAttribute('aria-pressed', 'false')
})

test('preselects 4 players per court for ladder format', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'Climb the Ladder format event')

  await expect(dialog.getByTestId('court-size-4')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByTestId('court-size-5')).toHaveAttribute('aria-pressed', 'false')
})

test('preselects 4 players per court for unknown format', async ({ page, world }) => {
  const dialog = await openCourtsWithDescription(page, world, 'Casual padel evening')

  await expect(dialog.getByTestId('court-size-4')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByTestId('court-size-5')).toHaveAttribute('aria-pressed', 'false')
})

function withBobElo(elo: number) {
  return participants.map((p) => (p.userId === 'u-bob' ? { ...p, user: { ...p.user, elo } } : p))
}

test('dragging the courts content down refreshes the event details', async ({ page, world }) => {
  const dialog = await openCourts(page, world)
  const content = dialog.getByTestId('courts-dialog-content')
  const box = (await content.boundingBox())!

  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants: withBobElo(1900) }])

  await page.mouse.move(box.x + 8, box.y + 8)
  await page.mouse.down()
  await page.mouse.move(box.x + 8, box.y + 200, { steps: 10 })

  await expect(dialog.getByTestId('courts-refresh-indicator')).toContainText('Release to refresh')

  await page.mouse.up()

  await expect(dialog.getByTestId('court-player-p-bob').locator('.court-player-elo')).toHaveText('1900')
})

test('pulling the courts content down on touch refreshes the event details', async ({ page, world }) => {
  const dialog = await openCourts(page, world)
  const content = dialog.getByTestId('courts-dialog-content')

  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', participants: withBobElo(1900) }])

  await content.evaluate((el) => {
    const touch = (y: number) => new Touch({ identifier: 1, target: el, clientX: 40, clientY: y })
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [touch(20)], targetTouches: [touch(20)], changedTouches: [touch(20)] }))
    el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [touch(200)], targetTouches: [touch(200)], changedTouches: [touch(200)] }))
  })

  await expect(dialog.getByTestId('courts-refresh-indicator')).toContainText('Release to refresh')

  await content.evaluate((el) => {
    const touch = (y: number) => new Touch({ identifier: 1, target: el, clientX: 40, clientY: y })
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [touch(200)] }))
  })

  await expect(dialog.getByTestId('court-player-p-bob').locator('.court-player-elo')).toHaveText('1900')
})

const fixedPairs: WorldEventPairs = {
  pairs: [
    {
      id: '2de6839b-223d-4e4b-aede-a7669cbf3de7',
      combinedElo: 4572,
      seed: 1,
      group: 'Advanced',
      players: [
        { userId: '3f7428bb-5631-4318-9d8a-257ffbfc24b1', name: 'Michael Pf.', elo: 2632 },
        { userId: '372338cb-fb45-4c87-a297-a334f778c258', name: 'Balazs M.', elo: 1940 },
      ],
    },
    {
      id: '41997a72-c05a-4d11-9a1b-1aca5ce4d294',
      combinedElo: 4227,
      seed: 2,
      group: 'Advanced',
      players: [
        { userId: '6ec85080-9b94-4249-980f-e5ffb8f3ae6c', name: 'Felix B.', elo: 2016 },
        { userId: 'df2dd9c7-b11b-4fe9-a0f0-caa1650e6b7a', name: 'Georgii V.', elo: 2211 },
      ],
    },
  ],
  solo: [{ userId: 'solo-1', name: 'Solo Player', elo: 1800 }],
  pairCount: 18,
  minPairs: 4,
  maxPairs: 20,
  advancedGroupSize: 10,
  drawReady: true,
  drawBlockedReason: null,
}

async function openFixedPairsCourts(page: import('@playwright/test').Page, world: import('./setup/wordlyTest').World, formatConfig: { pairingStrategy: string } | string = { pairingStrategy: 'FIXED_PAIRS' }) {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', formatConfig, participants }])
  world.givenEventPairs('evt-1', fixedPairs)
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()
  return page.getByRole('dialog')
}

test('fixed pairs events show the pairs table by default', async ({ page, world }) => {
  const dialog = await openFixedPairsCourts(page, world)

  await expect(dialog.getByTestId('court-size-pairs')).toHaveAttribute('aria-pressed', 'true')
  const table = dialog.getByTestId('pairs-table')
  await expect(table).toBeVisible()
  await expect(table.locator('th')).toHaveText(['Seed', 'Group', 'Players', 'Combined ELO'])
  await expect(table.locator('tbody tr')).toHaveCount(2)

  const firstPair = table.getByTestId('pair-1')
  await expect(firstPair.getByTestId('pair-seed')).toHaveText('1')
  await expect(firstPair.getByTestId('pair-group')).toHaveText('Advanced')
  await expect(firstPair.locator('.pair-player-name')).toHaveText(['Michael Pf.', 'Balazs M.'])
  await expect(firstPair.locator('.pair-player-elo')).toHaveText(['2632', '1940'])
  await expect(firstPair.getByTestId('pair-combined-elo')).toHaveText('4572')

  const secondPair = table.getByTestId('pair-2')
  await expect(secondPair.getByTestId('pair-seed')).toHaveText('2')
  await expect(secondPair.locator('.pair-player-name')).toHaveText(['Felix B.', 'Georgii V.'])
  await expect(secondPair.getByTestId('pair-combined-elo')).toHaveText('4227')
})

test('fixed pairs events show the solo players as JSON below the table', async ({ page, world }) => {
  const dialog = await openFixedPairsCourts(page, world)

  const solo = dialog.getByTestId('solo-json')
  await expect(solo).toHaveText(/"name": "Solo Player"/)
  await expect(solo).toContainText('"elo": 1800')
})

test('a JSON string formatConfig also selects the pairs view', async ({ page, world }) => {
  const dialog = await openFixedPairsCourts(page, world, JSON.stringify({ pairingStrategy: 'FIXED_PAIRS' }))

  await expect(dialog.getByTestId('court-size-pairs')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByTestId('pairs-table')).toBeVisible()
})

test('pairs are fetched with the event id', async ({ page, world }) => {
  const pairRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('event-pairs')) pairRequests.push(request.url())
  })

  await openFixedPairsCourts(page, world)

  await expect.poll(() => pairRequests).toEqual([
    'http://localhost:5173/dev-proxy/.netlify/functions/event-pairs?eventId=evt-1',
  ])
})

test('fixed pairs events can switch back to the regular courts view', async ({ page, world }) => {
  const dialog = await openFixedPairsCourts(page, world)

  await dialog.getByTestId('court-size-4').click()

  await expect(dialog.getByTestId('court-1')).toBeVisible()
  await expect(dialog.getByTestId('pairs-table')).toHaveCount(0)
  await expect(dialog.getByTestId('court-size-pairs')).toHaveAttribute('aria-pressed', 'false')

  await dialog.getByTestId('court-size-pairs').click()

  await expect(dialog.getByTestId('pairs-table')).toBeVisible()
  await expect(dialog.getByTestId('court-1')).toHaveCount(0)
})

test('fixed pairs events show an error when pairs cannot be loaded', async ({ page, world }) => {
  world.givenEvents([{ id: 'evt-1', title: 'Morning Padel', formatConfig: { pairingStrategy: 'FIXED_PAIRS' } }])
  await page.goto('/')
  await page.getByTestId('fetch-events-button').click()
  await expect(page.getByText('Morning Padel')).toBeVisible()

  await page.getByTestId('event-actions-button').first().click()
  await page.getByRole('menuitem', { name: 'Courts' }).click()

  await expect(page.getByTestId('pairs-error')).toContainText('Failed to load pairs')
})

test('regular courts events do not fetch pairs', async ({ page, world }) => {
  const pairRequests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('event-pairs')) pairRequests.push(request.url())
  })

  const dialog = await openCourts(page, world)

  await expect(dialog.getByTestId('court-1')).toBeVisible()
  await expect(dialog.getByTestId('court-size-pairs')).toHaveCount(0)
  expect(pairRequests).toEqual([])
})

test('pulling down refreshes the pairs', async ({ page, world }) => {
  const dialog = await openFixedPairsCourts(page, world)
  const content = dialog.getByTestId('courts-dialog-content')
  const box = (await content.boundingBox())!

  world.givenEventPairs('evt-1', {
    ...fixedPairs,
    pairs: [{ ...fixedPairs.pairs[0], combinedElo: 5000 }],
  })

  await page.mouse.move(box.x + 8, box.y + 8)
  await page.mouse.down()
  await page.mouse.move(box.x + 8, box.y + 200, { steps: 10 })
  await page.mouse.up()

  await expect(dialog.getByTestId('pair-1').getByTestId('pair-combined-elo')).toHaveText('5000')
})
