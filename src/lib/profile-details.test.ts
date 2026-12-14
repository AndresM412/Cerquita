import { describe, expect, it } from 'vitest'
import { deliveryPointSchedule, deliveryText, paymentText } from './profile-details'

describe('textos del perfil', () => {
  it('lista pagos y entregas en español, ignorando valores desconocidos', () => {
    expect(paymentText(['efectivo', 'transferencia', 'tarjeta'])).toBe('Efectivo, transferencia y tarjeta')
    expect(deliveryText(['domicilio', 'otro', null])).toBe('Envío a domicilio')
    expect(paymentText([])).toBeNull()
  })

  it('arma días y horario de un punto de entrega', () => {
    expect(deliveryPointSchedule({ name: 'Parque', type: 'Punto público', days: ['Mar', 'Jue'], startTime: '16:00', endTime: '16:15' }))
      .toBe('Mar y Jue · 4 pm – 4:15 pm')
    expect(deliveryPointSchedule({ name: 'Taller', type: 'Recolección', days: ['Sáb'] })).toBe('Sáb')
  })
})
