import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Business, CatalogCampaign, CatalogProduct } from '../lib/database.types'

vi.mock('../lib/catalog-campaigns', async importOriginal => ({
  ...await importOriginal<typeof import('../lib/catalog-campaigns')>(),
  saveCatalogCampaign: vi.fn(),
}))

import { saveCatalogCampaign } from '../lib/catalog-campaigns'
import { CampaignWizard } from './CampaignWizard'

const business: Business = {
  id: 'business-1', owner_id: 'owner-1', name: 'Tienda', logo_path: null, slogan: '', description: '', whatsapp: '', email: '', address: '', currency: 'NIO',
  default_deposit_type: 'percentage', default_deposit_value: 50, default_document_format: 'a4', show_slogan_on_documents: true, show_description_on_documents: true,
  show_whatsapp_on_documents: true, show_email_on_documents: true, show_address_on_documents: true, document_footer_message: '',
  catalog_slug: null, public_catalog_enabled: false, public_catalog_show_whatsapp: false, public_catalog_logo_path: null, created_at: '', updated_at: '',
}
const product: CatalogProduct = {
  id: 'product-1', business_id: business.id, name: 'Tres Leches', category: 'Pasteles', description: '', unit_label: 'pastel', default_unit_price: 850,
  default_portions: null, default_flavor: '', default_filling: '', default_decoration: '', default_extras: '', is_active: true,
  image_path: null, is_public: true, public_price_mode: 'exact', public_sort_order: 0, created_at: '', updated_at: '',
}
const saveMock = vi.mocked(saveCatalogCampaign)

describe('CampaignWizard recoverable save errors', () => {
  beforeEach(() => {
    saveMock.mockReset()
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:campaign-test') })
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
  })
  afterEach(() => cleanup())

  it('keeps the complete draft and retries publication after a network error', async () => {
    saveMock.mockRejectedValueOnce(new Error('Failed to fetch')).mockResolvedValueOnce({ id: 'campaign-1' } as CatalogCampaign)
    const onSaved = vi.fn()
    render(<CampaignWizard business={business} products={[product]} campaign={null} onCancel={vi.fn()} onSaved={onSaved} />)

    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Seleccionar Tres Leches' }))
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))
    fireEvent.change(screen.getByLabelText('Porcentaje de descuento'), { target: { value: '25' } })
    fireEvent.change(screen.getByLabelText('Nombre de la campaña'), { target: { value: 'Fin de semana dulce' } })
    fireEvent.change(screen.getByLabelText('Descripción comercial'), { target: { value: 'Oferta de prueba' } })
    fireEvent.change(screen.getByLabelText('Badge de promoción'), { target: { value: '25% OFF' } })
    const image = new File(['banner'], 'banner.png', { type: 'image/png' })
    fireEvent.change(screen.getByLabelText('Subir imagen de campaña'), { target: { files: [image] } })
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))
    fireEvent.change(screen.getByLabelText('Fecha de inicio'), { target: { value: '2026-11-27' } })
    fireEvent.change(screen.getByLabelText('Fecha de finalización'), { target: { value: '2026-11-29' } })
    fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Publicar promoción' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Publicar promoción' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No pudimos publicar la promoción')
    expect(alert).toHaveTextContent('No pudimos conectar.')
    expect(screen.getByRole('heading', { name: 'Fin de semana dulce' })).toBeVisible()
    expect(screen.getByRole('img', { name: 'Imagen de Fin de semana dulce' })).toBeVisible()
    expect(onSaved).not.toHaveBeenCalled()
    expect(saveMock.mock.calls[0][0]).toMatchObject({
      productIds: [product.id], imageFile: image,
      values: { name: 'Fin de semana dulce', description: 'Oferta de prueba', badge_text: '25% OFF', percentage_discount: 25, starts_on: '2026-11-27', ends_on: '2026-11-29', active: true },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Intentar de nuevo' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith('La promoción quedó publicada.'))
    expect(saveMock.mock.calls[1][0]).toEqual(saveMock.mock.calls[0][0])
  })
})
