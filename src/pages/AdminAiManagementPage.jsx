import { useState } from 'react'
import { Activity, Brain, KeyRound, Wallet } from 'lucide-react'

import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Input,
  Label,
  EditorialCallout,
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  useAiManagement,
  useAiManagementActions,
  useAiSubscriptions,
  useAiTopup,
} from '@/features/admin/data/useAiManagement'

function records(value) {
  if (Array.isArray(value)) return value
  return Array.isArray(value?.data) ? value.data : []
}

function collectionSize(value) {
  return value?.total_count ?? records(value).length
}

function money(value) {
  return typeof value === 'number' ? `${value.toLocaleString('vi-VN')} đ` : '—'
}

const paymentStatuses = {
  paid: 'Đã thanh toán',
  pending: 'Chờ thanh toán',
  expired: 'Hết hạn',
  failed: 'Thất bại',
  need_review: 'Cần kiểm tra',
  refunded: 'Đã hoàn tiền',
}

function ManagementTable({ label, columns, rows }) {
  return (
    <Table aria-label={label}>
      <TableHeader>
        <TableRow>
          {columns.map(([key, title]) => (
            <TableHead key={key}>{title}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length ? (
          rows.map((row, index) => (
            <TableRow key={row.id ?? index}>
              {columns.map(([key, , render]) => (
                <TableCell key={key}>{render ? render(row) : (row[key] ?? '—')}</TableCell>
              ))}
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={columns.length}>Chưa có dữ liệu.</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}

function TopupDialog({ open, onOpenChange }) {
  const { topup } = useAiManagementActions()
  const [amount, setAmount] = useState('100000')
  const [created, setCreated] = useState(null)
  const [error, setError] = useState('')
  const statusQuery = useAiTopup(open ? created?.transaction_id : undefined)
  const payment = { ...created, ...statusQuery.data }
  const validAmount =
    Number.isInteger(Number(amount)) && Number(amount) >= 10000 && Number(amount) <= 100000000
  async function createPayment(event) {
    event.preventDefault()
    if (!validAmount) return
    setError('')
    try {
      setCreated(await topup.mutateAsync(Number(amount)))
    } catch (err) {
      setError(err.message)
    }
  }
  const qrUrl =
    typeof payment.qr_image_url === 'string' &&
    payment.qr_image_url.startsWith('https://qr.sepay.vn/')
      ? payment.qr_image_url
      : null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nạp tiền ViLao</DialogTitle>
          <DialogDescription>
            Quét QR để chuyển khoản. Yêu cầu hết hạn sau 30 phút; trạng thái tự cập nhật.
          </DialogDescription>
        </DialogHeader>
        {!created ? (
          <form onSubmit={createPayment} className="space-y-4">
            <Label htmlFor="ai-topup-amount" required>
              Số tiền (VND)
            </Label>
            <Input
              id="ai-topup-amount"
              type="number"
              min={10000}
              max={100000000}
              step={1}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
            <p>Từ 10.000 đến 100.000.000 đ.</p>
            <Button type="submit" disabled={!validAmount || topup.isPending}>
              {topup.isPending ? 'Đang tạo…' : 'Tạo mã QR'}
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p role="status">{paymentStatuses[payment.status] ?? 'Đang kiểm tra'}</p>
            <p>Số tiền: {money(payment.amount_expected ?? payment.amount)}</p>
            {payment.status === 'pending' && qrUrl && (
              <img
                src={qrUrl}
                alt="Mã QR chuyển khoản"
                className="mx-auto w-64"
                referrerPolicy="no-referrer"
              />
            )}
            <p>
              {payment.bank_name} {payment.account_number}
            </p>
            <p>
              Nội dung chuyển khoản:{' '}
              <strong>{payment.transfer_content ?? payment.transaction_id}</strong>
            </p>
            {payment.expires_at && (
              <p>Hết hạn: {new Date(payment.expires_at).toLocaleString('vi-VN')}</p>
            )}
            {statusQuery.error && (
              <div role="alert">
                {statusQuery.error.message}
                <Button variant="outline" onClick={() => statusQuery.refetch()}>
                  Kiểm tra lại
                </Button>
              </div>
            )}
            {payment.status !== 'pending' && (
              <Button variant="outline" onClick={() => setCreated(null)}>
                Tạo yêu cầu mới
              </Button>
            )}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
      </DialogContent>
    </Dialog>
  )
}

function SubscriptionsDialog({ selectedKey, onClose, models }) {
  const query = useAiSubscriptions(selectedKey?.id)
  const { subscribe, unsubscribe } = useAiManagementActions()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [aliases, setAliases] = useState({})
  const pending = subscribe.isPending || unsubscribe.isPending
  async function changeSubscription(action, values) {
    setError('')
    setNotice('')
    try {
      await action.mutateAsync(values)
      setNotice('Đã cập nhật đăng ký model.')
    } catch (err) {
      setError(err.message)
    }
  }
  return (
    <Dialog
      open={Boolean(selectedKey)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Model của {selectedKey?.name}</DialogTitle>
          <DialogDescription>
            Đăng ký model và đặt alias dùng khi gọi AI cho khóa này.
          </DialogDescription>
        </DialogHeader>
        {query.isLoading && <p role="status">Đang tải đăng ký…</p>}
        {query.error && (
          <div role="alert">
            {query.error.message}
            <Button variant="outline" onClick={() => query.refetch()}>
              Thử lại
            </Button>
          </div>
        )}
        {records(query.data).map((sub) => (
          <div key={sub.id} className="flex items-center justify-between gap-3">
            <span>{sub.alias ?? sub.model_id ?? sub.id}</span>
            <Button
              variant="outline"
              disabled={pending}
              aria-label={`Hủy đăng ký ${sub.alias ?? sub.model_id ?? sub.id}`}
              onClick={() =>
                changeSubscription(unsubscribe, { keyId: selectedKey.id, subscriptionId: sub.id })
              }
            >
              Hủy đăng ký
            </Button>
          </div>
        ))}
        {models.map((model, index) => {
          const modelId = model.model_id ?? model.id
          const providerId = model.provider_id ?? model.provider?.id
          const modelKey = `${providerId}:${modelId}`
          const alias = aliases[modelKey] ?? modelId ?? ''
          const name = model.name ?? model.model_name ?? modelId
          return (
            <div key={modelKey} className="space-y-2 border-t pt-3">
              <p>
                {name} · {model.provider_name ?? model.provider?.name ?? providerId}
              </p>
              <Label htmlFor={`model-alias-${index}`}>Alias cho {name}</Label>
              <Input
                id={`model-alias-${index}`}
                maxLength={200}
                value={alias}
                onChange={(event) =>
                  setAliases((current) => ({ ...current, [modelKey]: event.target.value }))
                }
              />
              <Button
                disabled={pending || !providerId || !modelId || !alias.trim()}
                aria-label={`Đăng ký ${name}`}
                onClick={() =>
                  changeSubscription(subscribe, {
                    keyId: selectedKey.id,
                    provider_id: providerId,
                    model_id: modelId,
                    alias: alias.trim(),
                  })
                }
              >
                Đăng ký
              </Button>
            </div>
          )
        })}
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
      </DialogContent>
    </Dialog>
  )
}

export function AdminAiManagementPage() {
  const [usageTokens, setUsageTokens] = useState([undefined])
  const [transactionPage, setTransactionPage] = useState(1)
  const [topupOpen, setTopupOpen] = useState(false)
  const [selectedKey, setSelectedKey] = useState(null)
  const { data, isLoading, isFetching, error, refetch } = useAiManagement({
    pageToken: usageTokens.at(-1),
    transactionPage,
  })
  const balance = data?.balance?.balance

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <EditorialHero
        title="Quản lý"
        em="AI"
        description="Theo dõi số dư, khóa API, danh mục model và lịch sử sử dụng ViLao."
      />
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="outline" disabled={isFetching} onClick={() => refetch()}>
          Làm mới dữ liệu
        </Button>
        <Button onClick={() => setTopupOpen(true)}>Nạp tiền</Button>
      </div>
      <TopupDialog open={topupOpen} onOpenChange={setTopupOpen} />
      {selectedKey && (
        <SubscriptionsDialog
          key={selectedKey.id}
          selectedKey={selectedKey}
          onClose={() => setSelectedKey(null)}
          models={records(data?.models)}
        />
      )}
      {error ? (
        <EditorialCallout
          tone="rose"
          label="Không đọc được dữ liệu ViLao"
          message={error.message}
          action={
            <Button type="button" variant="outline" size="sm" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <EditorialCallout
          tone={data ? 'emerald' : 'slate'}
          label={isFetching || !data ? 'Đang tải dữ liệu' : 'Đã kết nối'}
          message="Số liệu được cập nhật từ tài khoản ViLao của hệ thống."
        />
      )}
      <EditorialSection title="Tổng quan">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <EditorialStat
            value={isLoading ? null : balance?.toLocaleString('vi-VN')}
            suffix="đ"
            caption="Số dư ViLao"
            icon={Wallet}
          />
          <EditorialStat
            value={isLoading ? null : collectionSize(data?.keys)}
            caption="Khóa API"
            icon={KeyRound}
          />
          <EditorialStat
            value={isLoading ? null : collectionSize(data?.models)}
            caption="Model marketplace"
            icon={Brain}
          />
          <EditorialStat
            value={isLoading ? null : collectionSize(data?.usage)}
            caption="Lượt dùng 30 ngày"
            icon={Activity}
          />
        </div>
      </EditorialSection>
      <EditorialSection title="Khóa API">
        <ManagementTable
          label="Khóa API"
          rows={records(data?.keys)}
          columns={[
            ['name', 'Tên'],
            ['id', 'Mã khóa'],
            [
              'is_active',
              'Trạng thái',
              (row) =>
                row.is_active === true
                  ? 'Đang hoạt động'
                  : row.is_active === false
                    ? 'Đã tắt'
                    : '—',
            ],
            [
              'actions',
              'Model',
              (row) => (
                <Button
                  variant="outline"
                  disabled={!row.id}
                  aria-label={`Quản lý model ${row.name ?? row.id}`}
                  onClick={() => setSelectedKey(row)}
                >
                  Quản lý model
                </Button>
              ),
            ],
          ]}
        />
      </EditorialSection>
      <EditorialSection title="Model marketplace">
        <ManagementTable
          label="Model marketplace"
          rows={records(data?.models)}
          columns={[
            ['name', 'Model', (row) => row.name ?? row.model_name ?? row.model_id ?? row.id],
            ['provider', 'Nhà cung cấp', (row) => row.provider_name ?? row.provider?.name ?? '—'],
          ]}
        />
      </EditorialSection>
      <EditorialSection title="Lịch sử sử dụng 30 ngày">
        <ManagementTable
          label="Lịch sử sử dụng"
          rows={records(data?.usage)}
          columns={[
            ['created_at', 'Thời gian'],
            ['model', 'Model', (row) => row.model ?? row.model_id ?? '—'],
            ['cost', 'Chi phí', (row) => money(row.cost_vnd ?? row.cost)],
          ]}
        />
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            disabled={isFetching || usageTokens.length === 1}
            onClick={() => setUsageTokens((tokens) => tokens.slice(0, -1))}
          >
            Trang trước
          </Button>
          <span aria-live="polite">Trang {usageTokens.length}</span>
          <Button
            variant="outline"
            disabled={isFetching || !data?.usage?.next_page_token}
            onClick={() => setUsageTokens((tokens) => [...tokens, data.usage.next_page_token])}
          >
            Trang tiếp
          </Button>
        </div>
      </EditorialSection>
      <EditorialSection title="Lịch sử nạp tiền">
        <ManagementTable
          label="Lịch sử nạp tiền"
          rows={records(data?.transactions)}
          columns={[
            ['id', 'Mã giao dịch'],
            ['status', 'Trạng thái', (row) => paymentStatuses[row.status] ?? 'Không xác định'],
            ['amount_expected', 'Số tiền yêu cầu', (row) => money(row.amount_expected)],
            ['amount_paid', 'Đã nhận', (row) => money(row.amount_paid)],
            ['created_at', 'Thời gian'],
          ]}
        />
        <div className="mt-4 flex items-center gap-3">
          <Button
            variant="outline"
            disabled={isFetching || transactionPage === 1}
            onClick={() => setTransactionPage((page) => page - 1)}
          >
            Giao dịch trước
          </Button>
          <span aria-live="polite">
            Trang {transactionPage} · {collectionSize(data?.transactions)} giao dịch
          </span>
          <Button
            variant="outline"
            disabled={isFetching || transactionPage * 20 >= collectionSize(data?.transactions)}
            onClick={() => setTransactionPage((page) => page + 1)}
          >
            Giao dịch tiếp
          </Button>
        </div>
      </EditorialSection>
    </div>
  )
}
