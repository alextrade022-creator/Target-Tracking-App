import { useWorkspace } from './ws/useWorkspace'
import { useTheme } from './hooks/useTheme'
import Shell from './ws/Shell'
import Today from './ws/Today'
import Tasks from './ws/Tasks'
import Meetings from './ws/Meetings'
import CalendarPage from './ws/CalendarPage'
import Settings from './ws/Settings'
import Branding from './brand/Branding'
import { useBranding } from './brand/useBranding'
import InvLeads from './inv/InvLeads'
import { useInvLeads } from './inv/useInvLeads'
import Payments from './pay/Payments'
import Notes from './notes/Notes'
import { useNotes } from './notes/useNotes'
import { usePayments } from './pay/usePayments'

export default function App() {
  const ws = useWorkspace()
  const brand = useBranding()
  const inv = useInvLeads()
  const pay = usePayments()
  const nb = useNotes()
  const { theme, toggle } = useTheme()
  const page = ws.state.page

  return (
    <Shell ws={ws} theme={theme} toggleTheme={toggle}>
      {page === 'today' && <Today ws={ws} inv={inv} pay={pay} />}
      {page === 'tasks' && <Tasks ws={ws} />}
      {page === 'meetings' && <Meetings ws={ws} />}
      {page === 'calendar' && <CalendarPage ws={ws} />}
      {page === 'settings' && <Settings ws={ws} />}
      {page === 'leads' && <InvLeads inv={inv} ws={ws} />}
      {page === 'payments' && <Payments pay={pay} />}
      {page === 'notes' && <Notes nb={nb} ws={ws} />}
      {page === 'branding' && <Branding brand={brand} />}
    </Shell>
  )
}
