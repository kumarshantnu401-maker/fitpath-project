const navToggle = document.querySelector('.nav-toggle')
const navLinks = document.querySelector('.nav-links')
const signupBtn = document.getElementById('signupBtn')
const getStartedBtn = document.getElementById('getStartedBtn')
const loginBtn = document.getElementById('loginBtn')
const trackingLink = document.getElementById('trackingLink')
const logoutBtn = document.getElementById('logoutBtn')
const modal = document.getElementById('signupModal')
const backdrop = modal ? modal.querySelector('.modal-backdrop') : null
const closeSignup = document.getElementById('closeSignup')
const form = document.getElementById('signupForm')
const formMessage = document.getElementById('formMessage')
const loginModal = document.getElementById('loginModal')
const loginBackdrop = loginModal ? loginModal.querySelector('.modal-backdrop') : null
const closeLogin = document.getElementById('closeLogin')
const loginForm = document.getElementById('loginForm')
const loginMessage = document.getElementById('loginMessage')
const forgotLink = document.getElementById('forgotLink')
const forgotModal = document.getElementById('forgotModal')
const forgotBackdrop = forgotModal ? forgotModal.querySelector('.modal-backdrop') : null
const closeForgot = document.getElementById('closeForgot')
const forgotForm = document.getElementById('forgotForm')
const forgotMessage = document.getElementById('forgotMessage')
const resetModal = document.getElementById('resetModal')
const closeReset = document.getElementById('closeReset')
const resetForm = document.getElementById('resetForm')
const resetMessage = document.getElementById('resetMessage')
const resetTokenInput = document.getElementById('resetToken')
const newPasswordInput = document.getElementById('newPassword')
const logoutLink = document.getElementById('logoutLink')
const toggleButtons = document.querySelectorAll('.toggle-password')
const sideDrawer = document.getElementById('sideDrawer')
const drawerClose = document.getElementById('drawerClose')
const drawerUserName = document.getElementById('drawerUserName')
const drawerLogout = document.getElementById('drawerLogout')
const drawerOpen = document.getElementById('drawerOpen')

function isAuth() {
  return !!localStorage.getItem('fitpath_auth') || !!localStorage.getItem('fitpath_token')
}
function setAuth(user) {
  localStorage.setItem('fitpath_auth', '1')
  if (user) {
    try { localStorage.setItem('fitpath_user', JSON.stringify(user)) } catch {}
  }
}
const API_BASE = localStorage.getItem('fitpath_api') || 'http://127.0.0.1:8000'
function setToken(t) {
  try { localStorage.setItem('fitpath_token', t) } catch {}
}
function getToken() {
  return localStorage.getItem('fitpath_token') || ''
}
function apiFetch(path, opts, timeoutMs = 8000, retry = false) {
  const token = getToken()
  const headers = Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {})
  if (token) headers['Authorization'] = 'Bearer ' + token
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), timeoutMs)
  const fetchOpts = Object.assign({}, opts, { headers, signal: controller.signal })
  return fetch(API_BASE + path, fetchOpts).then(r => {
    clearTimeout(t)
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
  }).catch(err => {
    clearTimeout(t)
    const method = (opts && opts.method) ? String(opts.method).toUpperCase() : 'GET'
    if (retry && method === 'GET') {
      const controller2 = new AbortController()
      const t2 = setTimeout(() => controller2.abort(), timeoutMs)
      const fetchOpts2 = Object.assign({}, opts, { headers, signal: controller2.signal })
      return fetch(API_BASE + path, fetchOpts2).then(r2 => {
        clearTimeout(t2)
        if (!r2.ok) throw new Error(String(r2.status))
        return r2.json()
      })
    }
    throw err
  })
}

function getUser() {
  try { return JSON.parse(localStorage.getItem('fitpath_user') || 'null') } catch { return null }
}
function openDrawer() {
  if (!sideDrawer) return
  sideDrawer.classList.add('open')
  sideDrawer.setAttribute('aria-hidden', 'false')
}
function closeDrawer() {
  if (!sideDrawer) return
  sideDrawer.classList.remove('open')
  sideDrawer.setAttribute('aria-hidden', 'true')
}

