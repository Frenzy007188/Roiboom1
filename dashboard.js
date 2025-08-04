// Enhanced Dashboard functionality with perfect mobile responsiveness and features
document.addEventListener("DOMContentLoaded", () => {
    // Check authentication
    if (!localStorage.getItem("roiboom_authenticated")) {
      window.location.href = "index.html"
      return
    }
  
    // Load user data with error handling
    let userData
    try {
      userData = JSON.parse(localStorage.getItem("roiboom_user"))
      if (!userData) {
        throw new Error("No user data found")
      }
    } catch (error) {
      console.error("Error loading user data:", error)
      localStorage.removeItem("roiboom_authenticated")
      window.location.href = "index.html"
      return
    }
  
    // Initialize dashboard
    initializeDashboard()
    updateAllBalances()
    updateInvestmentsTable()
    updateTransactionsTable()
    setupEventListeners()
    processInvestmentReturns()
  
    // Helper function to safely convert to number
    function safeNumber(value, defaultValue = 0) {
      if (value === null || value === undefined || value === "") return defaultValue
      const num = Number(value)
      return isNaN(num) ? defaultValue : num
    }
  
    // Helper function to format currency
    function formatCurrency(amount) {
      const num = safeNumber(amount)
      return `₦${num.toLocaleString()}`
    }
  
    function initializeDashboard() {
      // Ensure all user data properties exist with default values
      userData.mainBalance = safeNumber(userData.mainBalance, 0)
      userData.profitBalance = safeNumber(userData.profitBalance, 0)
      userData.referralBalance = safeNumber(userData.referralBalance, 0)
      userData.totalInvested = safeNumber(userData.totalInvested, 0)
      userData.totalProfit = safeNumber(userData.totalProfit, 0)
      userData.referralCount = safeNumber(userData.referralCount, 0)
      userData.referralEarnings = safeNumber(userData.referralEarnings, 0)
      userData.investments = userData.investments || []
      userData.transactions = userData.transactions || []
  
      const firstName = userData.fullName?.split(" ")[0] || "User"
      document.getElementById("user-name").textContent = `Welcome, ${firstName}`
      document.getElementById("user-name-mobile").textContent = `Welcome, ${firstName}` // For mobile menu
      document.getElementById("referral-link").value = `${window.location.origin}/index.html?ref=${userData.referralCode}`
  
      updateAllBalances()
    }
  
    function updateAllBalances() {
      try {
        const totalBalance =
          safeNumber(userData.mainBalance) + safeNumber(userData.profitBalance) + safeNumber(userData.referralBalance)
  
        // Update all balance displays with proper formatting
        const elements = [
          { id: "header-balance", value: totalBalance },
          { id: "header-balance-mobile", value: totalBalance }, // For mobile menu
          { id: "hero-balance", value: totalBalance },
          { id: "hero-invested", value: userData.totalInvested },
          { id: "hero-profit", value: userData.totalProfit },
          { id: "main-balance", value: userData.mainBalance },
          { id: "profit-balance", value: userData.profitBalance },
          { id: "referral-balance", value: userData.referralBalance },
          { id: "modal-balance", value: userData.mainBalance },
          { id: "available-balance", value: totalBalance },
          { id: "total-referral-earnings", value: userData.referralEarnings },
        ]
  
        elements.forEach(({ id, value }) => {
          const element = document.getElementById(id)
          if (element) {
            element.textContent = formatCurrency(value)
          }
        })
  
        // Update non-currency elements
        const nonCurrencyElements = [
          { id: "total-referrals", value: userData.referralCount },
          { id: "monthly-referrals", value: getMonthlyReferrals() },
        ]
  
        nonCurrencyElements.forEach(({ id, value }) => {
          const element = document.getElementById(id)
          if (element) {
            element.textContent = value
          }
        })
      } catch (error) {
        console.error("Error updating balances:", error)
        showNotification("Error updating balances", "error")
      }
    }
  
    function updateInvestmentStats() {
      try {
        const activeInvestments = userData.investments.filter((inv) => !inv.profitEarned).length
        const completedInvestments = userData.investments.filter((inv) => inv.profitEarned).length
        const pendingReturns = userData.investments
          .filter((inv) => !inv.profitEarned)
          .reduce((sum, inv) => sum + safeNumber(inv.amount) + safeNumber(inv.profit), 0)
  
        document.getElementById("active-investments").textContent = activeInvestments
        document.getElementById("completed-investments").textContent = completedInvestments
        document.getElementById("pending-returns").textContent = formatCurrency(pendingReturns)
      } catch (error) {
        console.error("Error updating investment stats:", error)
      }
    }
  
    function updateInvestmentsTable() {
      try {
        const tbody = document.getElementById("investments-tbody")
  
        if (!userData.investments || userData.investments.length === 0) {
          tbody.innerHTML =
            '<tr><td colspan="7" class="no-investments">No investment tasks yet. Purchase your first task!</td></tr>'
          updateInvestmentStats()
          return
        }
  
        tbody.innerHTML = ""
        userData.investments.forEach((investment, index) => {
          const row = document.createElement("tr")
          const investmentDate = new Date(investment.date)
          const capitalReturnDate = new Date(investmentDate.getTime() + 7 * 24 * 60 * 60 * 1000)
          const profitDate = new Date(investmentDate.getTime() + 14 * 24 * 60 * 60 * 1000)
          const now = new Date()
  
          let status = "Active"
          let statusClass = "status-active"
          let capitalReturned = "Pending"
          let profitEarned = "Pending"
          let actionButton = ""
  
          if (now >= capitalReturnDate && !investment.capitalReturned) {
            capitalReturned = formatCurrency(investment.amount)
            actionButton = `<button class="withdraw-btn" onclick="withdrawCapital(${index})">Claim Capital</button>`
          } else if (investment.capitalReturned) {
            capitalReturned = `${formatCurrency(investment.amount)} ✓`
          }
  
          if (now >= profitDate && !investment.profitEarned) {
            profitEarned = formatCurrency(investment.profit)
            if (!actionButton) {
              actionButton = `<button class="withdraw-btn" onclick="withdrawProfit(${index})">Claim Profit</button>`
            }
          } else if (investment.profitEarned) {
            profitEarned = `${formatCurrency(investment.profit)} ✓`
            status = "Completed"
            statusClass = "status-completed"
          }
  
          row.innerHTML = `
            <td>#${investment.id?.substr(-6) || "N/A"}</td>
            <td>${investmentDate.toLocaleDateString()}</td>
            <td>${formatCurrency(investment.amount)}</td>
            <td><span class="${statusClass}">${status}</span></td>
            <td>${capitalReturned}</td>
            <td>${profitEarned}</td>
            <td>${actionButton}</td>
          `
          tbody.appendChild(row)
        })
  
        updateInvestmentStats()
      } catch (error) {
        console.error("Error updating investments table:", error)
        showNotification("Error loading investments", "error")
      }
    }
  
    function updateTransactionsTable() {
      try {
        const tbody = document.getElementById("transactions-tbody")
        const transactions = [...(userData.transactions || [])].reverse()
  
        if (transactions.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">No transactions yet.</td></tr>'
          return
        }
  
        tbody.innerHTML = ""
        transactions.forEach((transaction) => {
          const row = document.createElement("tr")
          const date = new Date(transaction.date)
          const amount = safeNumber(transaction.amount)
          const amountClass = amount > 0 ? "amount-positive" : "amount-negative"
          const amountPrefix = amount > 0 ? "+" : ""
  
          let statusClass = "status-success"
          if (transaction.status === "pending") statusClass = "status-pending"
          if (transaction.status === "failed") statusClass = "status-failed"
  
          row.innerHTML = `
            <td>${date.toLocaleDateString()} ${date.toLocaleTimeString()}</td>
            <td>${capitalizeFirst(transaction.type || "unknown")}</td>
            <td>${transaction.description || "No description"}</td>
            <td class="${amountClass}">${amountPrefix}${formatCurrency(Math.abs(amount))}</td>
            <td><span class="${statusClass}">${capitalizeFirst(transaction.status || "unknown")}</span></td>
          `
          tbody.appendChild(row)
        })
      } catch (error) {
        console.error("Error updating transactions table:", error)
        showNotification("Error loading transactions", "error")
      }
    }
  
    function setupEventListeners() {
      try {
        // Logout functionality
        document.getElementById("logout-btn").addEventListener("click", () => {
          localStorage.removeItem("roiboom_authenticated")
          window.location.href = "index.html"
        })
        document.getElementById("logout-btn-mobile").addEventListener("click", () => {
          localStorage.removeItem("roiboom_authenticated")
          window.location.href = "index.html"
        })
  
        // Modal controls
        setupModalControls()
        setupDepositForm()
        setupWithdrawalForm()
        setupInvestmentForm()
        setupTransferButtons()
        setupOtherControls()
        setupMobileMenuToggle() // New function for mobile menu
      } catch (error) {
        console.error("Error setting up event listeners:", error)
      }
    }
  
    function setupMobileMenuToggle() {
      const menuToggle = document.getElementById("menu-toggle")
      const mobileNavOverlay = document.getElementById("mobile-nav-overlay")
      const closeMobileMenuBtn = document.getElementById("close-mobile-menu")
      const mobileNavLinks = mobileNavOverlay.querySelectorAll(".nav-link")
  
      if (menuToggle) {
        menuToggle.addEventListener("click", () => {
          mobileNavOverlay.classList.add("menu-open")
          document.body.style.overflow = "hidden" // Prevent background scroll
        })
      }
  
      if (closeMobileMenuBtn) {
        closeMobileMenuBtn.addEventListener("click", () => {
          mobileNavOverlay.classList.remove("menu-open")
          document.body.style.overflow = "auto"
        })
      }
  
      mobileNavLinks.forEach((link) => {
        link.addEventListener("click", () => {
          mobileNavOverlay.classList.remove("menu-open")
          document.body.style.overflow = "auto"
        })
      })
  
      // Close menu if clicking outside the menu content (on the overlay itself)
      if (mobileNavOverlay) {
        mobileNavOverlay.addEventListener("click", (e) => {
          if (e.target === mobileNavOverlay) {
            mobileNavOverlay.classList.remove("menu-open")
            document.body.style.overflow = "auto"
          }
        })
      }
    }
  
    function setupModalControls() {
      const modals = ["deposit-modal", "withdraw-modal", "investment-modal"]
      const triggers = [["deposit-btn", "deposit-modal-btn"], ["withdraw-modal-btn"], ["invest-now-btn"]]
  
      modals.forEach((modalId, index) => {
        const modal = document.getElementById(modalId)
        if (!modal) return
  
        const closeBtn = modal.querySelector(".close")
  
        triggers[index].forEach((triggerId) => {
          const trigger = document.getElementById(triggerId)
          if (trigger) {
            trigger.addEventListener("click", () => {
              modal.style.display = "block"
              document.body.style.overflow = "hidden" // Prevent background scroll
              if (modalId === "withdraw-modal") updateWithdrawalModal()
              if (modalId === "investment-modal") updateInvestmentModal()
            })
          }
        })
  
        if (closeBtn) {
          closeBtn.addEventListener("click", () => {
            modal.style.display = "none"
            document.body.style.overflow = "auto"
          })
        }
  
        window.addEventListener("click", (e) => {
          if (e.target === modal) {
            modal.style.display = "none"
            document.body.style.overflow = "auto"
          }
        })
      })
    }
  
    function setupDepositForm() {
      const depositForm = document.getElementById("deposit-form")
      const amountInput = document.getElementById("deposit-amount")
      const paymentMethodSelect = document.getElementById("payment-method")
      const paymentInfo = document.getElementById("payment-info")
      const paymentDetails = document.getElementById("payment-details")
      const fileUploadSection = document.getElementById("file-upload-section")
      const googlePaySection = document.getElementById("google-pay-section")
  
      // File upload functionality
      setupFileUpload()
  
      paymentMethodSelect.addEventListener("change", function () {
        const method = this.value
        const amount = safeNumber(amountInput.value)
  
        // Hide all sections first
        if (fileUploadSection) fileUploadSection.style.display = "none"
        if (googlePaySection) googlePaySection.style.display = "none"
  
        if (method) {
          paymentInfo.style.display = "block"
  
          let details = ""
          switch (method) {
            case "bank-transfer":
              details = generateBankTransferDetails(amount)
              if (fileUploadSection) fileUploadSection.style.display = "block"
              break
            case "card":
              details = generateCardPaymentDetails(amount)
              if (googlePaySection) googlePaySection.style.display = "block"
              break
            case "ussd":
              details = generateUSSDDetails(amount)
              break
            case "mobile-money":
              details = generateMobileMoneyDetails(amount)
              break
          }
          paymentDetails.innerHTML = details
        } else {
          paymentInfo.style.display = "none"
        }
      })
  
      amountInput.addEventListener("input", () => {
        if (paymentMethodSelect.value) {
          paymentMethodSelect.dispatchEvent(new Event("change"))
        }
      })
  
      // Google Pay button
      const googlePayBtn = document.getElementById("google-pay-btn")
      if (googlePayBtn) {
        googlePayBtn.addEventListener("click", () => {
          const amount = safeNumber(amountInput.value)
          if (amount < 1000) {
            showNotification("Minimum deposit amount is ₦1,000", "error")
            return
          }
          initiateGooglePayment(amount)
        })
      }
  
      depositForm.addEventListener("submit", (e) => {
        e.preventDefault()
  
        const amount = safeNumber(amountInput.value)
        const paymentMethod = paymentMethodSelect.value
  
        if (amount < 1000) {
          showNotification("Minimum deposit amount is ₦1,000", "error")
          return
        }
  
        if (!paymentMethod) {
          showNotification("Please select a payment method", "error")
          return
        }
  
        if (paymentMethod === "bank-transfer") {
          const fileInput = document.getElementById("payment-proof")
          if (!fileInput || !fileInput.files.length) {
            showNotification("Please upload payment proof for bank transfer", "error")
            return
          }
        }
  
        if (paymentMethod === "card") {
          initiateGooglePayment(amount)
        } else {
          processManualPayment(amount, paymentMethod)
        }
      })
    }
  
    function setupFileUpload() {
      const fileInput = document.getElementById("payment-proof")
      const fileContainer = document.getElementById("file-upload-container")
      const filePreview = document.getElementById("file-preview")
  
      if (!fileInput || !fileContainer || !filePreview) return
  
      // Drag and drop functionality
      fileContainer.addEventListener("dragover", (e) => {
        e.preventDefault()
        fileContainer.classList.add("dragover")
      })
  
      fileContainer.addEventListener("dragleave", () => {
        fileContainer.classList.remove("dragover")
      })
  
      fileContainer.addEventListener("drop", (e) => {
        e.preventDefault()
        fileContainer.classList.remove("dragover")
        const files = e.dataTransfer.files
        if (files.length > 0) {
          handleFileSelect(files[0])
        }
      })
  
      fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
          handleFileSelect(e.target.files[0])
        }
      })
  
      function handleFileSelect(file) {
        // Validate file
        const maxSize = 5 * 1024 * 1024 // 5MB
        const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"]
  
        if (file.size > maxSize) {
          showNotification("File size must be less than 5MB", "error")
          return
        }
  
        if (!allowedTypes.includes(file.type)) {
          showNotification("Only JPG, PNG, and PDF files are allowed", "error")
          return
        }
  
        // Show preview
        filePreview.style.display = "block"
  
        if (file.type.startsWith("image/")) {
          const reader = new FileReader()
          reader.onload = (e) => {
            filePreview.innerHTML = `
              <img src="${e.target.result}" alt="Payment proof">
              <div class="file-info">
                <i class="fas fa-check-circle"></i>
                <span>${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)</span>
                <button type="button" class="remove-file" onclick="removeFile()">Remove</button>
              </div>
            `
          }
          reader.readAsDataURL(file)
        } else {
          filePreview.innerHTML = `
            <div class="file-info">
              <i class="fas fa-file-pdf"></i>
              <span>${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)</span>
              <button type="button" class="remove-file" onclick="removeFile()">Remove</button>
            </div>
          `
        }
      }
  
      window.removeFile = () => {
        fileInput.value = ""
        filePreview.style.display = "none"
        filePreview.innerHTML = ""
      }
    }
  
    function generateBankTransferDetails(amount) {
      return `
        <div class="payment-details-card">
          <h4><i class="fas fa-university"></i> Bank Transfer Details</h4>
          <div class="account-details">
            <p><strong>Bank:</strong> <span>Opay</span></p>
            <p><strong>Account Number:</strong> <span>9169386315</span></p>
            <p><strong>Account Name:</strong> <span>Bello Waliyat Shade</span></p>
            <p><strong>Amount:</strong> <span>${formatCurrency(amount)}</span></p>
            <p><strong>Reference:</strong> <span>ROI-${userData.referralCode}-${Date.now().toString().slice(-6)}</span></p>
          </div>
          <div class="payment-warning">
            <i class="fas fa-exclamation-triangle"></i>
            <p>Please use the exact reference above and upload screenshot of payment as proof</p>
          </div>
          <div class="security-info">
            <i class="fas fa-shield-alt"></i>
            <p>Your deposit will be processed within 5-10 minutes after verification</p>
          </div>
        </div>
      `
    }
  
    function generateCardPaymentDetails(amount) {
      return `
        <div class="payment-details-card">
          <h4><i class="fas fa-credit-card"></i> Card Payment</h4>
          <p>You will be redirected to Google Pay for secure payment processing</p>
          <p><strong>Amount:</strong> ${formatCurrency(amount)}</p>
          <div class="security-info">
            <i class="fas fa-shield-alt"></i>
            <p>Your payment is secured by Google's advanced security and 256-bit SSL encryption</p>
          </div>
        </div>
      `
    }
  
    function generateUSSDDetails(amount) {
      return `
        <div class="payment-details-card">
          <h4><i class="fas fa-mobile-alt"></i> USSD Payment</h4>
          <div class="ussd-instructions">
            <p><strong>For GTBank:</strong> *737*1*${amount}*9169386315#</p>
            <p><strong>For Access Bank:</strong> *901*0*${amount}*9169386315#</p>
            <p><strong>For First Bank:</strong> *894*${amount}*9169386315#</p>
            <p><strong>For Zenith Bank:</strong> *966*${amount}*9169386315#</p>
            <p><strong>For UBA:</strong> *919*${amount}*9169386315#</p>
          </div>
          <div class="payment-note">
            <p>Send to: <strong>Bello Waliyat Shade (Opay)</strong></p>
            <p>After payment, contact support with transaction reference</p>
          </div>
        </div>
      `
    }
  
    function generateMobileMoneyDetails(amount) {
      return `
        <div class="payment-details-card">
          <h4><i class="fas fa-mobile"></i> Mobile Money</h4>
          <div class="mobile-money-details">
            <p><strong>Send to:</strong> <span>9169386315</span></p>
            <p><strong>Name:</strong> <span>Bello Waliyat Shade</span></p>
            <p><strong>Network:</strong> <span>Opay</span></p>
            <p><strong>Amount:</strong> <span>${formatCurrency(amount)}</span></p>
          </div>
          <div class="payment-note">
            <p>After payment, contact support with transaction reference for instant credit</p>
          </div>
        </div>
      `
    }
  
    function initiateGooglePayment(amount) {
      showNotification("Redirecting to Google Pay...", "info")
  
      // Simulate Google Pay integration
      const submitBtn = document.querySelector("#deposit-form .submit-btn")
      submitBtn.innerHTML = '<div class="spinner"></div>Processing with Google Pay...'
      submitBtn.disabled = true
  
      // In a real implementation, you would integrate with Google Pay API
      // For demo purposes, simulate payment after 3 seconds
      setTimeout(() => {
        const success = Math.random() > 0.1 // 90% success rate for demo
  
        if (success) {
          processSuccessfulDeposit(amount, "google-pay")
          showNotification("Google Pay payment successful!", "success")
        } else {
          showNotification("Payment failed. Please try again.", "error")
        }
  
        submitBtn.innerHTML = '<i class="fas fa-credit-card"></i> Proceed to Payment'
        submitBtn.disabled = false
      }, 3000)
    }
  
    function processManualPayment(amount, method) {
      const submitBtn = document.querySelector("#deposit-form .submit-btn")
      submitBtn.innerHTML = '<div class="spinner"></div>Processing...'
      submitBtn.disabled = true
  
      // For manual payments, mark as pending and require admin approval
      setTimeout(() => {
        const transaction = {
          id: generateTransactionId(),
          date: new Date().toISOString(),
          type: "deposit",
          description: `Deposit via ${method.replace("-", " ")} (Pending Verification)`,
          amount: safeNumber(amount),
          status: "pending",
          balanceAfter: userData.mainBalance,
        }
  
        userData.transactions.push(transaction)
        saveUserData()
        updateTransactionsTable()
  
        document.getElementById("deposit-modal").style.display = "none"
        document.body.style.overflow = "auto"
        document.getElementById("deposit-form").reset()
        document.getElementById("payment-info").style.display = "none"
        if (document.getElementById("file-upload-section")) {
          document.getElementById("file-upload-section").style.display = "none"
        }
  
        submitBtn.innerHTML = '<i class="fas fa-credit-card"></i> Proceed to Payment'
        submitBtn.disabled = false
  
        showNotification(
          `Deposit request of ${formatCurrency(amount)} submitted! It will be processed within 5-10 minutes.`,
          "success",
        )
      }, 2000)
    }
  
    function processSuccessfulDeposit(amount, method) {
      try {
        userData.mainBalance = safeNumber(userData.mainBalance) + safeNumber(amount)
  
        const transaction = {
          id: generateTransactionId(),
          date: new Date().toISOString(),
          type: "deposit",
          description: `Deposit via ${method.replace("-", " ")}`,
          amount: safeNumber(amount),
          status: "success",
          balanceAfter: userData.mainBalance,
        }
  
        userData.transactions.push(transaction)
        saveUserData()
  
        updateAllBalances()
        updateTransactionsTable()
  
        document.getElementById("deposit-modal").style.display = "none"
        document.body.style.overflow = "auto"
        document.getElementById("deposit-form").reset()
        document.getElementById("payment-info").style.display = "none"
  
        showNotification(`Deposit of ${formatCurrency(amount)} successful!`, "success")
      } catch (error) {
        console.error("Error processing deposit:", error)
        showNotification("Error processing deposit", "error")
      }
    }
  
    function setupWithdrawalForm() {
      const withdrawForm = document.getElementById("withdraw-form")
      const amountInput = document.getElementById("withdraw-amount")
      const netAmountSpan = document.getElementById("net-amount")
  
      amountInput.addEventListener("input", function () {
        const amount = safeNumber(this.value)
        const fee = 50
        const netAmount = Math.max(0, amount - fee)
        netAmountSpan.textContent = formatCurrency(netAmount)
      })
  
      withdrawForm.addEventListener("submit", (e) => {
        e.preventDefault()
  
        const amount = safeNumber(amountInput.value)
        const bankName = document.getElementById("bank-name").value
        const accountNumber = document.getElementById("account-number").value.trim()
        const accountName = document.getElementById("account-name").value.trim()
  
        const totalBalance =
          safeNumber(userData.mainBalance) + safeNumber(userData.profitBalance) + safeNumber(userData.referralBalance)
  
        if (amount < 1000) {
          showNotification("Minimum withdrawal amount is ₦1,000", "error")
          return
        }
  
        if (amount > totalBalance) {
          showNotification("Insufficient balance", "error")
          return
        }
  
        if (!bankName || !accountNumber || !accountName) {
          showNotification("Please fill all bank details", "error")
          return
        }
  
        if (accountNumber.length !== 10) {
          showNotification("Please enter a valid 10-digit account number", "error")
          return
        }
  
        const submitBtn = withdrawForm.querySelector(".submit-btn")
        submitBtn.innerHTML = '<div class="spinner"></div>Processing Withdrawal...'
        submitBtn.disabled = true
  
        setTimeout(() => {
          try {
            // Deduct from balances (prioritize main balance first)
            let remainingAmount = amount
  
            if (userData.mainBalance >= remainingAmount) {
              userData.mainBalance -= remainingAmount
            } else {
              remainingAmount -= userData.mainBalance
              userData.mainBalance = 0
  
              if (userData.profitBalance >= remainingAmount) {
                userData.profitBalance -= remainingAmount
              } else {
                remainingAmount -= userData.profitBalance
                userData.profitBalance = 0
                userData.referralBalance = Math.max(0, userData.referralBalance - remainingAmount)
              }
            }
  
            const transaction = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              type: "withdrawal",
              description: `Withdrawal to ${bankName} (${accountNumber})`,
              amount: -amount,
              status: "pending",
              balanceAfter: userData.mainBalance + userData.profitBalance + userData.referralBalance,
            }
  
            userData.transactions.push(transaction)
            saveUserData()
  
            updateAllBalances()
            updateTransactionsTable()
  
            document.getElementById("withdraw-modal").style.display = "none"
            document.body.style.overflow = "auto"
            withdrawForm.reset()
            netAmountSpan.textContent = "₦0"
  
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Withdrawal Request'
            submitBtn.disabled = false
  
            showNotification(
              `Withdrawal request of ${formatCurrency(amount)} submitted successfully! Processing time: 1-24 hours.`,
              "success",
            )
          } catch (error) {
            console.error("Error processing withdrawal:", error)
            showNotification("Error processing withdrawal", "error")
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Withdrawal Request'
            submitBtn.disabled = false
          }
        }, 2000)
      })
    }
  
    function setupInvestmentForm() {
      const investmentForm = document.getElementById("investment-form")
      const amountInput = document.getElementById("investment-amount")
  
      amountInput.addEventListener("input", function () {
        const amount = safeNumber(this.value)
        const profit = amount * 0.5
        const total = amount + profit
  
        document.getElementById("preview-investment").textContent = formatCurrency(amount)
        document.getElementById("preview-capital").textContent = formatCurrency(amount)
        document.getElementById("preview-profit").textContent = formatCurrency(profit)
        document.getElementById("preview-total").textContent = formatCurrency(total)
      })
  
      investmentForm.addEventListener("submit", (e) => {
        e.preventDefault()
  
        const amount = safeNumber(amountInput.value)
  
        if (amount < 20000 || amount > 500000) {
          showNotification("Investment amount must be between ₦20,000 and ₦500,000", "error")
          return
        }
  
        if (amount > userData.mainBalance) {
          showNotification("Insufficient balance. Please deposit funds first.", "error")
          return
        }
  
        const submitBtn = investmentForm.querySelector(".submit-btn")
        submitBtn.innerHTML = '<div class="spinner"></div>Processing Investment...'
        submitBtn.disabled = true
  
        setTimeout(() => {
          try {
            const investment = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              amount: amount,
              profit: amount * 0.5,
              capitalReturned: false,
              profitEarned: false,
            }
  
            userData.investments.push(investment)
            userData.mainBalance -= amount
            userData.totalInvested += amount
  
            const transaction = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              type: "investment",
              description: `Investment Task #${investment.id.substr(-6)}`,
              amount: -amount,
              status: "success",
              balanceAfter: userData.mainBalance,
            }
  
            userData.transactions.push(transaction)
            saveUserData()
  
            updateAllBalances()
            updateInvestmentsTable()
            updateTransactionsTable()
  
            document.getElementById("investment-modal").style.display = "none"
            document.body.style.overflow = "auto"
            investmentForm.reset()
  
            submitBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Purchase Investment Task'
            submitBtn.disabled = false
  
            showNotification(
              "Investment task purchased successfully! Capital returns in 7 days, profit in 14 days.",
              "success",
            )
          } catch (error) {
            console.error("Error processing investment:", error)
            showNotification("Error processing investment", "error")
            submitBtn.innerHTML = '<i class="fas fa-shopping-cart"></i> Purchase Investment Task'
            submitBtn.disabled = false
          }
        }, 2000)
      })
    }
  
    function setupTransferButtons() {
      document.getElementById("transfer-profit-btn").addEventListener("click", () => {
        try {
          if (userData.profitBalance > 0) {
            const amount = userData.profitBalance
            userData.mainBalance += amount
            userData.profitBalance = 0
  
            const transaction = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              type: "transfer",
              description: "Transfer from Profit to Main Balance",
              amount: amount,
              status: "success",
              balanceAfter: userData.mainBalance,
            }
  
            userData.transactions.push(transaction)
            saveUserData()
  
            updateAllBalances()
            updateTransactionsTable()
            showNotification(`${formatCurrency(amount)} transferred to main balance`, "success")
          } else {
            showNotification("No profit balance to transfer", "error")
          }
        } catch (error) {
          console.error("Error transferring profit:", error)
          showNotification("Error transferring funds", "error")
        }
      })
  
      document.getElementById("transfer-referral-btn").addEventListener("click", () => {
        try {
          if (userData.referralBalance > 0) {
            const amount = userData.referralBalance
            userData.mainBalance += amount
            userData.referralBalance = 0
  
            const transaction = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              type: "transfer",
              description: "Transfer from Referral to Main Balance",
              amount: amount,
              status: "success",
              balanceAfter: userData.mainBalance,
            }
  
            userData.transactions.push(transaction)
            saveUserData()
  
            updateAllBalances()
            updateTransactionsTable()
            showNotification(`${formatCurrency(amount)} transferred to main balance`, "success")
          } else {
            showNotification("No referral balance to transfer", "error")
          }
        } catch (error) {
          console.error("Error transferring referral:", error)
          showNotification("Error transferring funds", "error")
        }
      })
    }
  
    function setupOtherControls() {
      // Copy referral link
      document.getElementById("copy-link-btn").addEventListener("click", function () {
        const referralLink = document.getElementById("referral-link")
        referralLink.select()
        referralLink.setSelectionRange(0, 99999) // For mobile devices
  
        try {
          document.execCommand("copy")
          this.innerHTML = '<i class="fas fa-check"></i> Copied!'
          showNotification("Referral link copied to clipboard!", "success")
        } catch (err) {
          // Fallback for modern browsers
          navigator.clipboard
            .writeText(referralLink.value)
            .then(() => {
              this.innerHTML = '<i class="fas fa-check"></i> Copied!'
              showNotification("Referral link copied to clipboard!", "success")
            })
            .catch(() => {
              showNotification("Failed to copy link", "error")
            })
        }
  
        setTimeout(() => {
          this.innerHTML = '<i class="fas fa-copy"></i> Copy Link'
        }, 2000)
      })
  
      // Refresh investments
      document.getElementById("refresh-investments").addEventListener("click", () => {
        processInvestmentReturns()
        updateInvestmentsTable()
        showNotification("Investments refreshed", "info")
      })
  
      // Transaction filters
      document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"))
          this.classList.add("active")
  
          const filter = this.dataset.filter
          filterTransactions(filter)
        })
      })
  
      // Contact form
      document.getElementById("contact-form").addEventListener("submit", function (e) {
        e.preventDefault()
  
        const submitBtn = this.querySelector(".submit-btn")
        submitBtn.innerHTML = '<div class="spinner"></div>Sending...'
        submitBtn.disabled = true
  
        setTimeout(() => {
          showNotification("Message sent successfully! We will get back to you within 24 hours.", "success")
          this.reset()
          submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message'
          submitBtn.disabled = false
        }, 2000)
      })
  
      // Support buttons
      document.getElementById("live-chat-btn").addEventListener("click", () => {
        showNotification("Live chat will be available soon! Please use email or phone support.", "info")
      })
  
      document.getElementById("email-support-btn").addEventListener("click", () => {
        window.location.href = "mailto:support@roiboom.com?subject=ROIBoom Support Request"
      })
  
      document.getElementById("phone-support-btn").addEventListener("click", () => {
        window.location.href = "tel:+234-XXX-XXX-XXXX"
      })
  
      // Smooth scrolling for navigation links
      document.querySelectorAll(".nav-link").forEach((link) => {
        link.addEventListener("click", function (e) {
          e.preventDefault()
          const targetId = this.getAttribute("href").substring(1)
          const targetElement = document.getElementById(targetId)
  
          if (targetElement) {
            targetElement.scrollIntoView({
              behavior: "smooth",
              block: "start",
            })
          }
        })
      })
    }
  
    function updateWithdrawalModal() {
      const totalBalance =
        safeNumber(userData.mainBalance) + safeNumber(userData.profitBalance) + safeNumber(userData.referralBalance)
      document.getElementById("available-balance").textContent = formatCurrency(totalBalance)
    }
  
    function updateInvestmentModal() {
      document.getElementById("modal-balance").textContent = formatCurrency(userData.mainBalance)
    }
  
    function processInvestmentReturns() {
      try {
        let updated = false
        const now = new Date()
  
        userData.investments.forEach((investment) => {
          const investmentDate = new Date(investment.date)
          const capitalReturnDate = new Date(investmentDate.getTime() + 7 * 24 * 60 * 60 * 1000)
          const profitDate = new Date(investmentDate.getTime() + 14 * 24 * 60 * 60 * 1000)
  
          // Auto-process capital return after 7 days
          if (now >= capitalReturnDate && !investment.capitalReturned) {
            investment.capitalReturned = true
            updated = true
          }
  
          // Auto-process profit after 14 days
          if (now >= profitDate && !investment.profitEarned) {
            investment.profitEarned = true
            userData.profitBalance += safeNumber(investment.profit)
            userData.totalProfit += safeNumber(investment.profit)
  
            const transaction = {
              id: generateTransactionId(),
              date: new Date().toISOString(),
              type: "profit",
              description: `Profit from Investment #${investment.id?.substr(-6) || "N/A"}`,
              amount: safeNumber(investment.profit),
              status: "success",
              balanceAfter: userData.profitBalance,
            }
  
            userData.transactions.push(transaction)
            updated = true
          }
        })
  
        if (updated) {
          saveUserData()
          updateAllBalances()
          updateInvestmentsTable()
          updateTransactionsTable()
        }
      } catch (error) {
        console.error("Error processing investment returns:", error)
      }
    }
  
    function filterTransactions(filter) {
      try {
        const tbody = document.getElementById("transactions-tbody")
        const transactions = [...(userData.transactions || [])].reverse()
  
        let filteredTransactions = transactions
        if (filter !== "all") {
          filteredTransactions = transactions.filter((t) => t.type === filter)
        }
  
        if (filteredTransactions.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">No transactions found for this filter.</td></tr>'
          return
        }
  
        tbody.innerHTML = ""
        filteredTransactions.forEach((transaction) => {
          const row = document.createElement("tr")
          const date = new Date(transaction.date)
          const amount = safeNumber(transaction.amount)
          const amountClass = amount > 0 ? "amount-positive" : "amount-negative"
          const amountPrefix = amount > 0 ? "+" : ""
  
          let statusClass = "status-success"
          if (transaction.status === "pending") statusClass = "status-pending"
          if (transaction.status === "failed") statusClass = "status-failed"
  
          row.innerHTML = `
            <td>${date.toLocaleDateString()} ${date.toLocaleTimeString()}</td>
            <td>${capitalizeFirst(transaction.type || "unknown")}</td>
            <td>${transaction.description || "No description"}</td>
            <td class="${amountClass}">${amountPrefix}${formatCurrency(Math.abs(amount))}</td>
            <td><span class="${statusClass}">${capitalizeFirst(transaction.status || "unknown")}</span></td>
          `
          tbody.appendChild(row)
        })
      } catch (error) {
        console.error("Error filtering transactions:", error)
      }
    }
  
    function getMonthlyReferrals() {
      try {
        const currentMonth = new Date().getMonth()
        const currentYear = new Date().getFullYear()
  
        return userData.transactions.filter((t) => {
          if (t.type !== "referral") return false
          const transactionDate = new Date(t.date)
          return transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear
        }).length
      } catch (error) {
        console.error("Error getting monthly referrals:", error)
        return 0
      }
    }
  
    function saveUserData() {
      try {
        localStorage.setItem("roiboom_user", JSON.stringify(userData))
  
        // Also update in users array
        const existingUsers = JSON.parse(localStorage.getItem("roiboom_users") || "[]")
        const updatedUsers = existingUsers.map((user) => (user.email === userData.email ? userData : user))
        localStorage.setItem("roiboom_users", JSON.stringify(updatedUsers))
      } catch (error) {
        console.error("Error saving user data:", error)
      }
    }
  
    // Global functions for withdrawal buttons
    window.withdrawCapital = (index) => {
      try {
        const investment = userData.investments[index]
        if (!investment.capitalReturned) {
          investment.capitalReturned = true
          userData.mainBalance += safeNumber(investment.amount)
  
          const transaction = {
            id: generateTransactionId(),
            date: new Date().toISOString(),
            type: "return",
            description: `Capital return from Investment #${investment.id?.substr(-6) || "N/A"}`,
            amount: safeNumber(investment.amount),
            status: "success",
            balanceAfter: userData.mainBalance,
          }
  
          userData.transactions.push(transaction)
          saveUserData()
  
          updateAllBalances()
          updateInvestmentsTable()
          updateTransactionsTable()
          showNotification(`Capital of ${formatCurrency(investment.amount)} returned to your account!`, "success")
        }
      } catch (error) {
        console.error("Error processing capital withdrawal:", error)
        showNotification("Error processing capital withdrawal", "error")
      }
    }
  
    window.withdrawProfit = (index) => {
      try {
        const investment = userData.investments[index]
        if (!investment.profitEarned) {
          investment.profitEarned = true
          userData.profitBalance += safeNumber(investment.profit)
          userData.totalProfit += safeNumber(investment.profit)
  
          const transaction = {
            id: generateTransactionId(),
            date: new Date().toISOString(),
            type: "profit",
            description: `Profit from Investment #${investment.id?.substr(-6) || "N/A"}`,
            amount: safeNumber(investment.profit),
            status: "success",
            balanceAfter: userData.profitBalance,
          }
  
          userData.transactions.push(transaction)
          saveUserData()
  
          updateAllBalances()
          updateInvestmentsTable()
          updateTransactionsTable()
          showNotification(`Profit of ${formatCurrency(investment.profit)} added to your profit balance!`, "success")
        }
      } catch (error) {
        console.error("Error withdrawing profit:", error)
        showNotification("Error processing profit withdrawal", "error")
      }
    }
  
    function showNotification(message, type) {
      try {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll(".notification")
        existingNotifications.forEach((notification) => notification.remove())
  
        const notification = document.createElement("div")
        notification.className = `notification ${type}`
        notification.textContent = message
  
        document.body.appendChild(notification)
  
        setTimeout(() => {
          if (notification.parentNode) {
            notification.remove()
          }
        }, 5000)
      } catch (error) {
        console.error("Error showing notification:", error)
      }
    }
  
    function capitalizeFirst(str) {
      if (!str) return ""
      return str.charAt(0).toUpperCase() + str.slice(1)
    }
  
    function generateTransactionId() {
      return "TXN" + Date.now() + Math.random().toString(36).substr(2, 4).toUpperCase()
    }
  
    // Auto-refresh dashboard every 30 seconds
    setInterval(() => {
      processInvestmentReturns()
    }, 30000)
  
    // Handle window resize for mobile responsiveness
    window.addEventListener("resize", () => {
      // Adjust modal positioning on orientation change
      const modals = document.querySelectorAll(".modal")
      modals.forEach((modal) => {
        if (modal.style.display === "block") {
          const modalContent = modal.querySelector(".modal-content")
          if (modalContent) {
            modalContent.style.maxHeight = "95vh"
          }
        }
      })
    })
  
    // Prevent zoom on input focus for iOS
    const inputs = document.querySelectorAll("input, select, textarea")
    inputs.forEach((input) => {
      input.addEventListener("focus", () => {
        if (window.innerWidth < 768) {
          document
            .querySelector('meta[name="viewport"]')
            .setAttribute("content", "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no")
        }
      })
  
      input.addEventListener("blur", () => {
        if (window.innerWidth < 768) {
          document.querySelector('meta[name="viewport"]').setAttribute("content", "width=device-width, initial-scale=1.0")
        }
      })
    })
  })


  // Function to fetch updated wallet balance
