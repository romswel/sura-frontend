import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { isStaff, useAuth } from '../lib/auth'
import { post, errorText } from '../lib/api'
import { useLoad, useTitle } from '../lib/hooks'
import type { Person, Project, Template } from '../lib/types'
import { Empty, Input, Loaded, PageHead, Segmented, Select, TextArea } from '../ui/bits'
import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { ProjectCard } from './Dashboard'
import { Link } from 'react-router'

export function NewProject({
  open,
  onClose,
  clientId,
}: {
  open: boolean
  onClose: () => void
  clientId?: string
}) {
  const navigate = useNavigate()
  const clients = useLoad<{ people: Person[] }>(open ? '/people?role=client' : null)
  const templates = useLoad<{ templates: Template[] }>(open ? '/public/templates' : null)
  const [f, setF] = useState({
    name: '',
    clientId: clientId ?? '',
    templateId: '',
    summary: '',
    dueDate: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const create = async () => {
    setBusy(true)
    setError(null)
    try {
      const { id } = await post<{ id: string }>('/projects', {
        ...f,
        clientId: f.clientId || null,
        templateId: f.templateId || null,
        dueDate: f.dueDate || null,
      })
      onClose()
      navigate(`/app/projects/${id}`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New project"
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy || !f.name.trim()}
            onClick={create}
          >
            Create project
          </button>
        </>
      }
    >
      <div className="stack">
        {error && <p className="form-error">{error}</p>}
        <Input
          label="Project name"
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          placeholder="e.g. Morning Bakery website"
          autoFocus
        />
        <Select
          label="Client"
          optional
          value={f.clientId}
          onChange={(e) => setF({ ...f, clientId: e.target.value })}
          options={[
            { value: '', label: 'No client yet' },
            ...(clients.data?.people ?? []).map((p) => ({
              value: p.id,
              label: `${p.name}${p.company ? ` · ${p.company}` : ''}`,
            })),
          ]}
          hint="Most projects come from an inquiry instead. Use this for walk-ins or internal work."
        />
        <div className="form-grid">
          <Select
            label="Template"
            optional
            value={f.templateId}
            onChange={(e) => setF({ ...f, templateId: e.target.value })}
            options={[
              { value: '', label: 'None' },
              ...(templates.data?.templates ?? []).map((t) => ({ value: t.id, label: t.name })),
            ]}
          />
          <Input
            label="Due date"
            optional
            type="date"
            value={f.dueDate}
            onChange={(e) => setF({ ...f, dueDate: e.target.value })}
          />
        </div>
        <TextArea
          label="Summary"
          optional
          rows={3}
          value={f.summary}
          onChange={(e) => setF({ ...f, summary: e.target.value })}
        />
      </div>
    </Dialog>
  )
}

type View = 'active' | 'done' | 'all'

export function ProjectList() {
  useTitle('Projects')
  const { user } = useAuth()
  const staff = isStaff(user)
  const [params, setParams] = useSearchParams()
  const state = useLoad<{ projects: Project[] }>('/projects')
  const [view, setView] = useState<View>('active')
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const needle = q.toLowerCase()
    return (state.data?.projects ?? []).filter(
      (p) =>
        (view === 'all' ||
          (view === 'active'
            ? !['launched', 'cancelled'].includes(p.status)
            : ['launched', 'cancelled'].includes(p.status))) &&
        (!needle ||
          `${p.name} ${p.clientName ?? ''} ${p.clientCompany ?? ''}`
            .toLowerCase()
            .includes(needle)),
    )
  }, [state.data, view, q])

  return (
    <div className="app-page">
      <PageHead
        title={staff ? 'Projects' : 'My projects'}
        actions={
          staff ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setParams({ new: '1' })}
            >
              <Icon name="plus" size={16} />
              New project
            </button>
          ) : undefined
        }
      >
        {staff
          ? 'Every website being planned, built or looked after.'
          : 'Follow progress, check previews and talk to the team.'}
      </PageHead>
      <div className="toolbar">
        <div className="search grow">
          <Icon name="search" size={16} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
          />
        </div>
        <Segmented
          label="Show"
          value={view}
          onChange={setView}
          options={[
            { value: 'active', label: 'In progress' },
            { value: 'done', label: 'Finished' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>
      <Loaded state={state}>
        {() =>
          list.length ? (
            <div className="project-cards">
              {list.map((p) => (
                <ProjectCard key={p.id} p={p} />
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty
                icon="folder"
                title={view === 'active' ? 'No projects in progress' : 'No projects here'}
                action={
                  !staff && (
                    <Link to="/app/inquiries/new" className="btn btn-primary">
                      Start a project
                    </Link>
                  )
                }
              >
                {staff
                  ? 'Turn a won inquiry into a project, or make one with New project.'
                  : 'When we agree to build your website, your project shows up here.'}
              </Empty>
            </div>
          )
        }
      </Loaded>
      {staff && (
        <NewProject
          open={params.get('new') === '1'}
          onClose={() => setParams({}, { replace: true })}
        />
      )}
    </div>
  )
}
