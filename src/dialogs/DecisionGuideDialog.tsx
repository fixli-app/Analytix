import { useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { recommendAnalyses, type AnalysisGoal } from '../stats/decisionGuide'

interface DecisionGuideDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DecisionGuideDialog({ open, onOpenChange }: DecisionGuideDialogProps) {
  const [goal, setGoal] = useState<AnalysisGoal>('compare-means')
  const [groupCount, setGroupCount] = useState('2')
  const recommendations = useMemo(
    () => recommendAnalyses(goal, Number(groupCount)),
    [goal, groupCount],
  )

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Analysis decision guide</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Choose a goal and see practical analysis recommendations.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <div className="decision-guide-hero">
            <span>START HERE</span>
            <strong>Choose what you want to learn from the data.</strong>
          </div>
          <div className="dialog-grid">
            <label className="dialog-field">
              <span>Analysis goal</span>
              <select
                value={goal}
                onChange={(event) => setGoal(event.target.value as AnalysisGoal)}
              >
                <option value="compare-means">Compare means</option>
                <option value="compare-proportions">Compare proportions</option>
                <option value="normality">Test normality</option>
                <option value="variation">Compare variation</option>
                <option value="relationship">Measure relationship</option>
                <option value="control">Monitor control</option>
                <option value="capability">Assess capability</option>
                <option value="msa">Study measurement system</option>
                <option value="survival">Analyze time-to-event</option>
                <option value="forecast">Forecast ordered data</option>
              </select>
            </label>
            <label className="dialog-field">
              <span>Number of groups</span>
              <input
                type="number"
                min="1"
                max="20"
                step="1"
                value={groupCount}
                onChange={(event) => setGroupCount(event.target.value)}
              />
            </label>
          </div>
          <div className="decision-results">
            {recommendations.map((recommendation) => (
              <section className="decision-result" key={recommendation.id}>
                <span className="decision-result-index">
                  {String(recommendations.indexOf(recommendation) + 1).padStart(2, '0')}
                </span>
                <h3>{recommendation.name}</h3>
                <p>{recommendation.reason}</p>
                <small>
                  {recommendation.verificationStatus === 'fixture-tested'
                    ? 'Fixture tested'
                    : 'Not externally verified'}
                </small>
              </section>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
