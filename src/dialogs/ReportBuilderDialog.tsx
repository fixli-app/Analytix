import { useEffect, useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Download, FileText, Printer, X } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { Document, Packer, Paragraph, HeadingLevel, ImageRun, TextRun } from 'docx'
import type { GraphModel } from '../charts/graphData'
import { exportGraphImage, imageDataUriToBytes } from '../charts/exportGraphImage'
import type { ReportSettings } from '../utils/reportSettings'

export interface ReportSection {
  id: string
  title: string
  body: string
  graphs?: { id: string; alt: string; model: GraphModel }[]
}

interface ReportBuilderDialogProps {
  open: boolean
  appName: string
  sections: ReportSection[]
  activeSectionId: string | null
  settings: ReportSettings
  onSettingsChange: (settings: ReportSettings) => void
  onOpenChange: (open: boolean) => void
}

export function ReportBuilderDialog({
  open,
  appName,
  sections: availableSections,
  activeSectionId,
  settings,
  onSettingsChange,
  onOpenChange,
}: ReportBuilderDialogProps) {
  const { title, subtitle, includeCharts, selectedIds } = settings
  const sections = useMemo(
    () =>
      selectedIds === null
        ? availableSections
        : availableSections.filter((section) => selectedIds.includes(section.id)),
    [availableSections, selectedIds],
  )
  const missingCount =
    selectedIds?.filter((id) => !availableSections.some((section) => section.id === id)).length ?? 0
  const [chartImages, setChartImages] = useState<Record<string, string>>({})
  const [chartLoading, setChartLoading] = useState(false)
  const [chartError, setChartError] = useState('')
  const charts = useMemo(() => sections.flatMap((section) => section.graphs ?? []), [sections])
  const exportDisabled = chartLoading || Boolean(chartError) || !sections.length || missingCount > 0

  useEffect(() => {
    if (!open || !includeCharts || charts.length === 0) {
      setChartImages({})
      setChartError('')
      setChartLoading(false)
      return
    }
    if (charts.length > 12) {
      setChartImages({})
      setChartError(
        'This report contains more than 12 charts. Turn off chart images or reduce the report size.',
      )
      setChartLoading(false)
      return
    }
    let active = true
    setChartLoading(true)
    setChartError('')
    void (async () => {
      const entries: [string, string][] = []
      for (const chart of charts) {
        entries.push([chart.id, await exportGraphImage(chart.model)])
        if (active) setChartImages(Object.fromEntries(entries))
      }
    })()
      .then(() => {
        if (active) setChartLoading(false)
      })
      .catch((error: unknown) => {
        if (active) {
          setChartImages({})
          setChartError(
            error instanceof Error
              ? `Could not prepare report charts: ${error.message}`
              : 'Could not prepare report charts.',
          )
        }
      })
      .finally(() => {
        if (active) setChartLoading(false)
      })
    return () => {
      active = false
    }
  }, [charts, includeCharts, open])

  const reportHtml = useMemo(() => {
    const sectionHtml = sections
      .map((section) => {
        const images = includeCharts
          ? (section.graphs ?? [])
              .map((chart) => {
                const image = chartImages[chart.id]
                return image
                  ? `<figure><img src="${image}" alt="${escapeHtml(chart.alt)}"><figcaption>${escapeHtml(chart.alt)}</figcaption></figure>`
                  : ''
              })
              .join('')
          : ''
        return `<section><h2>${escapeHtml(section.title)}</h2><div>${escapeHtml(section.body).replace(/\n/g, '<br/>')}</div>${images}</section>`
      })
      .join('')
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>@page{margin:20mm}body{font-family:Arial,sans-serif;color:#173128;margin:0}header{border-bottom:2px solid #2f7861;padding-bottom:12px;margin-bottom:18px}h1{margin:0;font-size:26px}h2{font-size:16px;margin-top:22px}section{break-inside:avoid;margin-bottom:16px}.meta{color:#66766f;font-size:12px}figure{margin:16px 0;break-inside:avoid}figure img{display:block;width:100%;height:auto}figcaption{color:#66766f;font-size:11px;margin-top:4px}.footer{margin-top:24px;padding-top:8px;border-top:1px solid #ccd5cf;color:#66766f;font-size:10px}</style></head><body><header><h1>${escapeHtml(title)}</h1><div class="meta">${escapeHtml(subtitle)} · ${escapeHtml(appName)} · ${escapeHtml(new Date().toLocaleString())}</div></header>${sectionHtml}<div class="footer">MeanStat report · Results remain unverified until compared with documented reference values.</div></body></html>`
  }, [appName, chartImages, includeCharts, sections, subtitle, title])

  function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function download(name: string, type: string) {
    const blob = new Blob([reportHtml], { type })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = name
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function downloadPdf() {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' })
    const margin = 48
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()
    let y = 48

    pdf.setFont('helvetica', 'bold')
    pdf.setFontSize(20)
    pdf.text(title, margin, y)
    y += 24
    pdf.setFont('helvetica', 'normal')
    pdf.setFontSize(10)
    pdf.setTextColor(90)
    pdf.text(`${subtitle} · ${appName} · ${new Date().toLocaleString()}`, margin, y)
    y += 28
    pdf.setTextColor(30)

    for (const section of sections) {
      if (y > pageHeight - 80) {
        pdf.addPage()
        y = 48
      }
      pdf.setFont('helvetica', 'bold')
      pdf.setFontSize(12)
      pdf.text(section.title, margin, y)
      y += 16
      pdf.setFont('helvetica', 'normal')
      pdf.setFontSize(9)
      const lines = pdf.splitTextToSize(section.body, pageWidth - margin * 2)
      for (const line of lines) {
        if (y > pageHeight - 48) {
          pdf.addPage()
          y = 48
        }
        pdf.text(line, margin, y)
        y += 12
      }
      y += 12
      if (includeCharts) {
        for (const chart of section.graphs ?? []) {
          const image = chartImages[chart.id]
          if (!image) continue
          const imageWidth = pageWidth - margin * 2
          const imageHeight = (imageWidth * 3) / 5
          if (y + imageHeight > pageHeight - 48) {
            pdf.addPage()
            y = 48
          }
          pdf.addImage(image, 'PNG', margin, y, imageWidth, imageHeight)
          y += imageHeight + 12
        }
      }
    }

    pdf.setFontSize(8)
    pdf.setTextColor(100)
    pdf.text(
      'MeanStat report · Results remain unverified until compared with documented reference values.',
      margin,
      pageHeight - 28,
    )
    downloadBlob(pdf.output('blob'), `${safeName(title)}.pdf`)
  }

  async function downloadDocx() {
    const document = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: title, heading: HeadingLevel.TITLE }),
            new Paragraph({
              children: [new TextRun(`${subtitle} · ${appName} · ${new Date().toLocaleString()}`)],
            }),
            ...sections.flatMap((section) => [
              new Paragraph({ text: section.title, heading: HeadingLevel.HEADING_1 }),
              new Paragraph({ text: section.body }),
              ...(includeCharts
                ? (section.graphs ?? []).flatMap((chart) => {
                    const image = chartImages[chart.id]
                    return image
                      ? [
                          new Paragraph({
                            children: [
                              new ImageRun({
                                type: 'png',
                                data: imageDataUriToBytes(image),
                                transformation: { width: 468, height: 280.8 },
                                altText: {
                                  title: chart.alt,
                                  description: chart.alt,
                                  name: chart.id,
                                },
                              }),
                            ],
                          }),
                          new Paragraph({ children: [new TextRun(chart.alt)] }),
                        ]
                      : []
                  })
                : []),
            ]),
            new Paragraph({
              text: 'MeanStat report · Results remain unverified until compared with documented reference values.',
            }),
          ],
        },
      ],
    })
    const blob = await Packer.toBlob(document)
    downloadBlob(blob, `${safeName(title)}.docx`)
  }

  function printReport() {
    const frame = document.createElement('iframe')
    frame.style.position = 'fixed'
    frame.style.right = '-10000px'
    document.body.append(frame)
    const frameWindow = frame.contentWindow
    if (!frameWindow) return
    frameWindow.document.open()
    frameWindow.document.write(reportHtml)
    frameWindow.document.close()
    frameWindow.focus()
    frameWindow.print()
    window.setTimeout(() => frame.remove(), 1000)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content report-builder-dialog">
          <div className="dialog-heading">
            <div>
              <Dialog.Title className="dialog-title">Report builder</Dialog.Title>
              <Dialog.Description className="dialog-description">
                Create a shareable analysis report from the current session.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button className="icon-button" type="button" aria-label="Close dialog">
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <div className="dialog-grid">
            <label className="dialog-field">
              <span>Report title</span>
              <input
                value={title}
                onChange={(event) => onSettingsChange({ ...settings, title: event.target.value })}
              />
            </label>
            <label className="dialog-field">
              <span>Subtitle</span>
              <input
                value={subtitle}
                onChange={(event) =>
                  onSettingsChange({ ...settings, subtitle: event.target.value })
                }
              />
            </label>
          </div>
          <fieldset className="report-selection">
            <legend>Analysis results in this report</legend>
            <p>
              Settings are saved locally, not as a separate report snapshot. Results remain in the
              analysis history, which keeps the latest 40 results. Export a complete backup to keep
              them.
            </p>
            <div className="report-selection-actions">
              <button
                className="dialog-button secondary"
                type="button"
                onClick={() => onSettingsChange({ ...settings, selectedIds: null })}
              >
                Include all results
              </button>
              <button
                className="dialog-button secondary"
                type="button"
                disabled={!activeSectionId}
                onClick={() =>
                  onSettingsChange({
                    ...settings,
                    selectedIds: activeSectionId ? [activeSectionId] : [],
                  })
                }
              >
                Use active result
              </button>
            </div>
            <div className="report-selection-list">
              {availableSections.map((section) => (
                <label key={section.id}>
                  <input
                    type="checkbox"
                    checked={selectedIds === null || selectedIds.includes(section.id)}
                    onChange={(event) => {
                      const current = selectedIds ?? availableSections.map((item) => item.id)
                      onSettingsChange({
                        ...settings,
                        selectedIds: event.target.checked
                          ? [...current, section.id]
                          : current.filter((id) => id !== section.id),
                      })
                    }}
                  />
                  {section.title}
                </label>
              ))}
            </div>
            {missingCount > 0 && (
              <p role="alert">
                {missingCount} selected result(s) are no longer in the analysis history. Restore a
                complete backup, or choose Include all results or Use active result to reset the
                selection.
              </p>
            )}
            {sections.length === 0 && <p>Select at least one result to export.</p>}
          </fieldset>
          <div className="report-preview">
            <header>
              <h1>{title}</h1>
              <p>
                {subtitle} · {appName}
              </p>
            </header>
            {sections.map((section) => (
              <section key={section.id}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
                {includeCharts &&
                  (section.graphs ?? []).map((chart) => (
                    <figure key={chart.id}>
                      {chartImages[chart.id] ? (
                        <img src={chartImages[chart.id]} alt={chart.alt} />
                      ) : (
                        <figcaption>{chartLoading ? 'Preparing chart…' : chart.alt}</figcaption>
                      )}
                    </figure>
                  ))}
              </section>
            ))}
          </div>
          <label className="report-include-charts">
            <input
              type="checkbox"
              checked={includeCharts}
              onChange={(event) =>
                onSettingsChange({ ...settings, includeCharts: event.target.checked })
              }
            />
            Include charts from the recorded analysis results
          </label>
          {chartLoading && <p role="status">Preparing report charts…</p>}
          {chartError && <p role="alert">{chartError}</p>}
          <div className="dialog-actions">
            <button
              className="dialog-button secondary"
              type="button"
              disabled={exportDisabled}
              onClick={() => void downloadPdf()}
            >
              <FileText size={15} />
              PDF
            </button>
            <button
              className="dialog-button secondary"
              type="button"
              disabled={exportDisabled}
              onClick={() => void downloadDocx()}
            >
              <FileText size={15} />
              DOCX
            </button>
            <button
              className="dialog-button secondary"
              type="button"
              disabled={exportDisabled}
              onClick={printReport}
            >
              <Printer size={15} />
              Print / PDF
            </button>
            <button
              className="dialog-button secondary"
              type="button"
              disabled={exportDisabled}
              onClick={() => download(`${safeName(title)}.doc`, 'application/msword')}
            >
              <FileText size={15} />
              Word-compatible DOC
            </button>
            <button
              className="dialog-button primary"
              type="button"
              disabled={exportDisabled}
              onClick={() => download(`${safeName(title)}.html`, 'text/html')}
            >
              <Download size={15} />
              HTML report
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeName(value: string): string {
  return value.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'meanstat-report'
}
