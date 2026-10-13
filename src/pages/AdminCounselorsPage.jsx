import { useState } from 'react'
import {
  Award,
  Check,
  Filter,
  Search,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  SectionHeading,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file AdminCounselorsPage — counselor management với clinical filters.
 * Filter: crisis competent, max severity, modalities, populations.
 */
export function AdminCounselorsPage() {
  const { data } = useCounselors()
  const counselors = data?.counselors || []

  const [search, setSearch] = useState('')
  const [filterCrisis, setFilterCrisis] = useState('all')
  const [filterMaxSev, setFilterMaxSev] = useState('all')

  const filtered = counselors.filter((c) => {
    if (search && !c.fullName.toLowerCase().includes(search.toLowerCase())) return false
    if (filterCrisis === 'yes' && !c.crisisCompetent) return false
    if (filterCrisis === 'no' && c.crisisCompetent) return false
    if (filterMaxSev !== 'all' && c.maxSeverity !== filterMaxSev) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Quản lý</h6>
        <h4>Tham vấn <em>viên</em></h4>
        <p>Quản lý tất cả TVV, filter theo tiêu chí lâm sàng.</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-2 p-3">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                placeholder="Tìm theo tên..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <div className="min-w-[160px]">
            <Select value={filterCrisis} onValueChange={setFilterCrisis}>
              <SelectTrigger aria-label="Crisis competent">
                <SelectValue placeholder="Tất cả" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="yes">Crisis competent ✓</SelectItem>
                <SelectItem value="no">Không crisis competent</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[160px]">
            <Select value={filterMaxSev} onValueChange={setFilterMaxSev}>
              <SelectTrigger aria-label="Max severity">
                <SelectValue placeholder="Tất cả severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả severity</SelectItem>
                <SelectItem value="mild">Mild</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="moderately-severe">Mod-Severe</SelectItem>
                <SelectItem value="severe">Severe</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Badge variant="info" className="px-3 py-2">
            {filtered.length} kết quả
          </Badge>
        </CardContent>
      </Card>

      {/* Counselors table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-brand-50/50">
                  <th className="p-3 text-left font-semibold">Tham vấn viên</th>
                  <th className="p-3 text-left font-semibold">Chuyên môn</th>
                  <th className="p-3 text-center font-semibold">Phương pháp</th>
                  <th className="p-3 text-center font-semibold">Đối tượng</th>
                  <th className="p-3 text-center font-semibold">Max Sev</th>
                  <th className="p-3 text-center font-semibold">Crisis</th>
                  <th className="p-3 text-right font-semibold">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-b transition hover:bg-brand-50/30">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-eduwell text-xs font-bold text-white">
                          {c.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold">{c.fullName}</div>
                          <div className="text-xs text-[var(--color-muted)]">{c.title}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {c.specialty.slice(0, 2).map((s) => (
                          <Badge key={s} variant="brand">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex flex-wrap justify-center gap-1">
                        {c.treatmentModalities?.slice(0, 3).map((m) => (
                          <Badge key={m} variant="info" className="text-[10px]">
                            {m}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <div className="text-xs">{c.populationSuitability?.length || 0} nhóm</div>
                    </td>
                    <td className="p-3 text-center">
                      <Badge
                        variant={
                          c.maxSeverity === 'severe'
                            ? 'destructive'
                            : c.maxSeverity === 'moderately-severe'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {c.maxSeverity}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      {c.crisisCompetent ? (
                        <ShieldCheck className="mx-auto h-5 w-5 text-emerald-500" />
                      ) : (
                        <Shield className="mx-auto h-5 w-5 text-[var(--color-muted)]" />
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm">
                          <Award className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}