async function fetchWalletBalance() {
    try {
        const response = await fetch('/api/wallet-balance');
        const data = await response.json();

        // Update wallet balance on the dashboard
        document.getElementById('header-balance').textContent = `₦${data.balance}`;
        document.getElementById('header-balance-mobile').textContent = `₦${data.balance}`;
        document.getElementById('main-balance').textContent = `₦${data.balance}`;
    } catch (error) {
        console.error('Error fetching wallet balance:', error);
    }
}

// Simulated wallet balance
let walletBalance = 0;

// Function to handle payment success
function handlePaymentSuccess(amount) {
    // Add the deposited amount to the wallet balance
    walletBalance += amount;

    // Update the wallet balance in the UI
    document.getElementById('header-balance').textContent = `₦${walletBalance}`;
    document.getElementById('header-balance-mobile').textContent = `₦${walletBalance}`;
    document.getElementById('main-balance').textContent = `₦${walletBalance}`;

    alert(`Payment successful! ₦${amount} has been added to your wallet.`);
}

// Simulate Korapay payment confirmation
function simulateKorapayPayment() {
    // Simulate a successful payment with a random amount
    const depositedAmount = Math.floor(Math.random() * 10000) + 1000; // Random amount between ₦1,000 and ₦10,000

    // Simulate a delay for payment processing
    setTimeout(() => {
        handlePaymentSuccess(depositedAmount);
    }, 2000); // 2-second delay
}

// Attach event listener to the deposit button
document.getElementById('deposit-btn').addEventListener('click', () => {
    // Simulate the Korapay payment process
    simulateKorapayPayment();
});