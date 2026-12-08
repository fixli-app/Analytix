import { useId, useState } from 'react'
import { ChevronDown, Lightbulb, X } from 'lucide-react'

interface QuickGuideProps {
  title: string
  summary: string
  steps: string[]
  tips?: string[]
  defaultOpen?: boolean
}

export function QuickGuide({
  title,
  summary,
  steps,
  tips = [],
  defaultOpen = false,
}: QuickGuideProps) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()

  return (
    <section className="quick-guide" aria-label={title}>
      <button
        className="quick-guide-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="quick-guide-icon" aria-hidden="true">
          <Lightbulb size={14} />
        </span>
        <span>
          <strong>{title}</strong>
          <small>{summary}</small>
        </span>
        <ChevronDown className={open ? 'open' : ''} size={15} />
      </button>
      {open && (
        <div className="quick-guide-panel" id={panelId}>
          <button
            className="quick-guide-close"
            type="button"
            aria-label="Close quick guide"
            onClick={() => setOpen(false)}
          >
            <X size={13} />
          </button>
          <ol>
            {steps.map((step, index) => (
              <li key={`${step}-${index}`}>
                <span>{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
          {tips.length > 0 && (
            <div className="quick-guide-tips">
              <strong>Useful tip</strong>
              <ul>
                {tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
