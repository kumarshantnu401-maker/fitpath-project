if (!localStorage.getItem('fitpath_auth') && !localStorage.getItem('fitpath_token')) {
  window.location.replace('index.html?login=1')
}
function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function getStore(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
function setStore(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val))
  } catch {}
}
const xpKey = 'fitpath_xp'
const progKey = 'fitpath_progress'
const tasksKey = 'fitpath_tasks'
const habitsKey = 'fitpath_habits'
const logsKey = `fitpath_log_${todayKey()}`
const xpLedgerKey = 'fitpath_xp_ledger'
const targetWeightKey = 'fitpath_target_weight'

const dailyLogForm = document.getElementById('dailyLogForm')
const logSummary = document.getElementById('logSummary')
const canvas = document.getElementById('progressCanvas')
const xpFill = document.getElementById('xpFill')
const xpValue = document.getElementById('xpValue')
const xpToNext = document.getElementById('xpToNext')
const levelBadge = document.getElementById('levelBadge')
const taskList = document.getElementById('taskList')
const habitList = document.getElementById('habitList')
const exportBtn = document.getElementById('exportBtn')
const importBtn = document.getElementById('importBtn')
const importFile = document.getElementById('importFile')
const resetBtn = document.getElementById('resetBtn')
const dashAvatar = document.getElementById('dashAvatar')
const dashDate = document.getElementById('dashDate')
const timeAll = document.getElementById('timeAll')
const time7 = document.getElementById('time7')
const time30 = document.getElementById('time30')
const trendLastEl = document.getElementById('trendLast')
const trendAvgEl = document.getElementById('trendAvg')
const goalRing = document.getElementById('goalRing')
const goalPercent = document.getElementById('goalPercent')
const setTargetBtn = document.getElementById('setTargetBtn')

let xp = getStore(xpKey, 0)
let progress = getStore(progKey, [])
let tasks = getStore(tasksKey, {})
let habits = getStore(habitsKey, {})
let viewDays = 0
let xpLedger = getStore(xpLedgerKey, [])
let targetWeight = getStore(targetWeightKey, null)

function getUserName() {
  try {
    const u = JSON.parse(localStorage.getItem('fitpath_user') || 'null')
    return u && (u.name || u.email) ? (u.name || u.email) : 'User'
  } catch { return 'User' }
}
function updateHeader() {
  if (dashAvatar) {
    const name = getUserName()
    dashAvatar.textContent = String(name).trim().charAt(0).toUpperCase()
  }
  if (dashDate) {
    const d = new Date()
    dashDate.textContent = d.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })
  }
}
function getChartData() {
  if (!progress || progress.length === 0) return []
  if (!viewDays || viewDays <= 0) return progress
  return progress.slice(Math.max(0, progress.length - viewDays))
}
function setTimeframe(days) {
  viewDays = days
  ;[timeAll, time7, time30].forEach(btn => {
    if (!btn) return
    const active = (btn === timeAll && days === 0) || (btn === time7 && days === 7) || (btn === time30 && days === 30)
    btn.classList.toggle('active', active)
    btn.setAttribute('aria-selected', String(active))
  })
  drawChart()
}
function updateStats() {
  const xpStat = document.getElementById('xpStat')
  const weightStat = document.getElementById('weightStat')
  const streakStat = document.getElementById('streakStat')
  if (xpStat) xpStat.textContent = String(xp)
  const todayEntry = getStore(logsKey, null)
  if (weightStat) weightStat.textContent = todayEntry && todayEntry.weight ? `${todayEntry.weight} kg` : '—'
  let top = 0
  Object.keys(habits || {}).forEach(k => {
    top = Math.max(top, habits[k]?.streak || 0)
  })
  if (streakStat) streakStat.textContent = String(top)
}
function updateTrends() {
  const data = progress || []
  if (data.length >= 2) {
    const last = data[data.length - 1]
    const prev = data[data.length - 2]
    const d = last - prev
    if (trendLastEl) trendLastEl.textContent = `${d >= 0 ? '↑' : '↓'} ${Math.abs(d).toFixed(1)} kg`
  } else {
    if (trendLastEl) trendLastEl.textContent = '—'
  }
  if (data.length >= 2) {
    const start = Math.max(0, data.length - 7)
    let s = 0, c = 0
    for (let i = start; i < data.length; i++) { s += data[i]; c++ }
    const avg = c ? s / c : 0
    const cur = data[data.length - 1]
    const d2 = cur - avg
    if (trendAvgEl) trendAvgEl.textContent = `avg ${d2 >= 0 ? '↑' : '↓'} ${Math.abs(d2).toFixed(1)} kg`
  } else {
    if (trendAvgEl) trendAvgEl.textContent = '—'
  }
}
function updateGoalRing() {
  const data = progress || []
  if (!goalRing || !goalPercent || !targetWeight || data.length < 1) return
  const start = data[0]
  const cur = data[data.length - 1]
  let pct = 0
  if (targetWeight !== start) {
    if (targetWeight < start) {
      const denom = (start - targetWeight)
      pct = denom ? ((start - cur) / denom) * 100 : 0
    } else {
      const denom = (targetWeight - start)
      pct = denom ? ((cur - start) / denom) * 100 : 0
    }
  }
  pct = Math.max(0, Math.min(100, pct))
  goalRing.style.setProperty('--goal-pct', `${pct}%`)
  goalPercent.textContent = `${Math.round(pct)}%`
}
function setTarget() {
  const v = window.prompt('Enter target weight (kg):', targetWeight ? String(targetWeight) : '')
  if (!v) return
  const num = Number(v)
  if (!isFinite(num) || num <= 0) return
  targetWeight = num
  setStore(targetWeightKey, targetWeight)
  updateGoalRing()
}
function renderXpLedger() {
  const list = document.getElementById('xpLedgerList')
  if (!list) return
  list.innerHTML = ''
  const recent = (xpLedger || []).slice(-5).reverse()
  recent.forEach(item => {
    const li = document.createElement('li')
    const dt = new Date(item.ts)
    const t = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    li.innerHTML = `<span>${item.source}</span><span>+${item.amount} XP • ${t}</span>`
    list.appendChild(li)
  })
}
function pushLedger(source, amount) {
  xpLedger.push({ source, amount, ts: Date.now() })
  setStore(xpLedgerKey, xpLedger)
  renderXpLedger()
}

