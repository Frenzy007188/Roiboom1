// Authentication functionality
document.addEventListener("DOMContentLoaded", () => {
    const authForm = document.getElementById("auth-form")
    const authTitle = document.getElementById("auth-title")
    const authSubtitle = document.getElementById("auth-subtitle")
    const authSubmit = document.getElementById("auth-submit")
    const switchLink = document.getElementById("switch-link")
    const switchText = document.getElementById("switch-text")
    const confirmPasswordGroup = document.getElementById("confirm-password-group")
    const fullNameGroup = document.getElementById("full-name-group")
    const phoneGroup = document.getElementById("phone-group")
    const referralGroup = document.getElementById("referral-group")
  
    let isSignUp = false
  
    // Check for referral code in URL
    const urlParams = new URLSearchParams(window.location.search)
    const urlReferralCode = urlParams.get("ref")
  
    if (urlReferralCode) {
      document.getElementById("referral-code").value = urlReferralCode
      // Auto switch to signup if referral code is present
      if (!isSignUp) {
        switchToSignUp()
      }
    }
  
    function switchToSignUp() {
      isSignUp = true
      authTitle.textContent = "Create Account"
      authSubtitle.textContent = "Join ROIBoom and start earning today"
      authSubmit.textContent = "Create Account"
      switchText.innerHTML = 'Already have an account? <a href="#" id="switch-link">Sign in</a>'
      confirmPasswordGroup.style.display = "block"
      fullNameGroup.style.display = "block"
      phoneGroup.style.display = "block"
      referralGroup.style.display = "block"
  
      // Re-attach event listener
      document.getElementById("switch-link").addEventListener("click", handleSwitchClick)
    }
  
    function switchToSignIn() {
      isSignUp = false
      authTitle.textContent = "Welcome Back"
      authSubtitle.textContent = "Sign in to your account to continue"
      authSubmit.textContent = "Sign In"
      switchText.innerHTML = 'Don\'t have an account? <a href="#" id="switch-link">Sign up</a>'
      confirmPasswordGroup.style.display = "none"
      fullNameGroup.style.display = "none"
      phoneGroup.style.display = "none"
      referralGroup.style.display = "none"
  
      // Re-attach event listener
      document.getElementById("switch-link").addEventListener("click", handleSwitchClick)
    }
  
    function handleSwitchClick(e) {
      e.preventDefault()
      if (isSignUp) {
        switchToSignIn()
      } else {
        switchToSignUp()
      }
    }
  
    // Initial switch link event listener
    switchLink.addEventListener("click", handleSwitchClick)
  
    // Handle form submission
    authForm.addEventListener("submit", (e) => {
      e.preventDefault()
  
      const email = document.getElementById("email").value.trim()
      const password = document.getElementById("password").value
      const confirmPassword = document.getElementById("confirm-password").value
      const fullName = document.getElementById("full-name").value.trim()
      const phone = document.getElementById("phone").value.trim()
      const referralCode = document.getElementById("referral-code").value.trim().toUpperCase()
  
      // Basic validation
      if (isSignUp) {
        if (password !== confirmPassword) {
          showMessage("Passwords do not match!", "error")
          return
        }
        if (fullName === "") {
          showMessage("Please enter your full name!", "error")
          return
        }
        if (phone === "") {
          showMessage("Please enter your phone number!", "error")
          return
        }
        if (password.length < 6) {
          showMessage("Password must be at least 6 characters long!", "error")
          return
        }
        if (phone.length < 10) {
          showMessage("Please enter a valid phone number!", "error")
          return
        }
        if (!isValidEmail(email)) {
          showMessage("Please enter a valid email address!", "error")
          return
        }
      }
  
      // Simulate authentication
      authSubmit.innerHTML = '<div class="spinner"></div>Processing...'
      authSubmit.disabled = true
  
      setTimeout(() => {
        if (isSignUp) {
          // Check if user already exists
          const existingUsers = JSON.parse(localStorage.getItem("roiboom_users") || "[]")
          const userExists = existingUsers.find((user) => user.email === email)
  
          if (userExists) {
            showMessage("Account with this email already exists!", "error")
            authSubmit.innerHTML = "Create Account"
            authSubmit.disabled = false
            return
          }
  
          // Create new user
          const newUserCode = generateReferralCode()
          const userData = {
            email: email,
            fullName: fullName,
            phone: phone,
            joinDate: new Date().toISOString(),
            mainBalance: 1000, // Welcome bonus
            profitBalance: 0,
            referralBalance: 0,
            totalInvested: 0,
            totalProfit: 0,
            referralCount: 0,
            referralEarnings: 0,
            investments: [],
            transactions: [
              {
                id: generateTransactionId(),
                date: new Date().toISOString(),
                type: "bonus",
                description: "Welcome Bonus",
                amount: 1000,
                status: "success",
                balanceAfter: 1000,
              },
            ],
            referralCode: newUserCode,
            withdrawalPin: "1234",
            usedReferralCode: referralCode || null,
          }
  
          // Process referral if code was provided
          if (referralCode) {
            const referrer = existingUsers.find((user) => user.referralCode === referralCode)
            if (referrer) {
              // Credit referrer
              referrer.referralCount += 1
              referrer.referralBalance += 1000
              referrer.referralEarnings += 1000
  
              referrer.transactions.push({
                id: generateTransactionId(),
                date: new Date().toISOString(),
                type: "referral",
                description: `Referral bonus from ${fullName}`,
                amount: 1000,
                status: "success",
                balanceAfter: referrer.referralBalance,
              })
  
              // Credit new user with referral bonus
              userData.mainBalance += 500 // Bonus for using referral
              userData.transactions.push({
                id: generateTransactionId(),
                date: new Date().toISOString(),
                type: "referral_bonus",
                description: "Referral signup bonus",
                amount: 500,
                status: "success",
                balanceAfter: userData.mainBalance,
              })
  
              // Update referrer in storage
              const updatedUsers = existingUsers.map((user) => (user.referralCode === referralCode ? referrer : user))
              localStorage.setItem("roiboom_users", JSON.stringify(updatedUsers))
  
              showMessage(
                `Account created successfully! You received ₦1,500 (₦1,000 welcome + ₦500 referral bonus). Redirecting...`,
                "success",
              )
            } else {
              showMessage("Invalid referral code, but account created with welcome bonus. Redirecting...", "success")
            }
          } else {
            showMessage("Account created successfully! Welcome bonus of ₦1,000 added. Redirecting...", "success")
          }
  
          // Add new user to users array
          existingUsers.push(userData)
          localStorage.setItem("roiboom_users", JSON.stringify(existingUsers))
          localStorage.setItem("roiboom_user", JSON.stringify(userData))
          localStorage.setItem("roiboom_authenticated", "true")
  
          setTimeout(() => {
            window.location.href = "dashboard.html"
          }, 2000)
        } else {
          // Sign in existing user
          const existingUsers = JSON.parse(localStorage.getItem("roiboom_users") || "[]")
          const user = existingUsers.find((u) => u.email === email)
  
          if (user) {
            localStorage.setItem("roiboom_user", JSON.stringify(user))
            localStorage.setItem("roiboom_authenticated", "true")
            showMessage("Sign in successful! Redirecting...", "success")
            setTimeout(() => {
              window.location.href = "dashboard.html"
            }, 1500)
          } else {
            showMessage("Invalid email or password.", "error")
            authSubmit.innerHTML = "Sign In"
            authSubmit.disabled = false
          }
        }
      }, 2000)
    })
  
    function isValidEmail(email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      return emailRegex.test(email)
    }
  
    function showMessage(message, type) {
      const existingMessage = document.querySelector(".success-message, .error-message")
      if (existingMessage) {
        existingMessage.remove()
      }
  
      const messageDiv = document.createElement("div")
      messageDiv.className = type === "success" ? "success-message" : "error-message"
      messageDiv.textContent = message
  
      authForm.insertBefore(messageDiv, authForm.firstChild)
  
      setTimeout(() => {
        if (messageDiv.parentNode) {
          messageDiv.remove()
        }
      }, 5000)
    }
  
    function generateReferralCode() {
      return "ROI" + Math.random().toString(36).substr(2, 6).toUpperCase()
    }
  
    function generateTransactionId() {
      return "TXN" + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase()
    }
  })
  