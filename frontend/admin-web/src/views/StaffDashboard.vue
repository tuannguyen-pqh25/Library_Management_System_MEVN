<template>
  <div class="dashboard-page py-4">
    <div class="container-fluid px-4">
      <!-- Header -->
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 class="font-display fw-bold mb-1" style="font-size: 1.6rem;">
            <i class="fas fa-chart-line me-2 text-primary"></i>Dashboard Thống Kê
          </h2>
          <p class="text-muted mb-0 small">
            Tổng quan hệ thống thư viện — Cập nhật lúc {{ lastUpdated }}
          </p>
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-success btn-sm rounded-pill px-3" @click="handleExport" :disabled="exporting || loading">
            <i class="fas fa-file-excel me-1" :class="{ 'fa-spin': exporting }"></i>
            {{ exporting ? 'Đang xuất...' : 'Xuất Excel' }}
          </button>
          <button class="btn btn-outline-primary btn-sm rounded-pill px-3" @click="fetchStats(true)" :disabled="loading || exporting">
            <i class="fas fa-sync-alt me-1" :class="{ 'fa-spin': loading }"></i>
            Làm mới
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-primary" style="width: 3rem; height: 3rem;"></div>
        <p class="mt-3 text-muted">Đang tải dữ liệu thống kê...</p>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="alert alert-danger d-flex align-items-center gap-2">
        <i class="fas fa-exclamation-circle"></i>
        <div>
          <strong>Không thể tải dữ liệu:</strong> {{ error }}
          <button class="btn btn-sm btn-outline-danger ms-3" @click="fetchStats">Thử lại</button>
        </div>
      </div>

      <!-- Main Content -->
      <div v-else>
        <!-- === KPI CARDS ROW === -->
        <div class="row g-3 mb-4">
          <!-- Tổng đầu sách -->
          <div class="col-6 col-md-3">
            <div class="kpi-card h-100" style="--accent: #6366f1;">
              <div class="kpi-icon" style="background: rgba(99,102,241,0.15); color: #6366f1;">
                <i class="fas fa-book fa-lg"></i>
              </div>
              <div class="kpi-body">
                <div class="kpi-label">Tổng Đầu Sách</div>
                <div class="kpi-value">{{ stats.tongQuan?.tongSach || 0 }}</div>
                <div class="kpi-sub text-muted">đầu sách trong kho</div>
              </div>
            </div>
          </div>

          <!-- Tổng độc giả -->
          <div class="col-6 col-md-3">
            <div class="kpi-card h-100" style="--accent: #10b981;">
              <div class="kpi-icon" style="background: rgba(16,185,129,0.15); color: #10b981;">
                <i class="fas fa-users fa-lg"></i>
              </div>
              <div class="kpi-body">
                <div class="kpi-label">Tổng Độc Giả</div>
                <div class="kpi-value">{{ stats.tongQuan?.tongDocGia || 0 }}</div>
                <div class="kpi-sub">
                  <router-link to="/docgia?status=BiKhoa" class="text-decoration-none" title="Xem danh sách tài khoản độc giả bị khóa">
                    <span class="text-danger fw-semibold">{{ stats.tongQuan?.docGiaBiKhoa || 0 }}</span>
                    <span class="text-muted"> bị khóa</span>
                  </router-link>
                </div>
              </div>
            </div>
          </div>

          <!-- Đang mượn -->
          <div class="col-6 col-md-3">
            <div class="kpi-card h-100" style="--accent: #3b82f6;">
              <div class="kpi-icon" style="background: rgba(59,130,246,0.15); color: #3b82f6;">
                <i class="fas fa-book-reader fa-lg"></i>
              </div>
              <div class="kpi-body">
                <router-link to="/muonsach?status=đang mượn" class="text-decoration-none text-dark" title="Xem danh sách sách đang mượn">
                  <div class="kpi-label">Đang Mượn</div>
                  <div class="kpi-value">{{ stats.tongQuan?.dangMuon || 0 }}</div>
                  <div class="kpi-sub text-muted">{{ stats.tongQuan?.tongSoQuyenDangMuon || 0 }} quyển ngoài kho</div>
                </router-link>
              </div>
            </div>
          </div>

          <!-- Chờ duyệt & Quá hạn -->
          <div class="col-6 col-md-3">
            <div class="kpi-card h-100" style="--accent: #f59e0b;">
              <div class="kpi-icon" style="background: rgba(245,158,11,0.15); color: #f59e0b;">
                <i class="fas fa-exclamation-triangle fa-lg"></i>
              </div>
              <div class="kpi-body">
                <div class="kpi-label">Cần Xử Lý</div>
                <div class="kpi-value">{{ (stats.tongQuan?.choDuyet || 0) + (stats.tongQuan?.quaHan || 0) }}</div>
                <div class="kpi-sub">
                  <router-link to="/muonsach?status=chờ duyệt" class="text-decoration-none" title="Xem danh sách phiếu chờ duyệt">
                    <span class="text-warning fw-semibold">{{ stats.tongQuan?.choDuyet || 0 }}</span>
                    <span class="text-muted"> chờ</span>
                  </router-link> &bull;
                  <router-link to="/muonsach?status=quá hạn" class="text-decoration-none" title="Xem danh sách phiếu quá hạn">
                    <span class="text-danger fw-semibold">{{ stats.tongQuan?.quaHan || 0 }}</span>
                    <span class="text-muted"> quá hạn</span>
                  </router-link>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- === CHARTS ROW === -->
        <div class="row g-4 mb-4">
          <!-- Line Chart: Mượn theo tháng -->
          <div class="col-12 col-lg-8">
            <div class="chart-card h-100">
              <div class="chart-card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                  <h6 class="chart-title mb-0">
                    <i class="fas fa-chart-area me-2 text-primary"></i>Hoạt Động Mượn Sách
                  </h6>
                  <p class="chart-subtitle mb-0">Số phiếu mượn và số quyển sách mượn ({{ activeRangeLabel }})</p>
                </div>
                <div class="time-range-group btn-group btn-group-sm" role="group" aria-label="Khoảng thời gian thống kê">
                  <button
                    v-for="opt in RANGE_OPTIONS"
                    :key="opt.value"
                    type="button"
                    class="btn btn-sm"
                    :class="selectedRange === opt.value ? 'btn-primary fw-semibold' : 'btn-outline-secondary'"
                    :disabled="loadingRange"
                    @click="onSelectRange(opt.value)"
                  >
                    {{ opt.label }}
                  </button>
                </div>
              </div>
              <div class="chart-body" style="height: 260px;">
                <canvas ref="lineChartRef"></canvas>
              </div>
            </div>
          </div>

          <!-- Doughnut Chart: Trạng thái phiếu mượn -->
          <div class="col-12 col-lg-4">
            <div class="chart-card h-100">
              <div class="chart-card-header d-flex justify-content-between align-items-center">
                <div>
                  <h6 class="chart-title mb-0">
                    <i class="fas fa-chart-pie me-2 text-success"></i>Phân Bổ Trạng Thái
                  </h6>
                  <p class="chart-subtitle mb-0">Tổng phiếu mượn theo trạng thái</p>
                </div>
                <span class="badge bg-light text-dark border">
                  {{ totalPhieuMuon }} phiếu
                </span>
              </div>
              <div class="chart-body d-flex flex-column align-items-center justify-content-center py-2">
                <div class="doughnut-canvas-wrapper position-relative d-flex justify-content-center align-items-center">
                  <canvas ref="doughnutChartRef" style="max-width: 200px; max-height: 200px;"></canvas>
                </div>

                <!-- Chú thích chi tiết số lượng & % -->
                <div v-if="activeStatusList.length > 0" class="doughnut-legend-grid mt-3 w-100">
                  <div
                    v-for="item in activeStatusList"
                    :key="item.key"
                    class="doughnut-legend-pill"
                  >
                    <span class="status-dot" :style="{ background: item.color }"></span>
                    <span class="legend-name">{{ item.label }}:</span>
                    <span class="legend-val" :style="{ color: item.color }">{{ item.count }}</span>
                    <span class="legend-pct text-muted">({{ item.percentage }}%)</span>
                  </div>
                </div>
                <div v-else class="text-muted small mt-3">
                  Chưa có dữ liệu phiếu mượn
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- === TOP SÁCH + TRẠNG THÁI CHI TIẾT === -->
        <div class="row g-4">
          <!-- Bar Chart: Top sách -->
          <div class="col-12 col-lg-7">
            <div class="chart-card h-100">
              <div class="chart-card-header">
                <div>
                  <h6 class="chart-title mb-0">
                    <i class="fas fa-trophy me-2 text-warning"></i>Top Sách Được Mượn Nhiều Nhất
                  </h6>
                  <p class="chart-subtitle mb-0">Tính theo tổng số lượng quyển đã được mượn</p>
                </div>
              </div>
              <div class="chart-body" style="height: 280px;">
                <canvas ref="barChartRef"></canvas>
              </div>
            </div>
          </div>

          <!-- Status Detail Table -->
          <div class="col-12 col-lg-5">
            <div class="chart-card h-100">
              <div class="chart-card-header">
                <div>
                  <h6 class="chart-title mb-0">
                    <i class="fas fa-list-check me-2 text-info"></i>Chi Tiết Theo Trạng Thái
                  </h6>
                  <p class="chart-subtitle mb-0">Số phiếu mượn chia theo từng trạng thái</p>
                </div>
              </div>
              <div class="chart-body">
                <div class="status-list">
                  <router-link
                    v-for="item in statusDetailList"
                    :key="item.key"
                    :to="'/muonsach?status=' + item.key"
                    class="status-row text-decoration-none d-block cursor-pointer"
                    :title="'Lọc phiếu mượn ' + item.label"
                  >
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <span class="status-dot" :style="{ background: item.color }"></span>
                      <span class="status-name text-dark">{{ item.label }}</span>
                      <div class="ms-auto text-end">
                        <span class="status-count fw-bold" :style="{ color: item.color }">
                          {{ item.count }}
                        </span>
                        <span class="status-pct text-muted ms-1" style="font-size: 0.78rem;">
                          ({{ totalPhieuMuon > 0 ? ((item.count / totalPhieuMuon) * 100).toFixed(1).replace(/\.0$/, '') : 0 }}%)
                        </span>
                      </div>
                    </div>
                    <div class="progress" style="height: 6px; border-radius: 99px;">
                      <div
                        class="progress-bar"
                        :style="{
                          width: totalPhieuMuon > 0 ? (item.count / totalPhieuMuon * 100) + '%' : '0%',
                          background: item.color
                        }"
                      ></div>
                    </div>
                  </router-link>

                  <div class="mt-3 pt-3 border-top text-center">
                    <small class="text-muted">
                      Tổng: <strong class="text-dark">{{ totalPhieuMuon }}</strong> phiếu mượn trong hệ thống
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick actions row -->
        <div class="row g-3 mt-2">
          <div class="col-12">
            <div class="quick-actions-bar">
              <span class="quick-title">Lối tắt nhanh:</span>
              <router-link to="/muonsach?status=chờ duyệt" class="quick-btn">
                <i class="fas fa-clock me-1"></i>Phiếu chờ duyệt
                <span v-if="stats.tongQuan?.choDuyet" class="badge bg-warning text-dark ms-1">{{ stats.tongQuan.choDuyet }}</span>
              </router-link>
              <router-link to="/muonsach?status=đã duyệt" class="quick-btn">
                <i class="fas fa-hand-holding me-1 text-info"></i>Chờ nhận sách
                <span v-if="stats.tongQuan?.daDuyet" class="badge bg-info ms-1">{{ stats.tongQuan.daDuyet }}</span>
              </router-link>
              <router-link to="/muonsach?status=quá hạn" class="quick-btn">
                <i class="fas fa-exclamation-triangle me-1 text-danger"></i>Quá hạn
                <span v-if="stats.tongQuan?.quaHan" class="badge bg-danger ms-1">{{ stats.tongQuan.quaHan }}</span>
              </router-link>
              <router-link to="/docgia?status=BiKhoa" class="quick-btn">
                <i class="fas fa-user-lock me-1 text-secondary"></i>Tài khoản bị khóa
                <span v-if="stats.tongQuan?.docGiaBiKhoa" class="badge bg-secondary ms-1">{{ stats.tongQuan.docGiaBiKhoa }}</span>
              </router-link>
              <router-link to="/sach" class="quick-btn">
                <i class="fas fa-book me-1 text-primary"></i>Quản lý sách
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast thông báo xuất báo cáo -->
    <div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 1055;">
      <div :id="exportToastId" class="toast align-items-center text-white border-0" :class="exportToastType" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
          <div class="toast-body fw-medium d-flex align-items-center">
            <i class="fas me-2 fs-5" :class="exportToastType === 'bg-success' ? 'fa-check-circle' : 'fa-exclamation-circle'"></i>
            {{ exportToastMessage }}
          </div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import {
  Chart,
  LineElement, BarElement, ArcElement,
  PointElement, LinearScale, CategoryScale,
  Tooltip, Legend, Filler,
  DoughnutController, LineController, BarController
} from 'chart.js'
import ChartDataLabels from 'chartjs-plugin-datalabels'
import { Toast } from 'bootstrap'
import DashboardService from '@/services/dashboard.service'
import ExportService from '@/services/export.service'

