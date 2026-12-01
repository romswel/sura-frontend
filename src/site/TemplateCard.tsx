import { Link } from 'react-router'
import type { Template } from '../lib/types'
import { TemplatePreview } from '../ui/TemplatePreview'
import { Icon } from '../ui/Icon'

export function TemplateCard({
  t,
  saved,
  onSave,
}: {
  t: Template
  saved?: boolean
  onSave?: (t: Template) => void
}) {
  return (
    <article className="tcard">
      <Link
        to={`/templates/${t.slug}`}
        className="tcard-link"
        aria-label={`${t.name}, ${t.category} template`}
      >
        <div className="tcard-frame">
          <TemplatePreview template={t} />
        </div>
        <div className="tcard-body">
          <div className="row-between">
            <h3>{t.name}</h3>
            <span className="tag">{t.category}</span>
          </div>
          <p className="muted">{t.summary}</p>
        </div>
      </Link>
      {onSave && (
        <button
          type="button"
          className={`icon-btn tcard-save ${saved ? 'on' : ''}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${t.name} from saved` : `Save ${t.name}`}
          onClick={() => onSave(t)}
        >
          <Icon name="bookmark" size={17} />
        </button>
      )}
    </article>
  )
}
