import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Business } from '../lib/database.types'

vi.mock('../lib/catalog-campaigns', async importOriginal => ({
  ...await importOriginal<typeof import('../lib/catalog-campaigns')>(),
  listCatalogCampaigns: vi.fn(),
}))

import { listCatalogCampaigns } from '../lib/catalog-campaigns'
import { CampaignsPanel } from './CampaignsPanel'

const business = { id: 'business-1' } as Business
const listCampaignsMock = vi.mocked(listCatalogCampaigns)

describe('CampaignsPanel request states', () => {
  beforeEach(() => listCampaignsMock.mockReset())
  afterEach(() => cleanup())

  it('shows a load error without rendering the empty state', async () => {
    listCampaignsMock.mockRejectedValueOnce(new Error('Campaign service unavailable'))

    const { container } = render(<CampaignsPanel business={business} products={[]} />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No pudimos cargar tus promociones')
    expect(alert).toHaveTextContent('La información no está disponible en este momento. Inténtalo nuevamente.')
    expect(alert.querySelector('.campaign-recovery-icon')).toBeInTheDocument()
    expect(container.querySelector('.campaign-empty-state')).not.toBeInTheDocument()
    expect(screen.queryByText('Agrega primero al menos un producto')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeVisible()
  })

  it('retries the failed request and restores the empty state', async () => {
    listCampaignsMock.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce([])

    render(<CampaignsPanel business={business} products={[]} />)
    await screen.findByRole('heading', { name: 'No pudimos cargar tus promociones' })
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByRole('heading', { name: 'Aún no has creado promociones' })).toBeVisible()
    expect(listCampaignsMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('heading', { name: 'No pudimos cargar tus promociones' })).not.toBeInTheDocument()
  })

  it('shows the empty state after a successful request with no campaigns', async () => {
    listCampaignsMock.mockResolvedValueOnce([])

    const { container } = render(<CampaignsPanel business={business} products={[]} />)

    expect(await screen.findByRole('heading', { name: 'Aún no has creado promociones' })).toBeVisible()
    expect(container.querySelector('.campaign-error-state')).not.toBeInTheDocument()
  })
})