// Register Chart.js components
Chart.register(
  LineElement, BarElement, ArcElement,
  PointElement, LinearScale, CategoryScale,
  Tooltip, Legend, Filler,
  DoughnutController, LineController, BarController
)

// Tắt datalabels mặc định cho các biểu đồ khác (Line, Bar)
Chart.defaults.set('plugins.datalabels', { display: false })

// Refs
const lineChartRef = ref(null)
const doughnutChartRef = ref(null)
const barChartRef = ref(null)

let lineChart = null
let doughnutChart = null
let barChart = null

const loading = ref(true)
const error = ref(null)
const stats = ref({})
const lastUpdated = ref('')

// ========== Excel export ==========
const exporting = ref(false)
const exportToastId = 'exportReportToast'
const exportToastMessage = ref('')
const exportToastType = ref('bg-success')
let exportToast = null

// ========== Time range options ==========
const RANGE_OPTIONS = [
  { value: '7d', label: '7 ngày' },
  { value: '14d', label: '14 ngày' },
  { value: '1m', label: '1 tháng' },
  { value: '3m', label: '3 tháng' },
  { value: '6m', label: '6 tháng' },
]
const selectedRange = ref('6m')
const loadingRange = ref(false)

const activeRangeLabel = computed(() => {
  const found = RANGE_OPTIONS.find(o => o.value === selectedRange.value)
  return found ? found.label : '6 tháng'
})

