import { useMemo, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Download, FileText, Printer, X } from 'lucide-react'
import { jsPDF } from 'jspdf'
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx'

export interface ReportSection {
  id: string
  title: string
  body: string
}

interface ReportBuilderDialogProps {
  open: boolean
  appName: string
  sections: ReportSection[]
  onOpenChange: (open: boolean) => void
}

export function ReportBuilderDialog({
  open,
  appName,
  sections,
  onOpenChange,
}: ReportBuilderDialogProps) {
  const [title, setTitle] = useState('MeanStat analysis report')
  const [subtitle, setSubtitle] = useState('Analysis summary')

  const reportHtml = useMemo(() => {
    const sectionHtml = sections
      .map(
        (section) =>
          `<section><h2>${escapeHtml(section.title)}</h2><div>${escapeHtml(section.body).replace(/\n/g, '<br/>')}</div></section>`,
      )
      .join('')
    return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>@page{margin:20mm}body{font-family:Arial,sans-serif;color:#173128;margin:0}header{border-bottom:2px solid #2f7861;padding-bottom:12px;margin-bottom:18px}h1{margin:0;font-size:26px}h2{font-size:16px;margin-top:22px}section{break-inside:avoid;margin-bottom:16px}.meta{color:#66766f;font-size:12px}.footer{margin-top:24px;padding-top:8px;border-top:1px solid #ccd5cf;color:#66766f;font-size:10px}</style></head><body><header><h1>${escapeHtml(title)}</h1><div class="meta">${escapeHtml(subtitle)} · ${escapeHtml(appName)} · ${escapeHtml(new Date().toLocaleString())}</div></header>${sectionHtml}<div class="footer">MeanStat report · Results remain unverified until compared with documented reference values.</div></body></html>`
  }, [appName, sections, subtitle, title])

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
              <input value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="dialog-field">
              <span>Subtitle</span>
              <input value={subtitle} onChange={(event) => setSubtitle(event.target.value)} />
            </label>
          </div>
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
              </section>
            ))}
          </div>
          <div className="dialog-actions">
            <button
              className="dialog-button secondary"
              type="button"
              onClick={() => void downloadPdf()}
            >
              <FileText size={15} />
              PDF
            </button>
            <button
              className="dialog-button secondary"
              type="button"
              onClick={() => void downloadDocx()}
            >
              <FileText size={15} />
              DOCX
            </button>
            <button className="dialog-button secondary" type="button" onClick={printReport}>
              <Printer size={15} />
              Print / PDF
            </button>
            <button
              className="dialog-button secondary"
              type="button"
              onClick={() => download(`${safeName(title)}.doc`, 'application/msword')}
            >
              <FileText size={15} />
              Word-compatible DOC
            </button>
            <button
              className="dialog-button primary"
              type="button"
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
