import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  FileText,
  LayoutDashboard,
  MapPin,
  Menu,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import './App.css'
import MarkdownView from './components/MarkdownView'
import { statusMeta, statusOptions } from './data'

const NAV_ITEMS = [
  { id: 'dashboard', label: '总览', icon: LayoutDashboard },
  { id: 'profile', label: '个人信息', icon: FileText },
  { id: 'applications', label: '投递管理', icon: BriefcaseBusiness },
]

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error(`服务返回了无法解析的内容（HTTP ${response.status}）。`)
  }
  if (!response.ok) throw new Error(payload.error || `请求失败（HTTP ${response.status}）。`)
  return payload
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function DashboardPage({ applications, loading, onNavigate, onOpenMaterials }) {
  const stats = useMemo(() => {
    const total = applications.length
    const active = applications.filter((a) => ['phone', 'interview', 'offer'].includes(a.status)).length
    const withMaterials = applications.filter((a) => Boolean(a.materialsFolder)).length
    const interviews = applications.filter((a) => ['interview', 'offer'].includes(a.status)).length
    return { total, active, withMaterials, interviews }
  }, [applications])

  const statusBreakdown = useMemo(() => {
    return statusOptions.map((opt) => ({
      ...opt,
      count: applications.filter((a) => a.status === opt.value).length,
    }))
  }, [applications])

  const recentApps = useMemo(() => applications.slice(0, 6), [applications])

  return (
    <section className="page">
      <header className="page-heading dashboard-heading">
        <div>
          <span className="eyebrow">CAREER DOSSIER · COMMAND CENTER</span>
          <h1>
            求职作战台 <em>Overview</em>
          </h1>
        </div>
        <div className="heading-action">
          <p>
            Agent 负责深度调研与材料生产，工作台负责事实沉淀、状态追踪与沉浸式阅读复盘。
          </p>
          <button type="button" className="button primary" onClick={() => onNavigate('applications')}>
            进入投递管理
            <ArrowUpRight size={15} />
          </button>
        </div>
      </header>

      <div className="kpi-grid">
        <article className="kpi-card kpi-primary" style={{ color: '#fff' }}>
          <div className="kpi-top">
            <span>总投递记录</span>
            <span className="kpi-index" style={{ color: 'rgba(255,255,255,.72)' }}>01</span>
          </div>
          <strong>{loading ? '—' : stats.total}</strong>
          <p style={{ color: 'rgba(255,255,255,.8)' }}>统一由 Agent 录入并去重落盘</p>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span>推进中</span>
            <span className="kpi-index">02</span>
          </div>
          <strong>{loading ? '—' : stats.active}</strong>
          <p>电话沟通 / 正式面试 / Offer</p>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span>已备面试材料</span>
            <span className="kpi-index">03</span>
          </div>
          <strong>{loading ? '—' : stats.withMaterials}</strong>
          <p>已关联 4-Tab 作战材料包</p>
        </article>

        <article className="kpi-card">
          <div className="kpi-top">
            <span>面试 &amp; Offer</span>
            <span className="kpi-index">04</span>
          </div>
          <strong>{loading ? '—' : stats.interviews}</strong>
          <p>进入核心评估阶段</p>
        </article>
      </div>

      <div className="dashboard-grid">
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <span className="eyebrow">PIPELINE STATUS</span>
              <h2>投递阶段分布</h2>
            </div>
          </div>
          <div className="status-breakdown">
            {statusBreakdown.map((item) => {
              const pct = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0
              return (
                <div key={item.value} className="breakdown-row">
                  <div className="breakdown-label">
                    <span className={`status-pill tone-${item.tone}`}>{item.label}</span>
                    <strong>{item.count}</strong>
                  </div>
                  <div className="breakdown-bar">
                    <div className={`breakdown-fill tone-${item.tone}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-header">
            <div>
              <span className="eyebrow">RECENT ACTIVITY</span>
              <h2>最近投递动态</h2>
            </div>
            <button type="button" className="button ghost small" onClick={() => onNavigate('applications')}>
              查看全部
            </button>
          </div>
          {recentApps.length === 0 ? (
            <div className="empty-box">
              <p>当前暂无投递记录。请通过 Agent（<code>interview-preparation</code>）新增投递并生成面试材料。</p>
            </div>
          ) : (
            <div className="recent-list">
              {recentApps.map((app) => {
                const meta = statusMeta[app.status] || statusMeta.applied
                return (
                  <div key={app.id} className="recent-item">
                    <div>
                      <strong>{app.role}</strong>
                      <span>
                        {app.company}
                        {app.city ? ` · ${app.city}` : ''}
                        {app.appliedAt ? ` · ${app.appliedAt}` : ''}
                      </span>
                    </div>
                    <div className="recent-actions">
                      <span className={`status-pill tone-${meta.tone}`}>{meta.label}</span>
                      {app.materialsFolder && (
                        <button
                          type="button"
                          className="button secondary small"
                          onClick={() => onOpenMaterials(app)}
                        >
                          <BookOpen size={14} />
                          查看材料
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </section>
  )
}

function ProfilePage({ profile, loading, error, onRefresh }) {
  return (
    <section className="page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">AUTHORITATIVE SOURCE · READ ONLY</span>
          <h1>
            个人信息 <em>Profile</em>
          </h1>
        </div>
        <div className="heading-action">
          <p>
            实时读取本地 <code>personal-statement/{profile?.filename || '冯嘉裕_产品经理_完整版.md'}</code>。如需调整深度内容，请直接编辑该 MD 文件或通过 Agent 同步。
          </p>
          <div className="profile-meta-actions">
            <button type="button" className="button secondary" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              {loading ? '刷新中…' : '刷新档案'}
            </button>
            {profile?.updatedAt && (
              <span className="meta-timestamp">最后更新：{formatDateTime(profile.updatedAt)}</span>
            )}
          </div>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="document-sheet">
        {loading && !profile ? (
          <div className="empty-box">正在从磁盘读取个人完整档案…</div>
        ) : (
          <MarkdownView content={profile?.content || ''} />
        )}
      </div>
    </section>
  )
}

function MaterialsReader({ application, onBack }) {
  const [data, setData] = useState(null)
  const [activeKey, setActiveKey] = useState('01')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadMaterials = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const payload = await requestJson(
        `/api/materials?folder=${encodeURIComponent(application.materialsFolder)}`,
      )
      setData(payload)
      setActiveKey((prev) => {
        const exists = payload.tabs?.some((t) => t.key === prev && t.content !== null)
        if (exists) return prev
        const firstAvailable = payload.tabs?.find((t) => t.content !== null)
        return firstAvailable ? firstAvailable.key : '01'
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载材料失败。')
    } finally {
      setLoading(false)
    }
  }, [application.materialsFolder])

  useEffect(() => {
    loadMaterials()
  }, [loadMaterials])

  const activeTab = useMemo(
    () => data?.tabs?.find((t) => t.key === activeKey) || null,
    [data, activeKey],
  )

  return (
    <section className="page materials-reader">
      <div className="reader-topbar">
        <button type="button" className="button secondary" onClick={onBack}>
          <ArrowLeft size={15} />
          返回投递列表
        </button>
        <div className="reader-title">
          <span className="eyebrow">
            position-application/{application.materialsFolder}/
          </span>
          <h1>
            {application.company} · <em>{application.role}</em>
          </h1>
        </div>
        <button type="button" className="button secondary" onClick={loadMaterials} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          刷新
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="reader-tabs" role="tablist">
        {(data?.tabs || [
          { key: '01', title: '01 公司背景与业务生态' },
          { key: '02', title: '02 JD分析与面试作战方案' },
          { key: '03', title: '03 岗位申请 Cover Letter' },
          { key: '04', title: '04 岗位 MEMORY' },
        ]).map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeKey === tab.key}
            className={`reader-tab ${activeKey === tab.key ? 'active' : ''} ${tab.content === null ? 'empty' : ''}`}
            onClick={() => setActiveKey(tab.key)}
          >
            <span>{tab.title}</span>
            {tab.content === null && <small>未生成</small>}
          </button>
        ))}
      </div>

      <div className="document-sheet">
        {loading && !data ? (
          <div className="empty-box">正在实时读取本地 Markdown 材料…</div>
        ) : activeTab?.content ? (
          <>
            <div className="sheet-file-bar">
              <span>文件名：{activeTab.filename}</span>
              <span>磁盘更新时间：{formatDateTime(activeTab.updatedAt)}</span>
            </div>
            <MarkdownView content={activeTab.content} />
          </>
        ) : (
          <div className="empty-box">
            <p>
              当前目录尚未生成 <code>{activeTab?.filename || '该文档'}</code>。可通过 Agent 运行{' '}
              <code>interview-preparation</code> 补齐材料，然后点击右上角「刷新」。
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

function ApplicationsPage({
  applications,
  loading,
  error,
  selectedApp,
  onSelectApp,
  onRefresh,
  onUpdateApp,
  onDeleteApp,
}) {
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingNotesId, setEditingNotesId] = useState(null)
  const [notesDraft, setNotesDraft] = useState('')
  const [savingId, setSavingId] = useState(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return applications.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (!q) return true
      return (
        item.role.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        (item.city || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q)
      )
    })
  }, [applications, query, statusFilter])

  if (selectedApp) {
    return (
      <MaterialsReader
        application={selectedApp}
        onBack={() => onSelectApp(null)}
      />
    )
  }

  const handleStatusChange = async (app, nextStatus) => {
    setSavingId(app.id)
    try {
      await onUpdateApp(app.id, { status: nextStatus })
    } finally {
      setSavingId(null)
    }
  }

  const startEditNotes = (app) => {
    setEditingNotesId(app.id)
    setNotesDraft(app.notes || '')
  }

  const saveNotes = async (app) => {
    setSavingId(app.id)
    try {
      await onUpdateApp(app.id, { notes: notesDraft })
      setEditingNotesId(null)
    } finally {
      setSavingId(null)
    }
  }

  return (
    <section className="page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">APPLICATION PIPELINE · LOCAL PERSISTENCE</span>
          <h1>
            投递管理 <em>Applications</em>
          </h1>
        </div>
        <div className="heading-action">
          <p>
            投递记录持久化在 <code>data/applications.json</code>。新增投递统一由 Agent 录入并查重；工作台支持状态流转、备注更新与 4-Tab 材料沉浸阅读。
          </p>
          <button type="button" className="button secondary" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            刷新列表
          </button>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="applications-toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            type="text"
            placeholder="搜索岗位、公司、城市或备注…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="icon-clear" onClick={() => setQuery('')} aria-label="清除搜索">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            全部 ({applications.length})
          </button>
          {statusOptions.map((opt) => {
            const count = applications.filter((a) => a.status === opt.value).length
            return (
              <button
                key={opt.value}
                type="button"
                className={`filter-pill ${statusFilter === opt.value ? 'active' : ''}`}
                onClick={() => setStatusFilter(opt.value)}
              >
                {opt.label} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {loading && applications.length === 0 ? (
        <div className="empty-box">正在加载投递记录…</div>
      ) : filtered.length === 0 ? (
        <div className="empty-box">
          <p>
            {applications.length === 0
              ? '投递列表为空。请在对话中调用 interview-preparation（提供岗位链接或 JD）创建首条投递记录。'
              : '没有符合当前筛选条件的投递记录。'}
          </p>
        </div>
      ) : (
        <div className="applications-list">
          {filtered.map((app) => {
            const meta = statusMeta[app.status] || statusMeta.applied
            const isEditing = editingNotesId === app.id
            const isSaving = savingId === app.id
            return (
              <article key={app.id} className="app-row-card">
                <div className="app-row-main">
                  <div className="app-row-title">
                    <div>
                      <h3>{app.role}</h3>
                      <div className="app-row-meta">
                        <strong>{app.company}</strong>
                        {app.city && (
                          <span>
                            <MapPin size={12} />
                            {app.city}
                          </span>
                        )}
                        {app.appliedAt && (
                          <span>
                            <CalendarDays size={12} />
                            {app.appliedAt}
                          </span>
                        )}
                        {app.source && <span className="source-tag">{app.source}</span>}
                      </div>
                    </div>

                    <div className="app-row-controls">
                      <select
                        className={`status-select tone-${meta.tone}`}
                        value={app.status}
                        disabled={isSaving}
                        onChange={(e) => handleStatusChange(app, e.target.value)}
                        aria-label="修改投递状态"
                      >
                        {statusOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      {app.materialsFolder && (
                        <button
                          type="button"
                          className="button primary small"
                          onClick={() => onSelectApp(app)}
                        >
                          <BookOpen size={14} />
                          查看材料
                        </button>
                      )}

                      {app.url && (
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noreferrer"
                          className="button secondary small"
                        >
                          原链接
                          <ArrowUpRight size={14} />
                        </a>
                      )}

                      <button
                        type="button"
                        className="button ghost small danger-btn"
                        disabled={isSaving}
                        onClick={() => {
                          if (window.confirm(`确认删除「${app.company} · ${app.role}」的投递记录？`)) {
                            onDeleteApp(app.id)
                          }
                        }}
                        title="删除记录"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="app-row-notes">
                    {isEditing ? (
                      <div className="notes-editor">
                        <textarea
                          rows={2}
                          value={notesDraft}
                          onChange={(e) => setNotesDraft(e.target.value)}
                          placeholder="记录面试反馈、联系人、薪资沟通或下一步行动…"
                        />
                        <div className="notes-editor-actions">
                          <button
                            type="button"
                            className="button primary small"
                            disabled={isSaving}
                            onClick={() => saveNotes(app)}
                          >
                            <Check size={14} />
                            保存备注
                          </button>
                          <button
                            type="button"
                            className="button ghost small"
                            onClick={() => setEditingNotesId(null)}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="notes-display" onClick={() => startEditNotes(app)} role="button" tabIndex={0}>
                        <span className="notes-label">备注：</span>
                        <span className={app.notes ? '' : 'notes-placeholder'}>
                          {app.notes || '点击添加备注（面试进展、内推人、复盘要点等）'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}

export default function App() {
  const [activeNav, setActiveNav] = useState('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [applications, setApplications] = useState([])
  const [appsLoading, setAppsLoading] = useState(true)
  const [appsError, setAppsError] = useState('')
  const [selectedMaterialsApp, setSelectedMaterialsApp] = useState(null)

  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState('')

  const loadApplications = useCallback(async () => {
    setAppsLoading(true)
    setAppsError('')
    try {
      const payload = await requestJson('/api/applications')
      setApplications(Array.isArray(payload.records) ? payload.records : [])
    } catch (err) {
      setAppsError(err instanceof Error ? err.message : '加载投递记录失败。')
    } finally {
      setAppsLoading(false)
    }
  }, [])

  const loadProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError('')
    try {
      const payload = await requestJson('/api/profile')
      setProfile(payload)
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : '加载个人信息失败。')
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    loadApplications()
    loadProfile()
  }, [loadApplications, loadProfile])

  const handleUpdateApp = useCallback(async (id, patch) => {
    const payload = await requestJson(`/api/applications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    setApplications((prev) => prev.map((item) => (item.id === id ? payload.record : item)))
    setSelectedMaterialsApp((prev) => (prev?.id === id ? payload.record : prev))
  }, [])

  const handleDeleteApp = useCallback(async (id) => {
    await requestJson(`/api/applications/${encodeURIComponent(id)}`, { method: 'DELETE' })
    setApplications((prev) => prev.filter((item) => item.id !== id))
    setSelectedMaterialsApp((prev) => (prev?.id === id ? null : prev))
  }, [])

  const handleNavigate = (navId) => {
    setActiveNav(navId)
    if (navId !== 'applications') setSelectedMaterialsApp(null)
    setMobileMenuOpen(false)
  }

  const handleOpenMaterials = (app) => {
    setSelectedMaterialsApp(app)
    setActiveNav('applications')
    setMobileMenuOpen(false)
  }

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <div className="brand-inline">
          <span className="brand-mark">CD</span>
          <strong>Career Dossier</strong>
        </div>
        <button
          type="button"
          className="button ghost small"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="切换导航"
        >
          <Menu size={18} />
        </button>
      </header>

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">CD</div>
          <div>
            <strong>Career Dossier</strong>
            <span>Jayden · 求职作战台</span>
          </div>
        </div>

        <nav>
          <span className="nav-label">WORKSPACE</span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={isActive ? 'active' : ''}
                onClick={() => handleNavigate(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.id === 'applications' && <small>{applications.length}</small>}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="profile-avatar">冯</div>
          <div>
            <strong>冯嘉裕 · Jayden</strong>
            <span>Local-First · 5173</span>
          </div>
          <span className="online-dot" title="本地服务运行中" />
        </div>
      </aside>

      <main className="main-content">
        {activeNav === 'dashboard' && (
          <DashboardPage
            applications={applications}
            loading={appsLoading}
            onNavigate={handleNavigate}
            onOpenMaterials={handleOpenMaterials}
          />
        )}
        {activeNav === 'profile' && (
          <ProfilePage
            profile={profile}
            loading={profileLoading}
            error={profileError}
            onRefresh={loadProfile}
          />
        )}
        {activeNav === 'applications' && (
          <ApplicationsPage
            applications={applications}
            loading={appsLoading}
            error={appsError}
            selectedApp={selectedMaterialsApp}
            onSelectApp={setSelectedMaterialsApp}
            onRefresh={loadApplications}
            onUpdateApp={handleUpdateApp}
            onDeleteApp={handleDeleteApp}
          />
        )}
      </main>
    </div>
  )
}