// ========== Status detail config ==========
const STATUS_CONFIG = [
  { key: 'chờ duyệt',     label: 'Chờ Duyệt',       color: '#f59e0b' },
  { key: 'đã duyệt',      label: 'Đã Duyệt',         color: '#3b82f6' },
  { key: 'đang mượn',     label: 'Đang Mượn',         color: '#6366f1' },
  { key: 'đang chờ trả',  label: 'Đang Chờ Trả',     color: '#8b5cf6' },
  { key: 'đã trả',        label: 'Đã Trả',            color: '#10b981' },
  { key: 'quá hạn',       label: 'Quá Hạn',           color: '#ef4444' },
  { key: 'từ chối',       label: 'Từ Chối',           color: '#6b7280' },
]

const statusDetailList = computed(() => {
  const detail = stats.value?.chiTietTrangThai || {}
  return STATUS_CONFIG.map(cfg => ({
    ...cfg,
    count: detail[cfg.key]?.count || 0,
  }))
})

const totalPhieuMuon = computed(() =>
  statusDetailList.value.reduce((sum, s) => sum + s.count, 0)
)

const activeStatusList = computed(() => {
  const total = totalPhieuMuon.value
  return statusDetailList.value
    .filter(s => s.count > 0)
    .map(s => ({
      ...s,
      percentage: total > 0 ? ((s.count / total) * 100).toFixed(1).replace(/\.0$/, '') : '0'
    }))
})

