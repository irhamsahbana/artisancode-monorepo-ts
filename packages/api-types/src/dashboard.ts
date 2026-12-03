export interface DashboardMetrics {
  totalCustomers: number
  totalProspects: number
  totalActive: number
  totalInactive: number
  withContractHistory: number
  highPotential: number
  byStatus: { status: string; count: number }[]
  bySegmentation: { segmentationId: string; name: string; count: number }[]
  byArea: { areaId: string; name: string; count: number }[]
  byPotential: { potential: string; count: number }[]
}
