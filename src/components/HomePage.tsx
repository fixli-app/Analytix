import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { OfflineStatus } from './OfflineStatus'
import {
  ArrowRight,
  BarChart3,
  Database,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Layers3,
  MonitorDown,
  Share,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

interface HomePageProps {
  projectName: string
  hasExistingProject: boolean
  rowCount: number
  columnCount: number
  savedAt: Date | null
  toast: string
  onContinue: () => void
  onCreate: () => void
  onOpen: () => void
  onLocalBackup: () => void
  onBrowseSamples: () => void
  onAnalyze: () => void
  onImprove: () => void
  onVisualize: () => void
  onStartMethod: (method: string) => void
}

export function HomePage({
  projectName,
  hasExistingProject,
  rowCount,
  columnCount,
  savedAt,
  toast,
  onContinue,
  onCreate,
  onOpen,
  onLocalBackup,
  onBrowseSamples,
  onAnalyze,
  onImprove,
  onVisualize,
  onStartMethod,
}: HomePageProps) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installGuideOpen, setInstallGuideOpen] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [methodCategory, setMethodCategory] = useState<'statistics' | 'quality' | 'doe' | null>(
    null,
  )

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator &&
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
    setIsInstalled(standalone)

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    const onAppInstalled = () => {
      setInstallPrompt(null)
      setInstallGuideOpen(false)
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const installApp = async () => {
    if (!installPrompt) {
      setInstallGuideOpen(true)
      return
    }
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)

  const methodGroups = {
    statistics: {
      title: 'Statistical methods',
      description: 'Choose a test, model or exploratory method.',
      items: [
        'Descriptive statistics',
        'One-sample t-test',
        'Two-sample t-test',
        'Paired t-test',
        'Correlation',
        'Linear regression',
        'One-way ANOVA',
        'Nonparametric tests',
      ],
    },
    quality: {
      title: 'Quality & MSA',
      description: 'Explore capability, measurement and process-control methods.',
      items: [
        'Process capability',
        'Gage R&R',
        'Gage study',
        'Attribute agreement',
        'Control charts',
        'Acceptance sampling',
        'Quality toolkit',
      ],
    },
    doe: {
      title: 'DOE & time series',
      description: 'Plan experiments and analyze trends over time.',
      items: [
        'Two-level factorial',
        'Response surface',
        'General linear model',
        'Time series analysis',
        'Survival analysis',
        'Power and sample size',
      ],
    },
  } as const
  const selectedMethodGroup = methodCategory ? methodGroups[methodCategory] : null

  return (
    <main className="home-page">
      <header className="home-header">
        <a className="home-brand" href="#home" aria-label="MeanStat home">
          <img className="home-brand-mark" src="/meanstat-icon.svg" alt="" />
          <span>
            <strong>
              Mean<span>Stat</span>
            </strong>
            <small>Statistical Analysis &amp; Quality Tools</small>
          </span>
        </a>
        <div className="home-header-actions">
          <OfflineStatus />
          <span className="home-local-badge">
            <ShieldCheck size={15} /> Local workspace
          </span>
          <button className="home-install-button" type="button" onClick={onLocalBackup}>
            <ShieldCheck size={15} /> Local backup
          </button>
          {!isInstalled && (
            <button className="home-install-button" type="button" onClick={installApp}>
              <Download size={15} /> Install app
            </button>
          )}
        </div>
      </header>

      <div className="home-layout">
        <section className="home-main">
          <p className="home-eyebrow">STATISTICAL WORKSPACE</p>
          <h1>Make the next decision with clearer data.</h1>
          <p className="home-intro">
            Build analyses from a familiar worksheet. Explore statistics, quality engineering,
            measurement systems and design of experiments in one local-first workspace.
          </p>

          {toast && (
            <p className="home-notice" role="status">
              {toast}
            </p>
          )}

          <section className="home-purpose-grid" aria-label="Choose a starting point">
            <button type="button" onClick={onAnalyze}>
              <span>01</span>
              <strong>Analyze data</strong>
              <small>Choose a method, run it, and compare output.</small>
            </button>
            <button type="button" onClick={onImprove}>
              <span>02</span>
              <strong>Improve quality</strong>
              <small>Use MSA, capability, control plans, and root-cause tools.</small>
            </button>
            <button type="button" onClick={onVisualize}>
              <span>03</span>
              <strong>Visualize and share</strong>
              <small>Build charts, dashboards, and clear reports.</small>
            </button>
          </section>

          <div className="home-primary-actions">
            {hasExistingProject && (
              <button className="home-continue" type="button" onClick={onContinue}>
                <span className="home-action-icon">
                  <ArrowRight size={18} />
                </span>
                <span className="home-action-copy">
                  <strong>Continue {projectName}</strong>
                  <small>
                    {rowCount.toLocaleString()} rows · {columnCount} columns
                    {savedAt ? ` · Saved ${savedAt.toLocaleTimeString()}` : ''}
                  </small>
                </span>
                <ArrowRight className="home-action-end" size={17} />
              </button>
            )}
            <div className="home-action-row">
              <button
                className="home-action-button home-action-button-primary"
                type="button"
                onClick={onCreate}
              >
                <FilePlus2 size={17} /> Create a workbook
              </button>
              <button className="home-action-button" type="button" onClick={onOpen}>
                <FolderOpen size={17} /> Open project
              </button>
            </div>
          </div>

          <section className="home-examples" aria-labelledby="home-examples-title">
            <div className="home-section-heading">
              <div>
                <p className="home-eyebrow">START WITH DATA</p>
                <h2 id="home-examples-title">Explore an example</h2>
              </div>
              <button className="home-text-button" type="button" onClick={onBrowseSamples}>
                Browse datasets <ArrowRight size={14} />
              </button>
            </div>
            <div className="home-example-list">
              <button type="button" onClick={() => setMethodCategory('statistics')}>
                <span className="home-example-icon">
                  <BarChart3 size={17} />
                </span>
                <span>
                  <strong>Statistical methods</strong>
                  <small>Tests, regression and ANOVA</small>
                </span>
                <ArrowRight size={15} />
              </button>
              <button type="button" onClick={() => setMethodCategory('quality')}>
                <span className="home-example-icon home-example-icon-coral">
                  <Layers3 size={17} />
                </span>
                <span>
                  <strong>Quality &amp; MSA</strong>
                  <small>Capability, control charts and gage studies</small>
                </span>
                <ArrowRight size={15} />
              </button>
              <button type="button" onClick={() => setMethodCategory('doe')}>
                <span className="home-example-icon home-example-icon-gold">
                  <Database size={17} />
                </span>
                <span>
                  <strong>DOE &amp; time series</strong>
                  <small>Experiments, trends and forecasts</small>
                </span>
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
          <section className="home-guides" aria-labelledby="home-guides-title">
            <div className="home-section-heading">
              <div>
                <p className="home-eyebrow">LEARN WITH MEANSTAT</p>
                <h2 id="home-guides-title">Guides for your next question</h2>
              </div>
              <a className="home-guides-all" href="/guides/index.html">
                All guides <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
            <div className="home-guide-grid">
              <a href="/guides/hypothesis-testing.html">
                <strong>Choose a statistical test</strong>
                <span>Compare groups and interpret results.</span>
              </a>
              <a href="/guides/control-charts.html">
                <strong>Understand control charts</strong>
                <span>Explore variation and investigate signals.</span>
              </a>
              <a href="/guides/dmaic-root-cause.html">
                <strong>Improve with DMAIC</strong>
                <span>Structure a root-cause investigation.</span>
              </a>
              <a href="/guides/local-stickyboard.html">
                <strong>Organize ideas locally</strong>
                <span>Plan a workshop with Stickyboard.</span>
              </a>
            </div>
          </section>
        </section>

        <aside className="home-aside" aria-label="About MeanStat">
          <div className="home-aside-topline">
            <span>WORKSPACE OVERVIEW</span>
          </div>
          <h2>One place for the work behind the numbers.</h2>
          <div className="home-feature-list">
            <div>
              <BarChart3 size={17} />
              <span>
                <strong>Statistical analysis</strong>
                <small>Compare, model, forecast and validate</small>
              </span>
            </div>
            <div>
              <Layers3 size={17} />
              <span>
                <strong>Quality engineering</strong>
                <small>MSA, capability and process control</small>
              </span>
            </div>
            <div>
              <FileText size={17} />
              <span>
                <strong>Project workflow</strong>
                <small>Worksheets, sessions, reports and dashboards</small>
              </span>
            </div>
          </div>
          <div className="home-privacy-note">
            <ShieldCheck size={17} />
            <p>
              <strong>Your workbook stays in this browser.</strong>
              <br />
              Analysis runs locally. Your workbook is not uploaded by MeanStat; exports can be
              shared by you. <a href="/privacy.html">Data privacy</a>
            </p>
          </div>
          <footer className="home-footer">
            <a href="/guides/local-statistical-analysis.html" style={{ color: '#d8efe0' }}>
              Statistical analysis
            </a>{' '}
            ·{' '}
            <a href="/guides/process-capability.html" style={{ color: '#d8efe0' }}>
              Process capability
            </a>{' '}
            ·{' '}
            <a href="/guides/meanstat-and-spss.html" style={{ color: '#d8efe0' }}>
              MeanStat and SPSS
            </a>
            <br />
            Independent statistical software · Swedish-rooted, English interface
            <br />
            By Haris Hasanbegovic, Höganäs
          </footer>
        </aside>
      </div>

      <Dialog.Root
        open={selectedMethodGroup !== null}
        onOpenChange={(open) => !open && setMethodCategory(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content home-method-dialog">
            {selectedMethodGroup && (
              <>
                <div className="dialog-heading">
                  <div>
                    <Dialog.Title className="dialog-title">
                      {selectedMethodGroup.title}
                    </Dialog.Title>
                    <Dialog.Description className="dialog-description">
                      {selectedMethodGroup.description}
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button className="icon-button" type="button" aria-label="Close dialog">
                      <X size={16} />
                    </button>
                  </Dialog.Close>
                </div>
                <div className="home-method-grid" role="list">
                  {selectedMethodGroup.items.map((item, index) => (
                    <button
                      className="home-method-item"
                      type="button"
                      key={item}
                      onClick={() => {
                        setMethodCategory(null)
                        onStartMethod(item)
                      }}
                    >
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <strong>{item}</strong>
                      <ArrowRight size={15} />
                    </button>
                  ))}
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={installGuideOpen} onOpenChange={setInstallGuideOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay" />
          <Dialog.Content className="dialog-content install-guide-dialog">
            <div className="dialog-heading">
              <div>
                <Dialog.Title className="dialog-title">Install MeanStat</Dialog.Title>
                <Dialog.Description className="dialog-description">
                  Use MeanStat like a desktop or mobile app with a direct shortcut.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button className="icon-button" type="button" aria-label="Close dialog">
                  <X size={16} />
                </button>
              </Dialog.Close>
            </div>

            {isAppleMobile ? (
              <div className="install-guide-list">
                <div>
                  <Share size={18} />
                  <span>
                    <strong>In Safari</strong>
                    <small>Tap the Share button in the browser toolbar.</small>
                  </span>
                </div>
                <div>
                  <Smartphone size={18} />
                  <span>
                    <strong>Add to Home Screen</strong>
                    <small>Choose “Add to Home Screen”, then confirm with Add.</small>
                  </span>
                </div>
              </div>
            ) : (
              <div className="install-guide-list">
                <div>
                  <MonitorDown size={18} />
                  <span>
                    <strong>On Chrome or Edge</strong>
                    <small>
                      Open the browser menu and choose “Install MeanStat” or “Install app”.
                    </small>
                  </span>
                </div>
                <div>
                  <Download size={18} />
                  <span>
                    <strong>Desktop and mobile</strong>
                    <small>
                      The app appears in your app launcher and opens without browser tabs.
                    </small>
                  </span>
                </div>
              </div>
            )}

            <div className="dialog-actions">
              <Dialog.Close asChild>
                <button className="dialog-button primary" type="button">
                  Done
                </button>
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  )
}
