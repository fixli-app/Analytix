import { verificationForResult, verificationLabel } from '../stats/verification'

interface VerificationEvidenceProps {
  result: object
  onOpenRegistry: () => void
}

export function VerificationEvidence({ result, onOpenRegistry }: VerificationEvidenceProps) {
  const record = verificationForResult(result)

  return (
    <details className="result-verification">
      <summary>{verificationLabel(record)}</summary>
      <div className="result-verification-details">
        {record ? (
          <>
            <p>{record.note}</p>
            <p>
              Sources: {record.source.join(', ')}.
              {record.tolerance && ` Tolerance: ${record.tolerance}`}
            </p>
            <p>These checks do not verify this particular result or its assumptions.</p>
          </>
        ) : (
          <p>No verification details are linked to this result. Review it before reporting.</p>
        )}
        <button type="button" onClick={onOpenRegistry}>
          Open analysis status
        </button>
      </div>
    </details>
  )
}