function levelFromXp(x) {
  return Math.floor(x / 100) + 1
}
function updateXpUI() {
  const lvl = levelFromXp(xp)
  const intoLevel = xp % 100
  if (xpFill) xpFill.style.width = `${intoLevel}%`
  if (xpValue) xpValue.textContent = `${xp} XP`
  if (xpToNext) xpToNext.textContent = `${100 - intoLevel} XP to next level`
  levelBadge.textContent = `Lv ${lvl}`
}
function showToast(msg) {
  const c = document.getElementById('toastContainer')
  if (!c) return
  const el = document.createElement('div')
  el.className = 'toast'
  el.textContent = msg
  c.appendChild(el)
  setTimeout(() => {
    el.style.opacity = '0'
    el.style.transform = 'translateY(-6px)'
    setTimeout(() => { c.removeChild(el) }, 300)
  }, 1600)
}
function animateXp(from, to) {
  const start = performance.now()
  function step(t) {
    const p = Math.min(1, (t - start) / 600)
    const val = Math.round(from + (to - from) * p)
    if (xpValue) xpValue.textContent = `${val} XP`
    if (xpToNext) xpToNext.textContent = `${100 - (val % 100)} XP to next level`
    if (p < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
function drawChart() {
  if (!canvas) return
  const dpr = Math.max(1, Math.floor(window.devicePixelRatio || 1))
  const cssW = canvas.clientWidth || canvas.width
  const cssH = canvas.clientHeight || canvas.height
  const physW = Math.max(1, Math.round(cssW * dpr))
  const physH = Math.max(1, Math.round(cssH * dpr))
  if (canvas.width !== physW) canvas.width = physW
  if (canvas.height !== physH) canvas.height = physH
  const ctx = canvas.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.scale(physW / (cssW || 1), physH / (cssH || 1))
  ctx.clearRect(0, 0, cssW, cssH)
  const padding = 24
  ctx.strokeStyle = '#94a3b8'
  ctx.lineWidth = 1.25
  ctx.beginPath()
  ctx.moveTo(padding, cssH - padding)
  ctx.lineTo(cssW - padding, cssH - padding)
  ctx.moveTo(padding, padding)
  ctx.lineTo(padding, cssH - padding)
  ctx.stroke()
  const data = getChartData()
  const hasData = data && data.length > 1
  const maxVal = Math.max(...data) || 1
  const stepX = (cssW - padding * 2) / Math.max(1, data.length - 1)
  const useFittr = document.body.classList.contains('fittr-theme')
  const grad = ctx.createLinearGradient(padding, 0, cssW - padding, 0)
  if (useFittr) {
    grad.addColorStop(0, '#2563eb')
    grad.addColorStop(1, '#22d3ee')
  } else {
    grad.addColorStop(0, '#ff6b6b')
    grad.addColorStop(1, '#f59e0b')
  }
  ctx.strokeStyle = grad
  ctx.lineWidth = 2
  ctx.beginPath()
  let lastX = padding
  let lastY = cssH - padding
  data.forEach((v, i) => {
    const x = padding + i * stepX
    const y = cssH - padding - (v / maxVal) * (cssH - padding * 2)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
    lastX = x
    lastY = y
  })
  ctx.stroke()
  const fillGrad = ctx.createLinearGradient(padding, 0, cssW - padding, 0)
  if (useFittr) {
    fillGrad.addColorStop(0, 'rgba(37, 99, 235, 0.12)')
    fillGrad.addColorStop(1, 'rgba(34, 211, 238, 0.12)')
  } else {
    fillGrad.addColorStop(0, 'rgba(255, 107, 107, 0.12)')
    fillGrad.addColorStop(1, 'rgba(245, 158, 11, 0.12)')
  }
  ctx.lineTo(lastX, cssH - padding)
  ctx.lineTo(padding, cssH - padding)
  ctx.closePath()
  ctx.fillStyle = fillGrad
  ctx.fill()
  ctx.fillStyle = '#dc2626'
  data.forEach((v, i) => {
    const x = padding + i * stepX
    const y = cssH - padding - (v / maxVal) * (cssH - padding * 2)
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  })
  if (hasData && data.length > 1) {
    const avg = []
    for (let i = 0; i < data.length; i++) {
      let s = 0, c = 0
      for (let j = Math.max(0, i - 6); j <= i; j++) {
        s += data[j]; c++
      }
      avg.push(s / c)
    }
    ctx.setLineDash([5, 4])
    ctx.strokeStyle = '#64748b'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    avg.forEach((v, i) => {
      const x = padding + i * stepX
      const y = cssH - padding - (v / maxVal) * (cssH - padding * 2)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
    ctx.setLineDash([])
  }
  if (!hasData) {
    ctx.font = '14px Inter, Arial, sans-serif'
    ctx.fillStyle = '#64748b'
    const msg = 'Log your weight to see the progress chart'
    const textWidth = ctx.measureText(msg).width
    const cx = (cssW - textWidth) / 2
    const cy = cssH / 2
    ctx.fillText(msg, cx, cy)
  }
}
function saveProgress() {
  setStore(progKey, progress)
}
function saveXp() {
  setStore(xpKey, xp)
}
function exportData() {
  const token = localStorage.getItem('fitpath_token')
  if (token && typeof apiFetch === 'function') {
    apiFetch('/export', { method: 'GET' })
      .then(data => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `fitpath-export-${todayKey()}.json`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        showToast('Exported')
      })
      .catch(() => {
        showToast('Export failed')
      })
    return
  }
  const store = {}
  store[xpKey] = xp
  store[progKey] = progress
  store[tasksKey] = tasks
  store[habitsKey] = habits
  store[xpLedgerKey] = xpLedger
  store[targetWeightKey] = targetWeight
  const logs = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('fitpath_log_')) {
      logs[k] = getStore(k, null)
    }
  }
  store.logs = logs
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `fitpath-data-${todayKey()}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
function importDataFile(file) {
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result)
      const token = localStorage.getItem('fitpath_token')
      if (token && typeof apiFetch === 'function') {
        apiFetch('/import', { method: 'POST', body: JSON.stringify(data) })
          .then(() => {
            showToast('Imported')
          })
          .catch(() => {
            showToast('Import failed')
          })
      } else {
        if (typeof data[progKey] !== 'undefined') { progress = data[progKey] || []; saveProgress() }
        if (typeof data[xpKey] !== 'undefined') { xp = data[xpKey] || 0; saveXp() }
        if (typeof data[tasksKey] !== 'undefined') { tasks = data[tasksKey] || {}; setStore(tasksKey, tasks) }
        if (typeof data[habitsKey] !== 'undefined') { habits = data[habitsKey] || {}; setStore(habitsKey, habits) }
        if (data.logs) {
          Object.keys(data.logs).forEach(k => setStore(k, data.logs[k]))
        }
        updateXpUI()
        drawChart()
        renderTasks()
        renderHabits()
        initLogSummary()
        showToast('Data imported')
      }
    } catch {
      showToast('Import failed')
    }
  }
  reader.readAsText(file)
}
function resetData() {
  const ok = window.confirm('Reset all tracking data?')
  if (!ok) return
  xp = 0
  saveXp()
  progress = []
  saveProgress()
  tasks = {}
  setStore(tasksKey, tasks)
  habits = {}
  setStore(habitsKey, habits)
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('fitpath_log_')) {
      localStorage.removeItem(k)
    }
  }
  const inputs = taskList.querySelectorAll('input[type="checkbox"]')
  inputs.forEach((input, idx) => {
    const id = `t${idx}`
    input.checked = false
    tasks[id] = false
  })
  const streaks = habitList.querySelectorAll('.streak')
  streaks.forEach(el => el.textContent = 'Streak: 0')
  logSummary.textContent = ''
  updateXpUI()
  drawChart()
  updateStats()
  showToast('Data reset')
}
function renderTasks() {
  const inputs = taskList.querySelectorAll('input[type="checkbox"]')
  inputs.forEach((input, idx) => {
    const id = `t${idx}`
    input.checked = !!tasks[id]
    input.addEventListener('change', () => {
      if (input.checked) {
        tasks[id] = true
        const gain = Number(input.dataset.xp || 10)
        const before = xp
        xp += gain
        saveXp()
        setStore(tasksKey, tasks)
        updateXpUI()
        animateXp(before, xp)
        showToast('+' + gain + ' XP')
        pushLedger('Task', gain)
        if (levelFromXp(before) !== levelFromXp(xp)) showToast('Level Up! Lv ' + levelFromXp(xp))
        const label = input.parentElement ? input.parentElement.querySelector('span') : null
        const name = label ? label.textContent.trim() : 'Task'
        if (typeof apiFetch === 'function' && localStorage.getItem('fitpath_token')) {
          apiFetch('/tasks/check', { method: 'POST', body: JSON.stringify({ name, xp: gain }) }).catch(() => {})
        }
      } else {
        tasks[id] = false
        setStore(tasksKey, tasks)
      }
    })
  })
}
function renderHabits() {
  const buttons = habitList.querySelectorAll('.habit-btn')
  buttons.forEach(btn => {
    const name = btn.dataset.habit
    const streakEl = habitList.querySelector(`.streak[data-habit="${name}"]`)
    const current = habits[name]?.streak || 0
    streakEl.textContent = `Streak: ${current}`
    btn.addEventListener('click', () => {
      const today = todayKey()
      const last = habits[name]?.last
      if (last === today) return
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
      const streak = last === yKey ? current + 1 : 1
      habits[name] = { streak, last: today }
      setStore(habitsKey, habits)
      streakEl.textContent = `Streak: ${streak}`
      const before = xp
      xp += 5
      saveXp()
      updateXpUI()
      animateXp(before, xp)
      showToast('+5 XP')
      pushLedger('Habit', 5)
      if (levelFromXp(before) !== levelFromXp(xp)) showToast('Level Up! Lv ' + levelFromXp(xp))
      if (typeof apiFetch === 'function' && localStorage.getItem('fitpath_token')) {
        apiFetch('/habits/' + encodeURIComponent(name) + '/mark', { method: 'POST' }).catch(() => {})
      }
    })
  })
}
dailyLogForm.addEventListener('submit', e => {
  e.preventDefault()
  const wEl = document.getElementById('logWeight')
  const workoutEl = document.getElementById('logWorkout')
  const noteEl = document.getElementById('logNote')
  const weight = Number(wEl.value || 0)
  const workout = workoutEl.value
  const note = noteEl.value.trim()
  const entry = { weight, workout, note, date: todayKey() }
  setStore(logsKey, entry)
  logSummary.textContent = `Today: ${weight ? weight + ' kg, ' : ''}${workout}${note ? ' — ' + note : ''}`
  if (weight > 0) {
    progress.push(weight)
    saveProgress()
    drawChart()
    updateTrends()
    updateGoalRing()
  }
  const before = xp
  xp += 15
  saveXp()
  updateXpUI()
  animateXp(before, xp)
  showToast('+15 XP')
  pushLedger('Daily Log', 15)
  if (levelFromXp(before) !== levelFromXp(xp)) showToast('Level Up! Lv ' + levelFromXp(xp))
  wEl.value = ''
  noteEl.value = ''
  updateStats()
  if (typeof apiFetch === 'function' && localStorage.getItem('fitpath_token')) {
    const iso = new Date().toISOString()
    apiFetch('/logs', { method: 'POST', body: JSON.stringify({ date: iso, weight: weight || null, workout_type: workout, note }) })
      .then(() => {
        apiFetch('/xp', { method: 'GET' }).then(res => {
          if (res && typeof res.total === 'number') {
            xp = res.total
            saveXp()
            updateXpUI()
          }
        }).catch(() => {})
      })
      .catch(() => {})
  }
})
function initLogSummary() {
  const entry = getStore(logsKey, null)
  if (entry) {
    logSummary.textContent = `Today: ${entry.weight ? entry.weight + ' kg, ' : ''}${entry.workout}${entry.note ? ' — ' + entry.note : ''}`
  }
}
updateXpUI()
drawChart()
updateTrends()
updateGoalRing()
renderTasks()
renderHabits()
initLogSummary()
updateHeader()
updateStats()
function syncFromBackend() {
  if (!(typeof apiFetch === 'function' && localStorage.getItem('fitpath_token'))) return
  apiFetch('/xp', { method: 'GET' }, 8000, true).then(res => {
    if (res && typeof res.total === 'number') {
      xp = res.total
      saveXp()
      updateXpUI()
    }
  }).catch(() => {})
  apiFetch('/xp/ledger', { method: 'GET' }, 8000, true).then(rows => {
    if (Array.isArray(rows)) {
      xpLedger = rows.map(r => ({ source: r.source, amount: r.amount, ts: new Date(r.created_at).getTime() }))
      setStore(xpLedgerKey, xpLedger)
      renderXpLedger()
    }
  }).catch(() => {})
  apiFetch('/logs', { method: 'GET' }, 8000, true).then(rows => {
    if (Array.isArray(rows)) {
      const weights = rows.filter(r => typeof r.weight === 'number' && r.weight > 0).map(r => r.weight)
      if (weights.length) {
        progress = weights
        saveProgress()
        drawChart()
        updateTrends()
        updateGoalRing()
      }
    }
  }).catch(() => {})
  apiFetch('/habits', { method: 'GET' }, 8000, true).then(rows => {
    if (Array.isArray(rows)) {
      rows.forEach(r => {
        const last = r.last_marked_date ? todayKey() : habits[r.name]?.last
        habits[r.name] = { streak: r.streak || 0, last: last || null }
      })
      setStore(habitsKey, habits)
      renderHabits()
      updateStats()
    }
  }).catch(() => {})
}
syncFromBackend()
if (timeAll) timeAll.addEventListener('click', () => setTimeframe(0))
if (time7) time7.addEventListener('click', () => setTimeframe(7))
if (time30) time30.addEventListener('click', () => setTimeframe(30))
const workoutChips = document.querySelectorAll('.workout-chip')
workoutChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const v = chip.getAttribute('data-workout')
    const sel = document.getElementById('logWorkout')
    if (sel) sel.value = v
  })
})
const trackLoginBtn = document.getElementById('loginBtn')
const trackSignupBtn = document.getElementById('signupBtn')
if (trackLoginBtn) trackLoginBtn.classList.add('hidden')
if (trackSignupBtn) trackSignupBtn.classList.add('hidden')
if (exportBtn) exportBtn.addEventListener('click', exportData)
if (importBtn) importBtn.addEventListener('click', () => importFile && importFile.click())
if (importFile) importFile.addEventListener('change', () => {
  if (importFile.files && importFile.files[0]) importDataFile(importFile.files[0])
})
if (resetBtn) resetBtn.addEventListener('click', resetData)
if (setTargetBtn) setTargetBtn.addEventListener('click', setTarget)
let resizeTimer
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    drawChart()
    updateTrends()
    updateGoalRing()
  }, 150)
})