// ========== Chart helpers ==========
function destroyCharts() {
  if (lineChart) { lineChart.destroy(); lineChart = null }
  if (doughnutChart) { doughnutChart.destroy(); doughnutChart = null }
  if (barChart) { barChart.destroy(); barChart = null }
}

function buildLineChart(data, range = selectedRange.value) {
  if (!lineChartRef.value) return
  const ctx = lineChartRef.value.getContext('2d')

  const periods = []
  const labels = []

  if (range === '7d') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const p = d.toISOString().split('T')[0]
      periods.push(p)
      const parts = p.split('-')
      labels.push(`${parseInt(parts[2])}/${parseInt(parts[1])}`)
    }
  } else if (range === '14d') {
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const p = d.toISOString().split('T')[0]
      periods.push(p)
      const parts = p.split('-')
      labels.push(`${parseInt(parts[2])}/${parseInt(parts[1])}`)
    }
  } else if (range === '1m') {
    for (let i = 29; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const p = d.toISOString().split('T')[0]
      periods.push(p)
      const parts = p.split('-')
      labels.push(`${parseInt(parts[2])}/${parseInt(parts[1])}`)
    }
  } else if (range === '3m') {
    for (let i = 2; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const p = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      periods.push(p)
      const parts = p.split('-')
      labels.push(`T${parseInt(parts[1])}/${parts[0]}`)
    }
  } else {
    // 6m
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const p = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      periods.push(p)
      const parts = p.split('-')
      labels.push(`T${parseInt(parts[1])}/${parts[0]}`)
    }
  }

  const labelMap = {}
  ;(data || []).forEach(row => {
    if (row && row._id) {
      labelMap[row._id] = row
    }
  })

  const phieuData = periods.map(p => labelMap[p]?.soPhieuMuon || 0)
  const quyenData = periods.map(p => labelMap[p]?.soSachMuon || 0)

  lineChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Số phiếu mượn',
          data: phieuData,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.12)',
          borderWidth: 2.5,
          pointRadius: range === '1m' ? 2 : 4,
          pointHoverRadius: 6,
          tension: 0.35,
          fill: true,
        },
        {
          label: 'Số quyển sách',
          data: quyenData,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.08)',
          borderWidth: 2.5,
          pointRadius: range === '1m' ? 2 : 4,
          pointHoverRadius: 6,
          tension: 0.35,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8, font: { size: 12 } } },
        tooltip: { mode: 'index', intersect: false },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: 11 },
            maxTicksLimit: range === '1m' ? 10 : 15,
          },
        },
        y: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 11 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
      },
    },
  })
}

