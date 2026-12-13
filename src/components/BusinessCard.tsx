import { Link } from 'react-router-dom'
import { whatsappLink } from '../lib/contact'
import type { BusinessSummary } from '../data/demo'
import { Icon } from './Icon'
import './business-card.css'

const DEMO_WHATSAPP = '+52 55 1234 5678'

type BusinessCardProps = {
  business: BusinessSummary
}

export function BusinessCard({ business }: BusinessCardProps) {
  const message = `Hola, vi ${business.name} en Cerquita. ¿Me puedes dar más información?`

  return (
    <article className="biz-card">
      <div className="biz-card-media">
        <img src={business.image} alt="" loading="lazy" />
        {business.badge && <span className="biz-card-badge">{business.badge}</span>}
      </div>

      <div className="biz-card-body">
        <div className="biz-card-title">
          <h3>{business.name}</h3>
          <span className="biz-card-rating">
            <Icon name="star" size={16} />
            {business.rating}
            {business.reviews !== undefined && (
              <span className="biz-card-reviews">({business.reviews})</span>
            )}
          </span>
        </div>

        <p className="biz-card-meta">
          <Icon name="pin" size={16} />
          {business.distance} · {business.zone}
        </p>

        {business.open === 'open' ? (
          <span className="biz-status is-open">
            <span className="biz-status-dot" />
            Abierto ahora
          </span>
        ) : (
          <span className="biz-status">
            <span className="biz-status-dot" />
            Cerrado · abre {business.opens}
          </span>
        )}

        {business.tags.length > 0 && (
          <div className="biz-tags">
            {business.tags.map((tag) => (
              <span
                key={tag}
                className={tag === 'Verificado' ? 'biz-tag is-verified' : 'biz-tag'}
              >
                {tag === 'Verificado' && <Icon name="check-circle" size={13} />}
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="biz-card-actions">
          <a
            className="biz-action biz-action-outline"
            href={whatsappLink(DEMO_WHATSAPP, message)}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="whatsapp" size={18} />
            WhatsApp
          </a>
          <Link className="biz-action biz-action-solid" to={`/negocio/${business.slug}`}>
            Ver perfil
          </Link>
        </div>
      </div>
    </article>
  )
}
