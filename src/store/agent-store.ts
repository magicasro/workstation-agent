import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export type DashboardTab = 'overview' | 'files' | 'shell'
export type MainView = 'agent' | 'archive'

interface AgentState {
  mainView: MainView
  selectedProjectPath: string | null
  dashboardTab: DashboardTab
  setSelectedProject: (path: string) => void
  setDashboardTab: (tab: DashboardTab) => void
  openProject: (path: string) => void
  openArchive: () => void
  openAgentOverview: () => void
}

export const useAgentStore = create<AgentState>()(
  devtools(
    set => ({
      mainView: 'agent',
      selectedProjectPath: null,
      dashboardTab: 'overview',

      setSelectedProject: path =>
        set({ selectedProjectPath: path }, undefined, 'setSelectedProject'),

      setDashboardTab: tab =>
        set({ dashboardTab: tab }, undefined, 'setDashboardTab'),

      openProject: path =>
        set(
          {
            mainView: 'agent',
            selectedProjectPath: path,
            dashboardTab: 'files',
          },
          undefined,
          'openProject'
        ),

      openArchive: () =>
        set(
          { mainView: 'archive', selectedProjectPath: null },
          undefined,
          'openArchive'
        ),

      openAgentOverview: () =>
        set(
          { mainView: 'agent', dashboardTab: 'overview' },
          undefined,
          'openAgentOverview'
        ),
    }),
    { name: 'agent-store' }
  )
)