function buildDoughnutChart() {
  if (!doughnutChartRef.value) return
  const ctx = doughnutChartRef.value.getContext('2d')

  const items = statusDetailList.value.filter(s => s.count > 0)
  const labels = items.map(s => s.label)
  const data   = items.map(s => s.count)
  const colors = items.map(s => s.color)
  const total  = data.reduce((a, b) => a + b, 0)

  doughnutChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 6,
      }],
    },
    plugins: [
      ChartDataLabels,
      {
        id: 'doughnutCenterText',
        beforeDraw(chart) {
          const { ctx: chartCtx, chartArea } = chart
          if (!chartArea) return
          const centerX = (chartArea.left + chartArea.right) / 2
          const centerY = (chartArea.top + chartArea.bottom) / 2

          chartCtx.save()
          chartCtx.textAlign = 'center'
          chartCtx.textBaseline = 'middle'

          chartCtx.font = '500 11px system-ui, -apple-system, sans-serif'
          chartCtx.fillStyle = '#6b7280'
          chartCtx.fillText('Tổng phiếu', centerX, centerY - 10)

          chartCtx.font = 'bold 18px system-ui, -apple-system, sans-serif'
          chartCtx.fillStyle = '#111827'
          chartCtx.fillText(`${total}`, centerX, centerY + 10)

          chartCtx.restore()
        }
      }
    ],
    options: {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        datalabels: {
          display: (context) => {
            const val = context.dataset.data[context.dataIndex]
            if (!val || total === 0) return false
            const share = (val / total) * 100
            return share >= 5
          },
          color: '#ffffff',
          font: {
            weight: 'bold',
            size: 11,
          },
          textAlign: 'center',
          formatter: (value) => {
            if (!total || value === 0) return ''
            const pct = ((value / total) * 100).toFixed(1).replace(/\.0$/, '')
            const share = (value / total) * 100
            if (share < 8) {
              return `${pct}%`
            }
            return `${value}\n(${pct}%)`
          },
          textShadowBlur: 4,
          textShadowColor: 'rgba(0, 0, 0, 0.45)',
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              const val = ctx.raw || 0
              const pct = total > 0 ? ((val / total) * 100).toFixed(1).replace(/\.0$/, '') : 0
              return ` ${ctx.label}: ${val} phiếu (${pct}%)`
            }
          }
        },
      },
    },
  })
}