function openModal() {
  if (!modal) return
  modal.classList.add('open')
  modal.setAttribute('aria-hidden', 'false')
}
function closeModal() {
  if (!modal) return
  modal.classList.remove('open')
  modal.setAttribute('aria-hidden', 'true')
  if (formMessage) {
    formMessage.textContent = ''
    formMessage.classList.remove('error')
  }
}
function openLoginModal() {
  if (!loginModal) return
  loginModal.classList.add('open')
  loginModal.setAttribute('aria-hidden', 'false')
}
function closeLoginModal() {
  if (!loginModal) return
  loginModal.classList.remove('open')
  loginModal.setAttribute('aria-hidden', 'true')
  if (loginMessage) {
    loginMessage.textContent = ''
    loginMessage.classList.remove('error')
  }
}
function openForgotModal() {
  if (!forgotModal) return
  forgotModal.classList.add('open')
  forgotModal.setAttribute('aria-hidden', 'false')
}
function closeForgotModal() {
  if (!forgotModal) return
  forgotModal.classList.remove('open')
  forgotModal.setAttribute('aria-hidden', 'true')
  if (forgotMessage) {
    forgotMessage.textContent = ''
    forgotMessage.classList.remove('error')
  }
}
function openResetModal() {
  if (!resetModal) return
  resetModal.classList.add('open')
  resetModal.setAttribute('aria-hidden', 'false')
}
function closeResetModal() {
  if (!resetModal) return
  resetModal.classList.remove('open')
  resetModal.setAttribute('aria-hidden', 'true')
  if (resetMessage) {
    resetMessage.textContent = ''
    resetMessage.classList.remove('error')
  }
}

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true'
    navToggle.setAttribute('aria-expanded', String(!expanded))
    navLinks.classList.toggle('open')
  })
}

if (signupBtn) signupBtn.addEventListener('click', openModal)
if (getStartedBtn) getStartedBtn.addEventListener('click', openModal)
if (closeSignup) closeSignup.addEventListener('click', closeModal)
if (backdrop) backdrop.addEventListener('click', closeModal)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal()
})
if (closeLogin) closeLogin.addEventListener('click', closeLoginModal)
if (loginBackdrop) loginBackdrop.addEventListener('click', closeLoginModal)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeLoginModal()
})
if (closeForgot) closeForgot.addEventListener('click', closeForgotModal)
if (forgotBackdrop) forgotBackdrop.addEventListener('click', closeForgotModal)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeForgotModal()
})
if (closeReset) closeReset.addEventListener('click', closeResetModal)
const resetBackdrop = resetModal ? resetModal.querySelector('.modal-backdrop') : null
if (resetBackdrop) resetBackdrop.addEventListener('click', closeResetModal)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeResetModal()
})
if (forgotLink) {
  forgotLink.addEventListener('click', e => {
    e.preventDefault()
    closeLoginModal()
    openForgotModal()
  })
}

if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault()
    const name = form.name.value.trim()
    const email = form.email.value.trim()
    const password = form.password.value
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if (!name || !validEmail || password.length < 6) {
      formMessage.textContent = 'Please fill all fields with valid information'
      formMessage.classList.add('error')
      return
    }
    apiFetch('/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password }) })
      .then(res => {
        if (res && res.access_token) setToken(res.access_token)
        formMessage.textContent = 'Account created successfully'
        formMessage.classList.remove('error')
        setAuth({ name, email })
        form.reset()
        window.location.href = 'tracking.html'
      })
      .catch(() => {
        formMessage.textContent = 'Signup failed'
        formMessage.classList.add('error')
      })
  })
}

if (loginBtn) loginBtn.addEventListener('click', openLoginModal)
if (loginForm) {
  loginForm.addEventListener('submit', e => {
    e.preventDefault()
    const email = loginForm.email.value.trim()
    const password = loginForm.password.value
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if (!validEmail || password.length < 6) {
      loginMessage.textContent = 'Invalid email or password'
      loginMessage.classList.add('error')
      return
    }
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
      .then(res => {
        if (res && res.access_token) setToken(res.access_token)
        loginMessage.textContent = 'Logged in successfully'
        loginMessage.classList.remove('error')
        setAuth({ email })
        loginForm.reset()
        window.location.href = 'tracking.html'
      })
      .catch(() => {
        loginMessage.textContent = 'Login failed'
        loginMessage.classList.add('error')
      })
  })
}
if (forgotForm) {
  forgotForm.addEventListener('submit', e => {
    e.preventDefault()
    const email = forgotForm.email.value.trim()
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if (!validEmail) {
      forgotMessage.textContent = 'Enter a valid email'
      forgotMessage.classList.add('error')
      return
    }
    apiFetch('/auth/forgot', { method: 'POST', body: JSON.stringify({ email }) })
      .then(res => {
        forgotMessage.textContent = 'Reset link sent to your email'
        forgotMessage.classList.remove('error')
        if (res && res.dev_reset_token && resetTokenInput) {
          resetTokenInput.value = res.dev_reset_token
          openResetModal()
        }
        forgotForm.reset()
        setTimeout(closeForgotModal, 1200)
      })
      .catch(() => {
        forgotMessage.textContent = 'Could not send reset link'
        forgotMessage.classList.add('error')
      })
  })
}
if (resetForm) {
  resetForm.addEventListener('submit', e => {
    e.preventDefault()
    const token = resetTokenInput ? resetTokenInput.value.trim() : ''
    const pw = newPasswordInput ? newPasswordInput.value : ''
    if (!token || !pw || pw.length < 6) {
      resetMessage.textContent = 'Enter token and a valid password'
      resetMessage.classList.add('error')
      return
    }
    apiFetch('/auth/reset', { method: 'POST', body: JSON.stringify({ token, new_password: pw }) })
      .then(() => {
        resetMessage.textContent = 'Password updated. Please log in.'
        resetMessage.classList.remove('error')
        resetForm.reset()
        setTimeout(() => {
          closeResetModal()
          openLoginModal()
        }, 1000)
      })
      .catch(() => {
        resetMessage.textContent = 'Reset failed. Check token.'
        resetMessage.classList.add('error')
      })
  })
}
toggleButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-target')
    const input = document.getElementById(targetId)
    const isPassword = input.type === 'password'
    input.type = isPassword ? 'text' : 'password'
    btn.textContent = isPassword ? 'Hide' : 'Show'
    btn.setAttribute('aria-pressed', String(isPassword))
  })
})
const params = new URLSearchParams(window.location.search)
if (params.get('login') === '1') openLoginModal()
if (params.get('signup') === '1') openModal()
if (params.get('reset_token')) {
  if (resetTokenInput) resetTokenInput.value = params.get('reset_token')
  openResetModal()
}
if (trackingLink) {
  if (isAuth()) trackingLink.classList.remove('hidden')
  else trackingLink.classList.add('hidden')
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {})
  })
}
function bindLogout(el) {
  if (!el) return
  el.addEventListener('click', e => {
    e.preventDefault()
    localStorage.removeItem('fitpath_auth')
    localStorage.removeItem('fitpath_user')
    localStorage.removeItem('fitpath_token')
    if ('serviceWorker' in navigator) {
      try {
        navigator.serviceWorker.getRegistrations().then(regs => {
          regs.forEach(r => r.unregister())
        }).catch(() => {})
      } catch {}
    }
    if (window.caches && caches.keys) {
      try {
        caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k)))).catch(() => {})
      } catch {}
    }
    window.location.href = 'index.html'
  })
}
bindLogout(logoutBtn)
bindLogout(logoutLink)
bindLogout(drawerLogout)
if (sideDrawer && isAuth()) {
  const u = getUser()
  const nameText = u && (u.name || u.email) ? (u.name || u.email) : 'User'
  if (drawerUserName) drawerUserName.textContent = 'Welcome, ' + nameText
  if (drawerClose) drawerClose.addEventListener('click', closeDrawer)
}
if (drawerOpen) drawerOpen.addEventListener('click', openDrawer)
if (isAuth()) {
  if (logoutBtn) logoutBtn.classList.remove('hidden')
  if (logoutLink) logoutLink.classList.remove('hidden')
  if (loginBtn) loginBtn.classList.add('hidden')
  if (signupBtn) signupBtn.classList.add('hidden')
  if (drawerOpen) drawerOpen.classList.remove('hidden')
} else {
  if (logoutBtn) logoutBtn.classList.add('hidden')
  if (logoutLink) logoutLink.classList.add('hidden')
  if (loginBtn) loginBtn.classList.remove('hidden')
  if (signupBtn) signupBtn.classList.remove('hidden')
  if (drawerOpen) drawerOpen.classList.add('hidden')
}
const revealEls = Array.from(document.querySelectorAll('.card, .game-card, .stat, .hero-inner'))
revealEls.forEach(el => el.classList.add('reveal'))
const io = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show')
      io.unobserve(entry.target)
    }
  })
}, { threshold: 0.12 })
revealEls.forEach(el => io.observe(el))