function buildBarChart(topSach) {
  if (!barChartRef.value) return
  const ctx = barChartRef.value.getContext('2d')

  const top = (topSach || []).slice(0, 7)
  const labels = top.map(s => {
    const name = s.tenSach || 'Không xác định'
    return name.length > 22 ? name.substring(0, 22) + '…' : name
  })
  const data   = top.map(s => s.soLanMuon || 0)

  const gradient = ctx.createLinearGradient(0, 0, 0, 250)
  gradient.addColorStop(0, 'rgba(99,102,241,0.9)')
  gradient.addColorStop(1, 'rgba(139,92,246,0.5)')

  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Số quyển mượn',
        data,
        backgroundColor: gradient,
        borderRadius: 8,
        borderSkipped: false,
        barThickness: 28,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.raw} quyển mượn`
          }
        },
      },
      scales: {
        x: { beginAtZero: true, ticks: { stepSize: 1, font: { size: 11 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
        y: { grid: { display: false }, ticks: { font: { size: 11 } } },
      },
    },
  })
}

// ========== Data fetching ==========
let refreshTimer = null

const fetchStats = async (isManual = false) => {
  if (isManual) {
    loading.value = true
    destroyCharts()
  }
  error.value = null

  try {
    const res = await DashboardService.getStats(selectedRange.value, isManual ? { fresh: true } : {})
    stats.value = res.data

    const now = new Date()
    lastUpdated.value = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

    loading.value = false
    await nextTick()

    buildLineChart(stats.value.hoatDongMuon || stats.value.muonTheoThang, selectedRange.value)
    buildDoughnutChart()
    buildBarChart(stats.value.topSach)
  } catch (err) {
    loading.value = false
    if (isManual) {
      error.value = err.response?.data?.message || err.message || 'Lỗi không xác định'
    }
  }
}

const handleExport = async () => {
  if (exporting.value) return
  exporting.value = true
  try {
    const result = await ExportService.exportToExcel()
    exportToastMessage.value = result.message || 'Xuất báo cáo Excel thành công!'
    exportToastType.value = 'bg-success'
  } catch (err) {
    exportToastMessage.value = err.message || 'Không thể xuất báo cáo Excel.'
    exportToastType.value = 'bg-danger'
  } finally {
    exporting.value = false
    exportToast?.show()
  }
}

const onSelectRange = async (rangeVal) => {
  if (selectedRange.value === rangeVal || loadingRange.value) return
  selectedRange.value = rangeVal
  loadingRange.value = true
  try {
    const res = await DashboardService.getStats(rangeVal)
    stats.value = res.data
    if (lineChart) {
      lineChart.destroy()
      lineChart = null
    }
    await nextTick()
    buildLineChart(res.data.hoatDongMuon || res.data.muonTheoThang, rangeVal)
  } catch (err) {
    console.error('Lỗi lọc theo thời gian:', err)
  } finally {
    loadingRange.value = false
  }
}

const handleWindowFocus = () => {
  fetchStats(false)
}

onMounted(() => {
  exportToast = new Toast(document.getElementById(exportToastId))
  fetchStats(true)
  refreshTimer = setInterval(() => fetchStats(false), 15000)
  window.addEventListener('focus', handleWindowFocus)
})

onBeforeUnmount(() => {
  destroyCharts()
  if (refreshTimer) clearInterval(refreshTimer)
  window.removeEventListener('focus', handleWindowFocus)
})
</script>

<style scoped>
.dashboard-page {
  background: #f8f9fb;
  min-height: 100vh;
}

/* ---- KPI Cards ---- */
.kpi-card {
  background: #fff;
  border-radius: 16px;
  padding: 1.2rem 1.4rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
  border: 1px solid #e9ecef;
  transition: transform 0.18s, box-shadow 0.18s;
}
.kpi-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 18px rgba(0,0,0,0.1);
}
.kpi-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.kpi-body { flex: 1; }
.kpi-label {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #6b7280;
  margin-bottom: 2px;
}
.kpi-value {
  font-size: 2rem;
  font-weight: 800;
  color: #111827;
  line-height: 1.1;
  margin-bottom: 2px;
}
.kpi-sub { font-size: 0.75rem; }

/* ---- Chart Cards ---- */
.chart-card {
  background: #fff;
  border-radius: 16px;
  padding: 1.2rem 1.4rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.07);
  border: 1px solid #e9ecef;
  display: flex;
  flex-direction: column;
}
.chart-card-header {
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #f0f0f0;
}
.chart-title {
  font-weight: 700;
  color: #111827;
  font-size: 0.88rem;
}
.chart-subtitle {
  font-size: 0.72rem;
  color: #9ca3af;
  margin-top: 2px;
}
.time-range-group .btn {
  font-size: 0.75rem;
  padding: 0.22rem 0.55rem;
  font-weight: 500;
  transition: all 0.15s ease;
}
.chart-body {
  flex: 1;
  position: relative;
}

/* ---- Doughnut Legend ---- */
.doughnut-canvas-wrapper {
  width: 100%;
}
.doughnut-legend-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  justify-content: center;
}
.doughnut-legend-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.22rem 0.55rem;
  background: #f8fafc;
  border-radius: 99px;
  border: 1px solid #e2e8f0;
  font-size: 0.75rem;
  line-height: 1.2;
}
.doughnut-legend-pill .legend-name {
  color: #4b5563;
}
.doughnut-legend-pill .legend-val {
  font-weight: 700;
}
.doughnut-legend-pill .legend-pct {
  font-size: 0.72rem;
  font-weight: 500;
}

/* ---- Status Detail List ---- */
.status-list { padding: 0.25rem 0; }
.status-row { margin-bottom: 0.85rem; }
.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-block;
}
.status-name { font-size: 0.82rem; color: #374151; }
.status-count { font-size: 0.88rem; }

/* ---- Quick Actions ---- */
.quick-actions-bar {
  background: #fff;
  border-radius: 14px;
  padding: 0.85rem 1.2rem;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  box-shadow: 0 1px 4px rgba(0,0,0,0.06);
  border: 1px solid #e9ecef;
}
.quick-title {
  font-size: 0.78rem;
  color: #9ca3af;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-right: 0.25rem;
}
.quick-btn {
  display: inline-flex;
  align-items: center;
  padding: 0.3rem 0.85rem;
  border-radius: 99px;
  font-size: 0.8rem;
  font-weight: 500;
  color: #374151;
  background: #f3f4f6;
  text-decoration: none;
  transition: background 0.15s, color 0.15s;
  border: 1px solid #e5e7eb;
}
.quick-btn:hover {
  background: #e0e7ff;
  color: #4338ca;
  border-color: #c7d2fe;
}
</style>
